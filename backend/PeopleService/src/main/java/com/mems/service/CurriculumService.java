package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.CurriculumRepository;
import com.mems.repository.SubjectRepository;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class CurriculumService {

    private static final String MODULE = "STUDENT_MANAGEMENT";

    private final CurriculumRepository repo;
    private final SubjectRepository subjectRepo;
    private final Actor actor;
    private final OrganizationModuleGuard moduleGuard;
    private final PeopleAuditService audit;

    public CurriculumService(CurriculumRepository repo, SubjectRepository subjectRepo,
                             Actor actor, OrganizationModuleGuard moduleGuard, PeopleAuditService audit) {
        this.repo = repo;
        this.subjectRepo = subjectRepo;
        this.actor = actor;
        this.moduleGuard = moduleGuard;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<CurriculumResponse> list(String q, Boolean isActive, int page, int size) {
        return list(q, isActive, null, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<CurriculumResponse> list(String q, Boolean isActive, String facultyDepartmentId,
                                                 int page, int size) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, MODULE);
        if (facultyDepartmentId == null || facultyDepartmentId.isBlank()) {
            return repo.list(orgId, q, isActive, page, size);
        }
        return repo.list(orgId, q, isActive, facultyDepartmentId, page, size);
    }

    @Transactional(readOnly = true)
    public CurriculumResponse get(String id) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, MODULE);
        return repo.require(id, orgId);
    }

    @Transactional
    public CurriculumResponse create(CurriculumRequest request) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        CurriculumResponse created = (request.admissionTarget() == null && request.durationText() == null
            && request.totalCredits() == null && request.totalHours() == null)
            ? repo.create(orgId, request.code(), request.name(),
                request.description(), request.gradeLevel(), request.majorCode(),
                request.facultyDepartmentId(), actor.userId())
            : repo.create(orgId, request.code(), request.name(),
                request.description(), request.gradeLevel(), request.majorCode(),
                request.facultyDepartmentId(), request.admissionTarget(), request.durationText(),
                request.totalCredits(), request.totalHours(), actor.userId());
        audit.record(orgId, actor.userId(), "CURRICULUM_CREATED", created.id(), created);
        return created;
    }

    @Transactional
    public CurriculumResponse update(String id, CurriculumUpdateRequest request) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        CurriculumResponse updated = (request.admissionTarget() == null && request.durationText() == null
            && request.totalCredits() == null && request.totalHours() == null)
            ? repo.update(id, orgId, request.code(), request.name(),
                request.description(), request.gradeLevel(), request.majorCode(),
                request.facultyDepartmentId(), request.version(), actor.userId())
            : repo.update(id, orgId, request.code(), request.name(),
                request.description(), request.gradeLevel(), request.majorCode(),
                request.facultyDepartmentId(), request.admissionTarget(), request.durationText(),
                request.totalCredits(), request.totalHours(), request.version(), actor.userId());
        audit.record(orgId, actor.userId(), "CURRICULUM_UPDATED", id, updated);
        return updated;
    }

    @Transactional
    public CurriculumResponse setActive(String id, boolean active) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        CurriculumResponse updated = repo.setActive(id, orgId, active, actor.userId());
        audit.record(orgId, actor.userId(), "CURRICULUM_STATUS_CHANGED", id, updated);
        return updated;
    }

    @Transactional(readOnly = true)
    public List<CurriculumSubjectResponse> listSubjects(String curriculumId) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, MODULE);
        repo.require(curriculumId, orgId);
        return repo.listSubjects(curriculumId);
    }

    @Transactional
    public CurriculumSubjectResponse addSubject(String curriculumId, CurriculumSubjectRequest request) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        repo.require(curriculumId, orgId);
        subjectRepo.requireActive(request.subjectId(), orgId);
        ensureNoCycle(curriculumId, request.subjectId(), request.prerequisiteSubjectIds());
        validateHourBreakdown(request.totalHours(), request.theoryHours(), request.practiceHours(),
            request.enterpriseHours(), request.examHours());

        boolean required = request.isRequired() == null ? true : request.isRequired();
        CurriculumSubjectResponse result;
        if (request.hasGdnnMetadata()) {
            result = repo.addSubject(curriculumId, request.subjectId(),
                request.sequenceNo(), request.resolvedSemesterNo(), request.resolvedStageNo(),
                request.credits(), request.resolvedKnowledgeBlock(),
                request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.resolvedTotalHours(),
                request.theoryHours(), request.practiceHours(),
                request.enterpriseHours(), request.examHours(),
                required, request.notes(), request.prerequisiteSubjectIds());
        } else if (request.semesterNo() == null && request.stageNo() == null) {
            result = repo.addSubject(curriculumId, request.subjectId(),
                request.sequenceNo(), request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        } else if (request.semesterNo() == null) {
            result = repo.addSubject(curriculumId, request.subjectId(),
                request.sequenceNo(), request.resolvedStageNo(), request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        } else {
            result = repo.addSubject(curriculumId, request.subjectId(),
                request.sequenceNo(), request.resolvedSemesterNo(), request.resolvedStageNo(),
                request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        }
        audit.record(orgId, actor.userId(), "CURRICULUM_SUBJECT_ADDED", curriculumId, result);
        return result;
    }

    @Transactional
    public CurriculumSubjectResponse updateSubject(String curriculumId, String subjectId,
                                                   CurriculumSubjectUpdateRequest request) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        repo.require(curriculumId, orgId);
        ensureNoCycle(curriculumId, subjectId, request.prerequisiteSubjectIds());
        validateHourBreakdown(request.totalHours(), request.theoryHours(), request.practiceHours(),
            request.enterpriseHours(), request.examHours());

        boolean required = request.isRequired() == null ? true : request.isRequired();
        CurriculumSubjectResponse result;
        if (request.hasGdnnMetadata()) {
            result = repo.updateSubject(curriculumId, subjectId,
                request.sequenceNo(), request.resolvedSemesterNo(), request.resolvedStageNo(),
                request.credits(), request.resolvedKnowledgeBlock(),
                request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.resolvedTotalHours(),
                request.theoryHours(), request.practiceHours(),
                request.enterpriseHours(), request.examHours(),
                required, request.notes(), request.prerequisiteSubjectIds());
        } else if (request.semesterNo() == null && request.stageNo() == null) {
            result = repo.updateSubject(curriculumId, subjectId,
                request.sequenceNo(), request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        } else if (request.semesterNo() == null) {
            result = repo.updateSubject(curriculumId, subjectId,
                request.sequenceNo(), request.resolvedStageNo(), request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        } else {
            result = repo.updateSubject(curriculumId, subjectId,
                request.sequenceNo(), request.resolvedSemesterNo(), request.resolvedStageNo(),
                request.requiredSessions(), request.sessionMinutes(),
                request.sessionsPerWeek(), request.theoryHours(), request.practiceHours(), required,
                request.notes(), request.prerequisiteSubjectIds());
        }
        audit.record(orgId, actor.userId(), "CURRICULUM_SUBJECT_UPDATED", curriculumId, result);
        return result;
    }

    private void validateHourBreakdown(Double totalHours, Double theoryHours, Double practiceHours,
                                       Double enterpriseHours, Double examHours) {
        if (totalHours == null || totalHours <= 0) return;
        boolean anyPart = theoryHours != null || practiceHours != null
            || enterpriseHours != null || examHours != null;
        if (!anyPart) return;
        double sum = nz(theoryHours) + nz(practiceHours) + nz(enterpriseHours) + nz(examHours);
        if (sum > 0 && Math.abs(totalHours - sum) > 0.01) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "Tổng số giờ (" + totalHours + ") không khớp tổng Lý thuyết + Thực hành tại trường + Thực tập doanh nghiệp + Thi (" + sum + ")");
        }
    }

    private static double nz(Double v) {
        return v == null ? 0d : Math.max(0d, v);
    }

    private void ensureNoCycle(String curriculumId, String subjectId, List<String> prerequisiteIds) {
        if (prerequisiteIds == null || prerequisiteIds.isEmpty()) return;
        Set<String> requested = new LinkedHashSet<>(prerequisiteIds);
        if (requested.contains(subjectId)) {
            throw new AppException(ErrorCode.PREREQUISITE_CYCLE,
                "Môn không thể là tiên quyết của chính nó");
        }
        Map<String, List<String>> edges = new HashMap<>(repo.prerequisiteEdges(curriculumId));
        edges.remove(subjectId);
        for (String prerequisiteId : requested) {
            if (reaches(edges, prerequisiteId, subjectId)) {
                throw new AppException(ErrorCode.PREREQUISITE_CYCLE,
                    "Quan hệ tiên quyết tạo vòng lặp trong chương trình");
            }
        }
    }

    private boolean reaches(Map<String, List<String>> edges, String from, String target) {
        Deque<String> stack = new ArrayDeque<>(List.of(from));
        Set<String> seen = new HashSet<>();
        while (!stack.isEmpty()) {
            String current = stack.pop();
            if (!seen.add(current)) continue;
            if (current.equals(target)) return true;
            for (String next : edges.getOrDefault(current, List.of())) stack.push(next);
        }
        return false;
    }

    @Transactional
    public void removeSubject(String curriculumId, String subjectId) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        repo.require(curriculumId, orgId);
        repo.removeSubject(curriculumId, subjectId);
        audit.record(orgId, actor.userId(), "CURRICULUM_SUBJECT_REMOVED", curriculumId,
            Map.of("subjectId", subjectId));
    }
}
