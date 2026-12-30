package com.mems.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Bảng lịch nháp. Mọi truy vấn đều xác thực `org_id` (trực tiếp ở schedule_draft,
 * hoặc qua join khi đọc item/mục chưa xếp) và không bao giờ ghi `session`.
 */
@Repository
public class ScheduleDraftRepository {
    private final JdbcTemplate jdbc;

    public ScheduleDraftRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ------------------------------------------------------------------ draft

    public void insertDraft(String id, String orgId, String departmentId, String paramsJson,
                            String summaryJson, String createdBy, Instant now) {
        insertDraft(id, orgId, departmentId, null, 1, paramsJson, summaryJson, createdBy, now);
    }

    public void insertDraft(String id, String orgId, String departmentId,
                            String facultyDepartmentId, int semesterNo,
                            String paramsJson, String summaryJson, String createdBy, Instant now) {
        jdbc.update("""
            INSERT INTO schedule_draft(id, org_id, department_id, faculty_department_id, semester_no,
                                       status, params, summary, created_by, created_at)
            VALUES (?,?,?,?,?,'DRAFT',?,?,?,?)
            """, id, orgId, departmentId, facultyDepartmentId, Math.max(1, semesterNo),
            paramsJson, summaryJson, createdBy, Timestamp.from(now));
    }

    public DraftRow findDraft(String orgId, String departmentId, String draftId) {
        List<DraftRow> rows = jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=? AND department_id=? AND id=?
            """, this::mapDraft, orgId, departmentId, draftId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public DraftRow findDraftById(String orgId, String draftId) {
        List<DraftRow> rows = jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=? AND id=?
            """, this::mapDraft, orgId, draftId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    /** Khoá dòng nháp để chống xác nhận/huỷ song song. */
    public DraftRow lockDraft(String orgId, String departmentId, String draftId) {
        List<DraftRow> rows = jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=? AND department_id=? AND id=? FOR UPDATE
            """, this::mapDraft, orgId, departmentId, draftId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public DraftRow lockDraftById(String orgId, String draftId) {
        List<DraftRow> rows = jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=? AND id=? FOR UPDATE
            """, this::mapDraft, orgId, draftId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public List<DraftRow> listDrafts(String orgId, String departmentId, String status) {
        StringBuilder sql = new StringBuilder("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=? AND department_id=?
            """);
        List<Object> args = new ArrayList<>(List.of(orgId, departmentId));
        if (status != null && !status.isBlank()) {
            sql.append(" AND status=?");
            args.add(status);
        }
        sql.append(" ORDER BY created_at DESC");
        return jdbc.query(sql.toString(), this::mapDraft, args.toArray());
    }

    public List<DraftRow> listFacultyDrafts(String orgId, String facultyDepartmentId, String status) {
        StringBuilder sql = new StringBuilder("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft WHERE org_id=?
            """);
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        if (facultyDepartmentId != null && !facultyDepartmentId.isBlank()) {
            sql.append(" AND faculty_department_id=?");
            args.add(facultyDepartmentId.trim());
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status=?");
            args.add(status.trim());
        }
        sql.append(" ORDER BY created_at DESC");
        return jdbc.query(sql.toString(), this::mapDraft, args.toArray());
    }

    public void markSubmitted(String orgId, String draftId, String actorId, Instant now, Instant expiresAt) {
        jdbc.update("""
            UPDATE schedule_draft
            SET status='PENDING_FACULTY_REVIEW', submitted_by=?, submitted_at=?,
                expires_at=?, reminder_sent_at=NULL, updated_at=?
            WHERE org_id=? AND id=?
            """, actorId, Timestamp.from(now), Timestamp.from(expiresAt), Timestamp.from(now), orgId, draftId);
    }

    public void markFacultyApproved(String orgId, String draftId, String actorId, String note, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft
            SET status='FACULTY_APPROVED', reviewed_by=?, reviewed_at=?,
                review_note=COALESCE(?, review_note), updated_at=?
            WHERE org_id=? AND id=?
            """, actorId, Timestamp.from(now), note, Timestamp.from(now), orgId, draftId);
    }

    public void markRevisionRequired(String orgId, String draftId, String actorId, String note, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft
            SET status='REVISION_REQUIRED', reviewed_by=?, reviewed_at=?,
                review_note=?, updated_at=?
            WHERE org_id=? AND id=?
            """, actorId, Timestamp.from(now), note, Timestamp.from(now), orgId, draftId);
    }

    public void markRejected(String orgId, String draftId, String actorId, String note, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft
            SET status='REJECTED', reviewed_by=?, reviewed_at=?,
                review_note=?, updated_at=?
            WHERE org_id=? AND id=?
            """, actorId, Timestamp.from(now), note, Timestamp.from(now), orgId, draftId);
    }

    public void markPublished(String orgId, String draftId, String actorId, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft
            SET status='PUBLISHED', published_by=?, published_at=?, confirmed_at=?, updated_at=?
            WHERE org_id=? AND id=?
            """, actorId, Timestamp.from(now), Timestamp.from(now), Timestamp.from(now), orgId, draftId);
    }

