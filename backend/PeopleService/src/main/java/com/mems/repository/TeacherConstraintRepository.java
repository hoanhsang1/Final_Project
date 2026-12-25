package com.mems.repository;

import com.mems.dto.TeacherWorkloadDefaultDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Lưu trữ định mức mặc định theo loại hợp đồng, ghi đè theo giáo viên và priority môn học. */
@Repository
public class TeacherConstraintRepository {
    private final JdbcTemplate jdbc;

    public TeacherConstraintRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record ConstraintOverrideRow(
        String userId,
        String orgId,
        Integer maxPeriodsPerDay,
        Integer maxPeriodsPerWeek,
        Integer maxConsecutivePeriods,
        Integer minBreakMinutes,
        String note,
        Instant updatedAt
    ) {}

    public List<TeacherWorkloadDefaultDto> listDefaults(String orgId) {
        return jdbc.query("""
            SELECT contract_type, max_periods_per_day, max_periods_per_week,
                   max_consecutive_periods, min_break_minutes, updated_at
            FROM teacher_workload_default
            WHERE org_id = ?
            ORDER BY contract_type
            """, (rs, i) -> {
            Timestamp ts = rs.getTimestamp("updated_at");
            return new TeacherWorkloadDefaultDto(
                rs.getString("contract_type"),
                rs.getInt("max_periods_per_day"),
                rs.getInt("max_periods_per_week"),
                rs.getInt("max_consecutive_periods"),
                rs.getInt("min_break_minutes"),
                ts == null ? null : ts.toInstant()
            );
        }, orgId);
    }

    public Optional<TeacherWorkloadDefaultDto> findDefault(String orgId, String contractType) {
        return listDefaults(orgId).stream()
            .filter(d -> d.contractType().equalsIgnoreCase(contractType))
            .findFirst();
    }

    public void upsertDefault(String orgId, String contractType, int maxDay, int maxWeek,
                              int maxConsec, int minBreak, String actorId) {
        jdbc.update("""
            INSERT INTO teacher_workload_default
              (org_id, contract_type, max_periods_per_day, max_periods_per_week,
               max_consecutive_periods, min_break_minutes, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW(3))
            ON DUPLICATE KEY UPDATE
              max_periods_per_day = VALUES(max_periods_per_day),
              max_periods_per_week = VALUES(max_periods_per_week),
              max_consecutive_periods = VALUES(max_consecutive_periods),
              min_break_minutes = VALUES(min_break_minutes),
              updated_by = VALUES(updated_by),
              updated_at = NOW(3)
            """, orgId, contractType, maxDay, maxWeek, maxConsec, minBreak, actorId);
    }

    public Optional<ConstraintOverrideRow> findOverride(String userId, String orgId) {
        List<ConstraintOverrideRow> rows = jdbc.query("""
            SELECT user_id, org_id, max_periods_per_day, max_periods_per_week,
                   max_consecutive_periods, min_break_minutes, note, updated_at
            FROM teacher_constraint
            WHERE user_id = ? AND org_id = ?
            """, (rs, i) -> {
            Timestamp ts = rs.getTimestamp("updated_at");
            return new ConstraintOverrideRow(
                rs.getString("user_id"),
                rs.getString("org_id"),
                (Integer) rs.getObject("max_periods_per_day"),
                (Integer) rs.getObject("max_periods_per_week"),
                (Integer) rs.getObject("max_consecutive_periods"),
                (Integer) rs.getObject("min_break_minutes"),
                rs.getString("note"),
                ts == null ? null : ts.toInstant()
            );
        }, userId, orgId);
        return rows.stream().findFirst();
    }

    public void upsertOverride(String userId, String orgId, Integer maxDay, Integer maxWeek,
                               Integer maxConsec, Integer minBreak, String note, String actorId) {
        jdbc.update("""
            INSERT INTO teacher_constraint
              (user_id, org_id, max_periods_per_day, max_periods_per_week,
               max_consecutive_periods, min_break_minutes, note, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3))
            ON DUPLICATE KEY UPDATE
              max_periods_per_day = VALUES(max_periods_per_day),
              max_periods_per_week = VALUES(max_periods_per_week),
              max_consecutive_periods = VALUES(max_consecutive_periods),
              min_break_minutes = VALUES(min_break_minutes),
              note = VALUES(note),
              updated_by = VALUES(updated_by),
              updated_at = NOW(3)
            """, userId, orgId, maxDay, maxWeek, maxConsec, minBreak, note, actorId);
    }

    public void deleteOverride(String userId, String orgId) {
        jdbc.update("DELETE FROM teacher_constraint WHERE user_id = ? AND org_id = ?", userId, orgId);
    }

    public Map<String, Integer> subjectPriorities(String userId, String orgId) {
        Map<String, Integer> result = new LinkedHashMap<>();
        jdbc.query("""
            SELECT subject_id, priority
            FROM teacher_subject
            WHERE (teacher_id = ? OR user_id = ?) AND (org_id = ? OR org_id IS NULL)
              AND status = 'APPROVED'
            """, rs -> {
            result.put(rs.getString("subject_id"), rs.getInt("priority"));
        }, userId, userId, orgId);
        return result;
    }

    public void updateSubjectPriority(String userId, String orgId, String subjectId, int priority) {
        jdbc.update("""
            UPDATE teacher_subject
            SET priority = ?
            WHERE (teacher_id = ? OR user_id = ?) AND subject_id = ?
              AND (org_id = ? OR org_id IS NULL)
            """, priority, userId, userId, subjectId, orgId);
    }
}
