package com.mems.service;

import com.mems.dto.EscalationRuleDto;
import com.mems.dto.EscalationSettingsUpdateRequest;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.security.PeopleFacilityClient;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Quy tắc leo thang cấp tổ chức (mặc định 2 cấp: 60 phút & 240 phút)
 * và job định kỳ cảnh báo đúng Trưởng phòng phụ trách CSVC (không gửi người sửa).
 */
@Service
public class EscalationService {
    private static final List<EscalationRuleDto> DEFAULT_RULES = List.of(
        new EscalationRuleDto(1, 60, true),
        new EscalationRuleDto(2, 240, true)
    );

    private final JdbcTemplate jdbc;
    private final PeopleFacilityClient people;
    private final IncidentEventLogger eventLog;

    public EscalationService(JdbcTemplate jdbc, PeopleFacilityClient people, IncidentEventLogger eventLog) {
        this.jdbc = jdbc;
        this.people = people;
        this.eventLog = eventLog;
    }

    @Transactional(readOnly = true)
    public List<EscalationRuleDto> getRules(String orgId) {
        List<EscalationRuleDto> stored = loadStoredRules(orgId);
        return stored.isEmpty() ? DEFAULT_RULES : stored;
    }

    @Transactional
    public List<EscalationRuleDto> updateRules(String orgId, EscalationSettingsUpdateRequest request) {
        if (request == null || request.rules() == null || request.rules().isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Escalation rules are required");
        }
        List<EscalationRuleDto> sorted = new ArrayList<>(request.rules());
        sorted.sort(Comparator.comparingInt(EscalationRuleDto::level));
        Set<Integer> seenLevels = new HashSet<>();
        int prevMinutes = 0;
        for (EscalationRuleDto rule : sorted) {
            if (rule.level() < 1 || !seenLevels.add(rule.level())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR, "Duplicate or invalid escalation level");
            }
            if (rule.afterMinutes() <= 0 || rule.afterMinutes() <= prevMinutes) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "afterMinutes must be positive and strictly increasing by level");
            }
            prevMinutes = rule.afterMinutes();
        }

        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("DELETE FROM repair_escalation_rule WHERE org_id=?", orgId);
        for (EscalationRuleDto rule : sorted) {
            jdbc.update("""
                INSERT INTO repair_escalation_rule(id, org_id, level, after_minutes, enabled, created_at, updated_at)
                VALUES (?,?,?,?,?,?,?)
                """, UUID.randomUUID().toString(), orgId, rule.level(), rule.afterMinutes(),
                rule.enabled(), now, now);
        }
        return loadStoredRules(orgId);
    }

    /** Quét sự cố `assigned` chưa bắt đầu sửa và nâng cấp leo thang nguyên tử (CAS). */
    public int processDueEscalations(Instant now) {
        Instant ref = now != null ? now : Instant.now();
        List<PendingIncident> candidates = jdbc.query("""
            SELECT i.id, i.org_id, e.name AS equipment_name, i.assigned_at,
                   COALESCE(i.escalation_level, 0) AS escalation_level
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.status='assigned' AND i.started_at IS NULL AND i.assigned_at IS NOT NULL
              AND e.deleted_at IS NULL
            """, (rs, n) -> new PendingIncident(
                rs.getString("id"), rs.getString("org_id"), rs.getString("equipment_name"),
                rs.getTimestamp("assigned_at").toInstant(), rs.getInt("escalation_level")));

        if (candidates.isEmpty()) return 0;

        Map<String, List<EscalationRuleDto>> rulesByOrg = new HashMap<>();
        int escalatedCount = 0;
        Timestamp nowTs = Timestamp.from(ref);

        for (PendingIncident inc : candidates) {
            List<EscalationRuleDto> enabledRules = rulesByOrg.computeIfAbsent(inc.orgId(), org -> {
                List<EscalationRuleDto> stored = loadStoredRules(org);
                List<EscalationRuleDto> effective = stored.isEmpty() ? DEFAULT_RULES : stored;
                return effective.stream().filter(EscalationRuleDto::enabled)
                    .sorted(Comparator.comparingInt(EscalationRuleDto::level)).toList();
            });
            if (enabledRules.isEmpty()) continue;

            long elapsedMinutes = Duration.between(inc.assignedAt(), ref).toMinutes();
            int targetLevel = inc.currentLevel();
            int matchedMinutes = 0;
            for (EscalationRuleDto rule : enabledRules) {
                if (elapsedMinutes >= rule.afterMinutes() && rule.level() > targetLevel) {
                    targetLevel = rule.level();
                    matchedMinutes = rule.afterMinutes();
                }
            }
            if (targetLevel <= inc.currentLevel()) continue;

            int updated = jdbc.update("""
                UPDATE incident_report
                SET escalation_level=?, last_escalated_at=?, updated_at=?
                WHERE id=? AND org_id=? AND status='assigned' AND started_at IS NULL
                  AND COALESCE(escalation_level, 0)=?
                """, targetLevel, nowTs, nowTs, inc.id(), inc.orgId(), inc.currentLevel());
            if (updated == 1) {
                escalatedCount++;
                eventLog.log(inc.orgId(), inc.id(), "ESCALATED", null,
                    Map.of("level", targetLevel, "afterMinutes", matchedMinutes, "elapsedMinutes", elapsedMinutes));
                people.notifyFacilityHeads(inc.orgId(), "FACILITY_INCIDENT_ESCALATED",
                    "Cảnh báo leo thang sự cố (cấp " + targetLevel + ")",
                    "Sự cố thiết bị " + inc.equipmentName() + " đã quá " + elapsedMinutes
                        + " phút kể từ khi giao mà chưa bắt đầu sửa.",
                    "FACILITY_INCIDENT", inc.id());
            }
        }
        return escalatedCount;
    }

    private List<EscalationRuleDto> loadStoredRules(String orgId) {
        return jdbc.query("""
            SELECT level, after_minutes, enabled
            FROM repair_escalation_rule
            WHERE org_id=?
            ORDER BY level ASC
            """, (rs, n) -> new EscalationRuleDto(
                rs.getInt("level"), rs.getInt("after_minutes"), rs.getBoolean("enabled")),
            orgId);
    }

    private record PendingIncident(String id, String orgId, String equipmentName,
                                   Instant assignedAt, int currentLevel) {}
}