    public void markConfirmed(String orgId, String draftId, Instant confirmedAt) {
        jdbc.update("""
            UPDATE schedule_draft SET status='CONFIRMED', confirmed_at=?, updated_at=?
            WHERE org_id=? AND id=?
            """, Timestamp.from(confirmedAt), Timestamp.from(confirmedAt), orgId, draftId);
    }

    public void markDiscarded(String orgId, String draftId, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft SET status='DISCARDED', updated_at=?
            WHERE org_id=? AND id=?
            """, Timestamp.from(now), orgId, draftId);
    }

    public void markExpired(String orgId, String draftId, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft SET status='EXPIRED', updated_at=?
            WHERE org_id=? AND id=?
            """, Timestamp.from(now), orgId, draftId);
    }

    public void markReminderSent(String orgId, String draftId, Instant now) {
        jdbc.update("""
            UPDATE schedule_draft SET reminder_sent_at=?, updated_at=?
            WHERE org_id=? AND id=?
            """, Timestamp.from(now), Timestamp.from(now), orgId, draftId);
    }

    public List<DraftRow> findPendingNeedingReminder(Instant threshold) {
        return jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft
            WHERE status='PENDING_FACULTY_REVIEW'
              AND expires_at IS NOT NULL AND expires_at <= ?
              AND reminder_sent_at IS NULL
            """, this::mapDraft, Timestamp.from(threshold));
    }

    public List<DraftRow> findOverduePending(Instant now) {
        return jdbc.query("""
            SELECT id, org_id, department_id, faculty_department_id, semester_no, status,
                   params, summary, review_note, created_by, submitted_by, submitted_at,
                   reviewed_by, reviewed_at, published_by, published_at, expires_at, reminder_sent_at,
                   created_at, confirmed_at
            FROM schedule_draft
            WHERE status='PENDING_FACULTY_REVIEW'
              AND expires_at IS NOT NULL AND expires_at <= ?
            """, this::mapDraft, Timestamp.from(now));
    }

    public void markItemRevision(String orgId, String draftId, String itemId, boolean requested, String note) {
        jdbc.update("""
            UPDATE schedule_draft_item
            SET revision_requested=?, review_note=?
            WHERE id=? AND draft_id IN (SELECT d.id FROM schedule_draft d WHERE d.org_id=? AND d.id=?)
            """, requested, note, itemId, orgId, draftId);
    }

    public void insertHistory(String orgId, String draftId, String fromStatus, String toStatus,
                              String actorId, String actorName, String action, String reason, String note) {
        jdbc.update("""
            INSERT INTO schedule_draft_history
                (id, org_id, draft_id, from_status, to_status, actor_id, actor_name, action, reason, note, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
            """, java.util.UUID.randomUUID().toString(), orgId, draftId, fromStatus, toStatus,
            actorId, actorName, action, reason, note, Timestamp.from(Instant.now()));
    }

    public List<java.util.Map<String, Object>> listHistory(String orgId, String draftId) {
        return jdbc.queryForList("""
            SELECT id, from_status AS fromStatus, to_status AS toStatus,
                   actor_id AS actorId, actor_name AS actorName,
                   action, reason, note, created_at AS createdAt
            FROM schedule_draft_history
            WHERE org_id=? AND draft_id=?
            ORDER BY created_at DESC
            """, orgId, draftId);
    }

    // ------------------------------------------------------------------- item

    public void insertItem(ItemRow item) {
        jdbc.update("""
            INSERT INTO schedule_draft_item(id, draft_id, class_id, subject_id, teacher_id,
                                            teacher_name, room_id, room_code, subject_name,
                                            start_time, end_time, week_no, is_exception,
                                            exception_type, exception_reason, is_manual_edit)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, item.id(), item.draftId(), item.classId(), item.subjectId(), item.teacherId(),
            item.teacherName(), item.roomId(), item.roomCode(), item.subjectName(),
            Timestamp.from(item.start()), Timestamp.from(item.end()), item.weekNo(),
            item.exception(), item.exceptionType(), item.exceptionReason(), item.manualEdit());
    }

    public ItemRow findItem(String orgId, String draftId, String itemId) {
        List<ItemRow> rows = jdbc.query("""
            SELECT i.* FROM schedule_draft_item i
            JOIN schedule_draft d ON d.id=i.draft_id
            WHERE d.org_id=? AND i.draft_id=? AND i.id=?
            """, this::mapItem, orgId, draftId, itemId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public List<ItemRow> listItems(String orgId, String draftId) {
        return jdbc.query("""
            SELECT i.* FROM schedule_draft_item i
            JOIN schedule_draft d ON d.id=i.draft_id
            WHERE d.org_id=? AND i.draft_id=?
            ORDER BY i.start_time, i.class_id, i.id
            """, this::mapItem, orgId, draftId);
    }

    public void updateItem(String orgId, String draftId, String itemId, String roomId,
                           String roomCode, String teacherId, String teacherName,
                           Instant start, Instant end) {
        jdbc.update("""
            UPDATE schedule_draft_item
            SET room_id=?, room_code=?, teacher_id=?, teacher_name=?,
                start_time=?, end_time=?, is_manual_edit=TRUE
            WHERE id=? AND draft_id IN (
                SELECT d.id FROM schedule_draft d WHERE d.org_id=? AND d.id=?
            )
            """, roomId, roomCode, teacherId, teacherName,
            Timestamp.from(start), Timestamp.from(end), itemId, orgId, draftId);
    }

    // ------------------------------------------------------------ unscheduled

    public void insertUnscheduled(String id, String draftId, String classId, String subjectId,
                                  Integer sessionNo, String reason) {
        jdbc.update("""
            INSERT INTO schedule_draft_unscheduled(id, draft_id, class_id, subject_id,
                                                   session_no, reason)
            VALUES (?,?,?,?,?,?)
            """, id, draftId, classId, subjectId, sessionNo, reason);
    }

    public List<UnscheduledRow> listUnscheduled(String orgId, String draftId) {
        return jdbc.query("""
            SELECT u.id, u.class_id, u.subject_id, u.session_no, u.reason
            FROM schedule_draft_unscheduled u
            JOIN schedule_draft d ON d.id=u.draft_id
            WHERE d.org_id=? AND u.draft_id=?
            ORDER BY u.class_id, u.subject_id, u.session_no
            """, (rs, row) -> new UnscheduledRow(rs.getString("id"),
            rs.getString("class_id"), rs.getString("subject_id"),
            (Integer) rs.getObject("session_no"), rs.getString("reason")),
            orgId, draftId);
    }

    public int deleteUnscheduledById(String orgId, String draftId, String unscheduledId) {
        return jdbc.update("""
            DELETE FROM schedule_draft_unscheduled
            WHERE id=? AND draft_id IN (SELECT d.id FROM schedule_draft d WHERE d.org_id=? AND d.id=?)
            """, unscheduledId, orgId, draftId);
    }

    public void deleteOneUnscheduledByClassSubject(String orgId, String draftId, String classId, String subjectId) {
        List<String> ids = jdbc.queryForList("""
            SELECT u.id FROM schedule_draft_unscheduled u
            JOIN schedule_draft d ON d.id=u.draft_id
            WHERE d.org_id=? AND u.draft_id=? AND u.class_id=? AND u.subject_id=?
            ORDER BY u.session_no ASC LIMIT 1
            """, String.class, orgId, draftId, classId, subjectId);
        if (!ids.isEmpty()) {
            jdbc.update("DELETE FROM schedule_draft_unscheduled WHERE id=?", ids.get(0));
        }
    }

    public void updateSummary(String orgId, String draftId, String summaryJson) {
        jdbc.update("""
            UPDATE schedule_draft SET summary=?, updated_at=?
            WHERE org_id=? AND id=?
            """, summaryJson, Timestamp.from(Instant.now()), orgId, draftId);
    }

    // ------------------------------------------------------------------ maps

    private DraftRow mapDraft(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new DraftRow(rs.getString("id"), rs.getString("org_id"),
            rs.getString("department_id"), rs.getString("faculty_department_id"),
            Math.max(1, rs.getInt("semester_no")), rs.getString("status"),
            rs.getString("params"), rs.getString("summary"), rs.getString("review_note"),
            rs.getString("created_by"), rs.getString("submitted_by"),
            toInstant(rs.getTimestamp("submitted_at")), rs.getString("reviewed_by"),
            toInstant(rs.getTimestamp("reviewed_at")), rs.getString("published_by"),
            toInstant(rs.getTimestamp("published_at")), toInstant(rs.getTimestamp("expires_at")),
            toInstant(rs.getTimestamp("reminder_sent_at")),
            toInstant(rs.getTimestamp("created_at")), toInstant(rs.getTimestamp("confirmed_at")));
    }

    private ItemRow mapItem(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new ItemRow(rs.getString("id"), rs.getString("draft_id"),
            rs.getString("class_id"), rs.getString("subject_id"), rs.getString("teacher_id"),
            rs.getString("teacher_name"), rs.getString("room_id"), rs.getString("room_code"),
            rs.getString("subject_name"), toInstant(rs.getTimestamp("start_time")),
            toInstant(rs.getTimestamp("end_time")), rs.getInt("week_no"),
            rs.getBoolean("is_exception"), rs.getString("exception_type"),
            rs.getString("exception_reason"), rs.getBoolean("is_manual_edit"),
            rs.getString("review_note"), rs.getBoolean("revision_requested"));
    }

    private Instant toInstant(Timestamp value) {
        return value == null ? null : value.toInstant();
    }

    public record DraftRow(String id, String orgId, String departmentId, String facultyDepartmentId,
                           int semesterNo, String status, String params, String summary,
                           String reviewNote, String createdBy, String submittedBy, Instant submittedAt,
                           String reviewedBy, Instant reviewedAt, String publishedBy, Instant publishedAt,
                           Instant expiresAt, Instant reminderSentAt,
                           Instant createdAt, Instant confirmedAt) {}

    public record ItemRow(String id, String draftId, String classId, String subjectId,
                          String teacherId, String teacherName, String roomId, String roomCode,
                          String subjectName, Instant start, Instant end, int weekNo,
                          boolean exception, String exceptionType, String exceptionReason,
                          boolean manualEdit, String reviewNote, boolean revisionRequested) {
        public ItemRow(String id, String draftId, String classId, String subjectId,
                       String teacherId, String teacherName, String roomId, String roomCode,
                       String subjectName, Instant start, Instant end, int weekNo,
                       boolean exception, String exceptionType, String exceptionReason,
                       boolean manualEdit) {
            this(id, draftId, classId, subjectId, teacherId, teacherName, roomId, roomCode,
                subjectName, start, end, weekNo, exception, exceptionType, exceptionReason,
                manualEdit, null, false);
        }
    }

    public record UnscheduledRow(String id, String classId, String subjectId, Integer sessionNo,
                                 String reason) {}
}
