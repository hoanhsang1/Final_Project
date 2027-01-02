package com.mems.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Repository
public class SemesterProgressRepository {
    private final JdbcTemplate jdbc;

    public SemesterProgressRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> findOrCreateProgress(String orgId, String classId, int semesterNo) {
        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT * FROM class_semester_progress WHERE class_id=? AND semester_no=? AND org_id=?",
            classId, semesterNo, orgId);
        if (!rows.isEmpty()) return rows.get(0);

        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO class_semester_progress(id, org_id, class_id, semester_no, status, created_at)
            VALUES (?, ?, ?, ?, 'IN_PROGRESS', ?)
            """, id, orgId, classId, semesterNo, now);
        return jdbc.queryForMap(
            "SELECT * FROM class_semester_progress WHERE id=?", id);
    }

    public void updateProgressStatus(String orgId, String classId, int semesterNo, String status,
                                     String completionNote, String confirmedBy, Instant confirmedAt,
                                     String requestedBy, Instant requestedAt, Instant publishedAt) {
        findOrCreateProgress(orgId, classId, semesterNo);
        jdbc.update("""
            UPDATE class_semester_progress
            SET status = ?,
                completion_note = COALESCE(?, completion_note),
                confirmed_by = COALESCE(?, confirmed_by),
                confirmed_at = COALESCE(?, confirmed_at),
                scheduling_requested_by = COALESCE(?, scheduling_requested_by),
                scheduling_requested_at = COALESCE(?, scheduling_requested_at),
                published_at = COALESCE(?, published_at),
                updated_at = ?
            WHERE org_id = ? AND class_id = ? AND semester_no = ?
            """,
            status,
            completionNote,
            confirmedBy,
            confirmedAt != null ? Timestamp.from(confirmedAt) : null,
            requestedBy,
            requestedAt != null ? Timestamp.from(requestedAt) : null,
            publishedAt != null ? Timestamp.from(publishedAt) : null,
            Timestamp.from(Instant.now()),
            orgId, classId, semesterNo);
    }

    public void logTransition(String orgId, String classId, int semesterNo,
                              String fromStatus, String toStatus,
                              String actorId, String actorName, String reason, String note) {
        jdbc.update("""
            INSERT INTO semester_transition_log
                (id, org_id, class_id, semester_no, from_status, to_status, actor_id, actor_name, reason, note, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            UUID.randomUUID().toString(), orgId, classId, semesterNo,
            fromStatus, toStatus, actorId, actorName, reason, note, Timestamp.from(Instant.now()));
    }

    public List<Map<String, Object>> listLogs(String orgId, String classId) {
        return jdbc.queryForList("""
            SELECT id, class_id AS classId, semester_no AS semesterNo,
                   from_status AS fromStatus, to_status AS toStatus,
                   actor_id AS actorId, actor_name AS actorName,
                   reason, note, created_at AS createdAt
            FROM semester_transition_log
            WHERE org_id = ? AND class_id = ?
            ORDER BY created_at DESC
            """, orgId, classId);
    }

    public List<Map<String, Object>> listSchedulingRequests(String orgId, String facultyDepartmentId) {
        if (facultyDepartmentId != null && !facultyDepartmentId.isBlank()) {
            return jdbc.queryForList("""
                SELECT p.id, p.class_id AS classId, c.class_code AS classCode, c.name AS className,
                       c.faculty_department_id AS facultyDepartmentId, d.name AS facultyDepartmentName,
                       c.current_semester_no AS currentSemesterNo,
                       p.semester_no AS completedSemesterNo,
                       (p.semester_no + 1) AS nextSemesterNo,
                       p.status, p.completion_note AS completionNote,
                       p.confirmed_by AS confirmedBy, p.confirmed_at AS confirmedAt,
                       p.scheduling_requested_at AS schedulingRequestedAt
                FROM class_semester_progress p
                JOIN school_class c ON c.id = p.class_id AND c.org_id = p.org_id
                LEFT JOIN department d ON d.id = c.faculty_department_id AND d.org_id = c.org_id
                WHERE p.org_id = ? AND c.deleted_at IS NULL
                  AND c.faculty_department_id = ?
                  AND p.status IN ('READY_FOR_NEXT_SEMESTER', 'SCHEDULING_REQUESTED', 'SCHEDULING_IN_PROGRESS',
                                   'SCHEDULE_DRAFT_PENDING_FACULTY', 'SCHEDULE_REVISION_REQUIRED', 'SCHEDULE_APPROVED')
                ORDER BY p.scheduling_requested_at DESC, c.class_code ASC
                """, orgId, facultyDepartmentId.trim());
        }
        return jdbc.queryForList("""
            SELECT p.id, p.class_id AS classId, c.class_code AS classCode, c.name AS className,
                   c.faculty_department_id AS facultyDepartmentId, d.name AS facultyDepartmentName,
                   c.current_semester_no AS currentSemesterNo,
                   p.semester_no AS completedSemesterNo,
                   (p.semester_no + 1) AS nextSemesterNo,
                   p.status, p.completion_note AS completionNote,
                   p.confirmed_by AS confirmedBy, p.confirmed_at AS confirmedAt,
                   p.scheduling_requested_at AS schedulingRequestedAt
            FROM class_semester_progress p
            JOIN school_class c ON c.id = p.class_id AND c.org_id = p.org_id
            LEFT JOIN department d ON d.id = c.faculty_department_id AND d.org_id = c.org_id
            WHERE p.org_id = ? AND c.deleted_at IS NULL
              AND p.status IN ('READY_FOR_NEXT_SEMESTER', 'SCHEDULING_REQUESTED', 'SCHEDULING_IN_PROGRESS',
                               'SCHEDULE_DRAFT_PENDING_FACULTY', 'SCHEDULE_REVISION_REQUIRED', 'SCHEDULE_APPROVED')
            ORDER BY p.scheduling_requested_at DESC, c.class_code ASC
            """, orgId);
    }

    public void updateClassSubjectProgress(String classId, String subjectId,
                                           Integer executedSessions, String evaluationStatus, String status) {
        jdbc.update("""
            UPDATE class_subject
            SET executed_sessions = COALESCE(?, executed_sessions),
                evaluation_status = COALESCE(?, evaluation_status),
                status = COALESCE(?, status),
                updated_at = ?
            WHERE class_id = ? AND subject_id = ?
            """, executedSessions, evaluationStatus, status, Timestamp.from(Instant.now()), classId, subjectId);
    }

    public void advanceClassSemester(String orgId, String classId, int nextSemesterNo) {
        jdbc.update("""
            UPDATE school_class
            SET current_semester_no = ?, version = version + 1, updated_at = ?
            WHERE id = ? AND org_id = ? AND deleted_at IS NULL
            """, nextSemesterNo, Timestamp.from(Instant.now()), classId, orgId);
        findOrCreateProgress(orgId, classId, nextSemesterNo);
    }

    public List<Map<String, Object>> listCurriculumSemesters(String orgId, String curriculumId) {
        return jdbc.queryForList("""
            SELECT id, curriculum_id AS curriculumId, semester_no AS semesterNo, name, description, created_at AS createdAt
            FROM curriculum_semester
            WHERE org_id = ? AND curriculum_id = ?
            ORDER BY semester_no ASC
            """, orgId, curriculumId);
    }

    public void upsertCurriculumSemester(String orgId, String curriculumId, int semesterNo, String name, String description) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM curriculum_semester WHERE curriculum_id = ? AND semester_no = ?",
            Integer.class, curriculumId, semesterNo);
        Timestamp now = Timestamp.from(Instant.now());
        if (count != null && count > 0) {
            jdbc.update("""
                UPDATE curriculum_semester SET name = ?, description = ?, updated_at = ?
                WHERE org_id = ? AND curriculum_id = ? AND semester_no = ?
                """, name, description, now, orgId, curriculumId, semesterNo);
        } else {
            jdbc.update("""
                INSERT INTO curriculum_semester(id, org_id, curriculum_id, semester_no, name, description, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID().toString(), orgId, curriculumId, semesterNo, name, description, now);
        }
    }

    public String actorDisplayName(String orgId, String userId) {
        List<String> names = jdbc.queryForList(
            "SELECT full_name FROM staff_profile WHERE org_id = ? AND user_id = ?",
            String.class, orgId, userId);
        return names.isEmpty() ? userId : names.get(0);
    }
}
