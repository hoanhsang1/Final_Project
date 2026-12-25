package com.mems.repository;

import com.mems.dto.TeacherAvailabilityEntryResponse;
import com.mems.schedule.TeacherAvailability;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Khoảng rảnh/bận theo tuần của giáo viên; mọi truy vấn đều lọc org_id. */
@Repository
public class TeacherAvailabilityRepository {
    private final JdbcTemplate jdbc;

    public TeacherAvailabilityRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<TeacherAvailability> listByTeacher(String orgId, String teacherId) {
        return jdbc.query("""
            SELECT weekday, from_period, to_period, kind
            FROM teacher_availability WHERE org_id=? AND teacher_id=? AND status='APPROVED'
            ORDER BY weekday, from_period, to_period
            """, (rs, rowNum) -> new TeacherAvailability(
                rs.getInt("weekday"),
                rs.getInt("from_period"),
                rs.getInt("to_period"),
                TeacherAvailability.Kind.valueOf(rs.getString("kind"))), orgId, teacherId);
    }

    /** Nạp toàn bộ bản ghi kèm trạng thái duyệt cho UI. */
    public List<TeacherAvailabilityEntryResponse> listEntriesByTeacher(String orgId, String teacherId) {
        return jdbc.query("""
            SELECT id, teacher_id, weekday, from_period, to_period, kind,
                   status, reason, requested_by, approved_by, approved_at, reject_reason
            FROM teacher_availability WHERE org_id=? AND teacher_id=?
            ORDER BY weekday, from_period, to_period
            """, this::mapEntry, orgId, teacherId);
    }

    /** Danh sách theo trạng thái (PENDING/APPROVED/REJECTED) cho Phòng Giáo vụ duyệt. */
    public List<TeacherAvailabilityEntryResponse> listEntriesByStatus(String orgId, String status) {
        if (status == null || status.isBlank()) {
            return jdbc.query("""
                SELECT id, teacher_id, weekday, from_period, to_period, kind,
                       status, reason, requested_by, approved_by, approved_at, reject_reason
                FROM teacher_availability WHERE org_id=?
                ORDER BY created_at DESC
                """, this::mapEntry, orgId);
        }
        return jdbc.query("""
            SELECT id, teacher_id, weekday, from_period, to_period, kind,
                   status, reason, requested_by, approved_by, approved_at, reject_reason
            FROM teacher_availability WHERE org_id=? AND status=?
            ORDER BY created_at DESC
            """, this::mapEntry, orgId, status.trim().toUpperCase());
    }

    /** Nạp lịch rảnh/bận ĐÃ DUYỆT của nhiều giáo viên trong một truy vấn (dành cho Solver). */
    public Map<String, List<TeacherAvailability>> listByTeachers(String orgId,
                                                                 Collection<String> teacherIds) {
        Map<String, List<TeacherAvailability>> result = new LinkedHashMap<>();
        if (teacherIds == null || teacherIds.isEmpty()) return result;
        List<String> ids = new ArrayList<>(teacherIds);
        String placeholders = String.join(",", ids.stream().map(id -> "?").toList());
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(ids);
        jdbc.query("""
            SELECT teacher_id, weekday, from_period, to_period, kind
            FROM teacher_availability WHERE org_id=? AND status='APPROVED' AND teacher_id IN (""" + placeholders + """
            ) ORDER BY teacher_id, weekday, from_period, to_period
            """, rs -> {
                result.computeIfAbsent(rs.getString("teacher_id"), key -> new ArrayList<>())
                    .add(new TeacherAvailability(rs.getInt("weekday"), rs.getInt("from_period"),
                        rs.getInt("to_period"),
                        TeacherAvailability.Kind.valueOf(rs.getString("kind"))));
            }, args.toArray());
        return result;
    }

    public void deleteByTeacher(String orgId, String teacherId) {
        jdbc.update("DELETE FROM teacher_availability WHERE org_id=? AND teacher_id=?", orgId, teacherId);
    }

    public void insert(String orgId, String teacherId, TeacherAvailability entry, Instant now) {
        jdbc.update("""
            INSERT INTO teacher_availability(id, org_id, teacher_id, weekday, from_period,
                                             to_period, kind, status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,'APPROVED',?,?)
            """, UUID.randomUUID().toString(), orgId, teacherId, entry.weekday(),
            entry.fromPeriod(), entry.toPeriod(), entry.kind().name(),
            Timestamp.from(now), Timestamp.from(now));
    }

    public String insertRequest(String orgId, String teacherId, int weekday, int fromPeriod,
                                int toPeriod, String kind, String status, String reason,
                                String requestedBy, String approvedBy, Instant approvedAt) {
        String id = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO teacher_availability(
              id, org_id, teacher_id, weekday, from_period, to_period, kind,
              status, reason, requested_by, approved_by, approved_at, created_at, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,NOW(3),NOW(3))
            """, id, orgId, teacherId, weekday, fromPeriod, toPeriod, kind,
            status, reason, requestedBy, approvedBy,
            approvedAt == null ? null : Timestamp.from(approvedAt));
        return id;
    }

    public int approve(String orgId, String teacherId, String id, String approvedBy) {
        return jdbc.update("""
            UPDATE teacher_availability
            SET status='APPROVED', approved_by=?, approved_at=NOW(3),
                reject_reason=NULL, updated_at=NOW(3)
            WHERE org_id=? AND teacher_id=? AND id=? AND status='PENDING'
            """, approvedBy, orgId, teacherId, id);
    }

    public int reject(String orgId, String teacherId, String id, String approvedBy, String rejectReason) {
        return jdbc.update("""
            UPDATE teacher_availability
            SET status='REJECTED', approved_by=?, approved_at=NOW(3),
                reject_reason=?, updated_at=NOW(3)
            WHERE org_id=? AND teacher_id=? AND id=? AND status='PENDING'
            """, approvedBy, rejectReason, orgId, teacherId, id);
    }

    private TeacherAvailabilityEntryResponse mapEntry(java.sql.ResultSet rs, int rowNum)
        throws java.sql.SQLException {
        Timestamp approvedAt = rs.getTimestamp("approved_at");
        return new TeacherAvailabilityEntryResponse(
            rs.getString("id"),
            rs.getString("teacher_id"),
            rs.getInt("weekday"),
            rs.getInt("from_period"),
            rs.getInt("to_period"),
            rs.getString("kind"),
            rs.getString("status"),
            rs.getString("reason"),
            rs.getString("requested_by"),
            rs.getString("approved_by"),
            approvedAt == null ? null : approvedAt.toInstant(),
            rs.getString("reject_reason")
        );
    }
}
