package com.mems.repository;

import com.mems.schedule.TeacherUnavailableTime;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Repository
public class TeacherUnavailableTimeRepository {
    private final JdbcTemplate jdbc;

    public TeacherUnavailableTimeRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<TeacherUnavailableTime> listByTeacher(String orgId, String teacherId) {
        return jdbc.query("""
            SELECT id, org_id, teacher_id, start_at, end_at, reason, status,
                   requested_by, approved_by, approved_at, reject_reason, created_at, updated_at
            FROM teacher_unavailable_time
            WHERE org_id = ? AND teacher_id = ?
            ORDER BY start_at DESC
            """, this::mapRow, orgId, teacherId);
    }

    public List<TeacherUnavailableTime> listByStatus(String orgId, String status) {
        if (status == null || status.isBlank()) {
            return jdbc.query("""
                SELECT id, org_id, teacher_id, start_at, end_at, reason, status,
                       requested_by, approved_by, approved_at, reject_reason, created_at, updated_at
                FROM teacher_unavailable_time
                WHERE org_id = ?
                ORDER BY created_at DESC
                """, this::mapRow, orgId);
        }
        return jdbc.query("""
            SELECT id, org_id, teacher_id, start_at, end_at, reason, status,
                   requested_by, approved_by, approved_at, reject_reason, created_at, updated_at
            FROM teacher_unavailable_time
            WHERE org_id = ? AND status = ?
            ORDER BY created_at DESC
            """, this::mapRow, orgId, status.trim().toUpperCase());
    }

    public Map<String, List<TeacherUnavailableTime>> listApprovedOverlapping(
        String orgId, Collection<String> teacherIds, Instant from, Instant to
    ) {
        Map<String, List<TeacherUnavailableTime>> result = new LinkedHashMap<>();
        if (teacherIds == null || teacherIds.isEmpty()) return result;
        List<String> ids = new ArrayList<>(teacherIds);
        String placeholders = String.join(",", ids.stream().map(id -> "?").toList());
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.add(Timestamp.from(to));
        args.add(Timestamp.from(from));
        args.addAll(ids);
        jdbc.query("""
            SELECT id, org_id, teacher_id, start_at, end_at, reason, status,
                   requested_by, approved_by, approved_at, reject_reason, created_at, updated_at
            FROM teacher_unavailable_time
            WHERE org_id = ? AND status = 'APPROVED'
              AND start_at < ? AND end_at > ?
              AND teacher_id IN (""" + placeholders + """
            )
            ORDER BY teacher_id, start_at
            """, rs -> {
            TeacherUnavailableTime item = mapRow(rs, 0);
            result.computeIfAbsent(item.teacherId(), k -> new ArrayList<>()).add(item);
        }, args.toArray());
        return result;
    }

    public Optional<TeacherUnavailableTime> findById(String orgId, String id) {
        List<TeacherUnavailableTime> rows = jdbc.query("""
            SELECT id, org_id, teacher_id, start_at, end_at, reason, status,
                   requested_by, approved_by, approved_at, reject_reason, created_at, updated_at
            FROM teacher_unavailable_time
            WHERE org_id = ? AND id = ?
            """, this::mapRow, orgId, id);
        return rows.stream().findFirst();
    }

    public String insert(String orgId, String teacherId, Instant startAt, Instant endAt,
                         String reason, String status, String requestedBy,
                         String approvedBy, Instant approvedAt) {
        String id = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO teacher_unavailable_time
              (id, org_id, teacher_id, start_at, end_at, reason, status,
               requested_by, approved_by, approved_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3), NOW(3))
            """, id, orgId, teacherId,
            Timestamp.from(startAt), Timestamp.from(endAt), reason, status,
            requestedBy, approvedBy, approvedAt == null ? null : Timestamp.from(approvedAt));
        return id;
    }

    public int approve(String orgId, String teacherId, String id, String approvedBy) {
        return jdbc.update("""
            UPDATE teacher_unavailable_time
            SET status = 'APPROVED', approved_by = ?, approved_at = NOW(3),
                reject_reason = NULL, updated_at = NOW(3)
            WHERE org_id = ? AND teacher_id = ? AND id = ? AND status = 'PENDING'
            """, approvedBy, orgId, teacherId, id);
    }

    public int reject(String orgId, String teacherId, String id, String approvedBy, String rejectReason) {
        return jdbc.update("""
            UPDATE teacher_unavailable_time
            SET status = 'REJECTED', approved_by = ?, approved_at = NOW(3),
                reject_reason = ?, updated_at = NOW(3)
            WHERE org_id = ? AND teacher_id = ? AND id = ? AND status = 'PENDING'
            """, approvedBy, rejectReason, orgId, teacherId, id);
    }

    public int deleteOwnPending(String orgId, String teacherId, String id) {
        return jdbc.update("""
            DELETE FROM teacher_unavailable_time
            WHERE org_id = ? AND teacher_id = ? AND id = ? AND status = 'PENDING'
            """, orgId, teacherId, id);
    }

    private TeacherUnavailableTime mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new TeacherUnavailableTime(
            rs.getString("id"),
            rs.getString("org_id"),
            rs.getString("teacher_id"),
            toInstant(rs.getTimestamp("start_at")),
            toInstant(rs.getTimestamp("end_at")),
            rs.getString("reason"),
            rs.getString("status"),
            rs.getString("requested_by"),
            rs.getString("approved_by"),
            toInstant(rs.getTimestamp("approved_at")),
            rs.getString("reject_reason"),
            toInstant(rs.getTimestamp("created_at")),
            toInstant(rs.getTimestamp("updated_at"))
        );
    }

    private Instant toInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }
}
