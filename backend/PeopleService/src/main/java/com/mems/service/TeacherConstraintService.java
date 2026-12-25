package com.mems.service;

import com.mems.dto.EffectiveTeacherConstraintResponse;
import com.mems.dto.TeacherConstraintDto;
import com.mems.dto.TeacherConstraintUpdateRequest;
import com.mems.dto.TeacherWorkloadDefaultDto;
import com.mems.dto.TeacherWorkloadDefaultsRequest;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.TeacherConstraintRepository;
import com.mems.repository.TeacherRepository;
import com.mems.security.Actor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class TeacherConstraintService {
    private static final Set<String> CONTRACT_TYPES = Set.of("CO_HUU", "THINH_GIANG");

    private final TeacherConstraintRepository constraints;
    private final TeacherRepository teachers;
    private final PeopleAuditService audit;
    private final Actor actor;

    public TeacherConstraintService(TeacherConstraintRepository constraints,
                                    TeacherRepository teachers,
                                    PeopleAuditService audit,
                                    Actor actor) {
        this.constraints = constraints;
        this.teachers = teachers;
        this.audit = audit;
        this.actor = actor;
    }

    @Transactional(readOnly = true)
    public List<TeacherWorkloadDefaultDto> listDefaults() {
        String orgId = actor.orgId();
        List<TeacherWorkloadDefaultDto> rows = constraints.listDefaults(orgId);
        if (!rows.isEmpty()) return rows;
        return List.of(
            fallbackDefault("CO_HUU"),
            fallbackDefault("THINH_GIANG")
        );
    }

    @Transactional
    public List<TeacherWorkloadDefaultDto> updateDefaults(TeacherWorkloadDefaultsRequest request) {
        String orgId = actor.orgId();
        for (var item : request.defaults()) {
            String contractType = item.contractType().trim().toUpperCase(Locale.ROOT);
            if (!CONTRACT_TYPES.contains(contractType)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "contractType must be CO_HUU or THINH_GIANG");
            }
            validateRange(item.maxPeriodsPerDay(), item.maxPeriodsPerWeek(),
                item.maxConsecutivePeriods(), item.minBreakMinutes());
            constraints.upsertDefault(orgId, contractType,
                item.maxPeriodsPerDay(), item.maxPeriodsPerWeek(),
                item.maxConsecutivePeriods(), item.minBreakMinutes(),
                actor.userId());
        }
        audit.record(orgId, actor.userId(), "TEACHER_WORKLOAD_DEFAULTS_UPDATED", orgId,
            Map.of("count", request.defaults().size()));
        return constraints.listDefaults(orgId);
    }

    @Transactional(readOnly = true)
    public TeacherConstraintDto getConstraint(String userId) {
        String orgId = actor.orgId();
        var row = teachers.requireTeacher(userId, orgId, false);
        var override = constraints.findOverride(userId, orgId).orElse(null);
        var effective = resolveEffective(userId, orgId, row.contractType(), override);
        return new TeacherConstraintDto(
            userId,
            row.contractType(),
            override == null ? null : override.maxPeriodsPerDay(),
            override == null ? null : override.maxPeriodsPerWeek(),
            override == null ? null : override.maxConsecutivePeriods(),
            override == null ? null : override.minBreakMinutes(),
            override == null ? null : override.note(),
            effective,
            override == null ? null : override.updatedAt()
        );
    }

    @Transactional
    public TeacherConstraintDto updateConstraint(String userId, TeacherConstraintUpdateRequest request) {
        String orgId = actor.orgId();
        var row = teachers.requireTeacher(userId, orgId, true);
        if (request.maxPeriodsPerDay() != null && request.maxPeriodsPerWeek() != null
            && request.maxPeriodsPerWeek() < request.maxPeriodsPerDay()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "maxPeriodsPerWeek must be >= maxPeriodsPerDay");
        }
        if (request.maxPeriodsPerDay() != null && request.maxConsecutivePeriods() != null
            && request.maxConsecutivePeriods() > request.maxPeriodsPerDay()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "maxConsecutivePeriods must be <= maxPeriodsPerDay");
        }

        boolean allNull = request.maxPeriodsPerDay() == null
            && request.maxPeriodsPerWeek() == null
            && request.maxConsecutivePeriods() == null
            && request.minBreakMinutes() == null
            && (request.note() == null || request.note().isBlank());

        if (allNull) {
            constraints.deleteOverride(userId, orgId);
        } else {
            String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
            constraints.upsertOverride(userId, orgId,
                request.maxPeriodsPerDay(), request.maxPeriodsPerWeek(),
                request.maxConsecutivePeriods(), request.minBreakMinutes(),
                note, actor.userId());
        }
        audit.record(orgId, actor.userId(), "TEACHER_CONSTRAINT_UPDATED", userId,
            Map.of("cleared", allNull));
        return getConstraint(userId);
    }

    @Transactional(readOnly = true)
    public EffectiveTeacherConstraintResponse effectiveForInternal(String userId, String orgId) {
        var row = teachers.requireTeacher(userId, orgId, false);
        var override = constraints.findOverride(userId, orgId).orElse(null);
        return resolveEffective(userId, orgId, row.contractType(), override);
    }

    private EffectiveTeacherConstraintResponse resolveEffective(
        String userId, String orgId, String contractType,
        TeacherConstraintRepository.ConstraintOverrideRow override
    ) {
        String key = contractType == null || !CONTRACT_TYPES.contains(contractType.toUpperCase(Locale.ROOT))
            ? "CO_HUU" : contractType.toUpperCase(Locale.ROOT);
        TeacherWorkloadDefaultDto def = constraints.findDefault(orgId, key)
            .orElseGet(() -> fallbackDefault(key));
        int maxDay = override != null && override.maxPeriodsPerDay() != null
            ? override.maxPeriodsPerDay() : def.maxPeriodsPerDay();
        int maxWeek = override != null && override.maxPeriodsPerWeek() != null
            ? override.maxPeriodsPerWeek() : def.maxPeriodsPerWeek();
        int maxConsec = override != null && override.maxConsecutivePeriods() != null
            ? override.maxConsecutivePeriods() : def.maxConsecutivePeriods();
        int minBreak = override != null && override.minBreakMinutes() != null
            ? override.minBreakMinutes() : def.minBreakMinutes();
        return new EffectiveTeacherConstraintResponse(
            userId, key, maxDay, maxWeek, maxConsec, minBreak,
            constraints.subjectPriorities(userId, orgId)
        );
    }

    private void validateRange(int maxDay, int maxWeek, int maxConsec, int minBreak) {
        if (maxDay < 1 || maxDay > 16) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "maxPeriodsPerDay must be 1..16");
        }
        if (maxWeek < maxDay || maxWeek > 80) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "maxPeriodsPerWeek must be maxDay..80");
        }
        if (maxConsec < 1 || maxConsec > maxDay) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "maxConsecutivePeriods must be 1..maxDay");
        }
        if (minBreak < 0 || minBreak > 180) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "minBreakMinutes must be 0..180");
        }
    }

    private TeacherWorkloadDefaultDto fallbackDefault(String contractType) {
        if ("THINH_GIANG".equals(contractType)) {
            return new TeacherWorkloadDefaultDto("THINH_GIANG", 4, 12, 3, 15, null);
        }
        return new TeacherWorkloadDefaultDto("CO_HUU", 6, 20, 4, 15, null);
    }
}
