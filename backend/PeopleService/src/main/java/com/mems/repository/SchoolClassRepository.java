package com.mems.repository;

import com.mems.dto.ClassLifecycleInboxItem;
import com.mems.dto.ClassTeacherInfo;
import com.mems.dto.SchoolClassResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Repository
public class SchoolClassRepository {
    private final JdbcTemplate jdbc;

    public SchoolClassRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private final RowMapper<SchoolClassResponse> classMapper = (rs, n) -> map(rs, false);

    private final RowMapper<SchoolClassResponse> detailMapper = (rs, n) -> map(rs, true);

    private SchoolClassResponse map(ResultSet rs, boolean withReasons) throws SQLException {
        String teacherId = rs.getString("teacher_id");
        ClassTeacherInfo teacher = teacherId == null ? null
            : new ClassTeacherInfo(teacherId, rs.getString("teacher_code"), rs.getString("teacher_name"));
        return new SchoolClassResponse(
            rs.getString("id"),
            rs.getString("org_id"),
            rs.getString("class_code"),
            rs.getString("name"),
            rs.getString("academic_year"),
            rs.getDate("start_date") != null ? rs.getDate("start_date").toLocalDate() : null,
            rs.getDate("end_date") != null ? rs.getDate("end_date").toLocalDate() : null,
            rs.getString("status"),
            teacher,
            rs.getString("close_state"),
            rs.getLong("version"),
            rs.getInt("student_count"),
            rs.getString("created_by"),
            rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
            rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null,
            withReasons ? rs.getString("cancel_reason") : null,
            withReasons ? rs.getString("close_request_note") : null,
            withReasons ? rs.getString("close_reject_reason") : null,
            rs.getBoolean("needs_reassignment"),
            rs.getString("reassignment_reason"),
            rs.getString("subject_id"),
            rs.getString("subject_name"),
            rs.getString("cancel_state"),
            rs.getString("cancel_request_reason"),
            rs.getString("curriculum_id"),
            rs.getString("curriculum_name"),
            rs.getString("faculty_department_id"),
            rs.getString("faculty_department_name"),
            Math.max(1, rs.getInt("current_semester_no"))
        );
    }

    public Map<String, Object> list(String orgId, int page, int size, String q, String status,
                                    boolean selectable) {
        return list(orgId, page, size, q, status, selectable, null, null, null, false);
    }

    public Map<String, Object> list(String orgId, int page, int size, String q, String status,
                                    boolean selectable, Boolean needsReassignment) {
        return list(orgId, page, size, q, status, selectable, needsReassignment, null, null, false);
    }

    /**
     * @param teacherId     chỉ lớp của giáo viên này (giáo viên xem lớp của mình)
     * @param departmentIds chỉ lớp do giáo viên/người tạo thuộc các phòng này phụ trách
     * @param hasSubjects   chỉ lớp đã có môn học trong lớp (xếp lịch được)
     */
    public Map<String, Object> list(String orgId, int page, int size, String q, String status,
                                    boolean selectable, Boolean needsReassignment,
                                    String teacherId, Set<String> departmentIds,
                                    boolean hasSubjects) {
        return list(orgId, page, size, q, status, selectable, needsReassignment,
            teacherId, departmentIds, hasSubjects, null);
    }

    public Map<String, Object> list(String orgId, int page, int size, String q, String status,
                                    boolean selectable, Boolean needsReassignment,
                                    String teacherId, Set<String> departmentIds,
                                    boolean hasSubjects, String categoryId) {
        return list(orgId, page, size, q, status, selectable, needsReassignment,
            teacherId, departmentIds, hasSubjects, categoryId, null);
    }

    public Map<String, Object> list(String orgId, int page, int size, String q, String status,
                                    boolean selectable, Boolean needsReassignment,
                                    String teacherId, Set<String> departmentIds,
                                    boolean hasSubjects, String categoryId, String facultyDepartmentId) {
        if (page < 1) page = 1;
        if (size < 1) size = 20;
        if (size > 100) size = 100;

        StringBuilder where = new StringBuilder(" WHERE c.org_id = ? AND c.deleted_at IS NULL ");
        List<Object> params = new ArrayList<>();
        params.add(orgId);

        if (status != null && !status.isBlank()) {
            where.append(" AND c.status = ? ");
            params.add(normalizeStatus(status));
        }

        if (selectable) {
            where.append(" AND c.status NOT IN ('DA_KET_THUC', 'DA_HUY') AND c.close_state <> 'CLOSED' ");
        }

        if (Boolean.TRUE.equals(needsReassignment)) {
            where.append(" AND c.needs_reassignment = TRUE ");
        }

        if (teacherId != null && !teacherId.isBlank()) {
            where.append(" AND c.teacher_id = ? ");
            params.add(teacherId);
        }

        appendDepartmentFilter(where, params, departmentIds);

        if (facultyDepartmentId != null && !facultyDepartmentId.isBlank()) {
            // Lọc chính xác theo Khoa quản lý lớp (không dùng OR EXISTS qua môn học tránh lẫn lớp Khoa khác).
            where.append(" AND c.faculty_department_id = ? ");
            params.add(facultyDepartmentId.trim());
        }

        if (hasSubjects) {
            // class_subject không có org_id trên schema thật; class_id đã thuộc lớp trong org.
            where.append(" AND EXISTS (SELECT 1 FROM class_subject csx "
                + "WHERE csx.class_id = c.id) ");
        }

        if ((facultyDepartmentId == null || facultyDepartmentId.isBlank())
            && categoryId != null && !categoryId.isBlank()) {
            // Nếu lớp đã gán Khoa trực tiếp (faculty_department_id) thì lọc chính xác theo Khoa đó;
            // nếu dữ liệu cũ chưa gán (NULL) thì chỉ đối chiếu theo môn chính (is_primary) hoặc subject_id,
            // tuyệt đối không quét toàn bộ môn chung để tránh lẫn lớp Khoa khác.
            where.append(" AND ("
                + "(c.faculty_department_id IS NOT NULL AND c.faculty_department_id = ?) "
                + "OR (c.faculty_department_id IS NULL AND ("
                + "EXISTS (SELECT 1 FROM class_subject csc JOIN subject scs ON scs.id = csc.subject_id WHERE csc.class_id = c.id AND csc.is_primary = TRUE AND scs.category_id = ?) "
                + "OR EXISTS (SELECT 1 FROM subject sc3 WHERE sc3.id = c.subject_id AND sc3.category_id = ?)"
                + "))"
                + ") ");
            params.add(categoryId);
            params.add(categoryId);
            params.add(categoryId);
        }

        if (q != null && !q.isBlank()) {
            where.append(" AND (LOWER(c.name) LIKE ? OR LOWER(c.class_code) LIKE ?) ");
            String term = "%" + q.trim().toLowerCase() + "%";
            params.add(term);
            params.add(term);
        }

        String countSql = "SELECT COUNT(*) FROM school_class c " + where;
        Long total = jdbc.queryForObject(countSql, Long.class, params.toArray());
        if (total == null) total = 0L;

        int offset = (page - 1) * size;
        String querySql = """
            SELECT c.id, c.org_id, c.class_code, c.name, c.academic_year,
                   c.faculty_department_id, fd.name AS faculty_department_name,
                   c.current_semester_no,
                   c.start_date, c.end_date, c.status,
                   c.teacher_id, c.close_state, c.version,
                   c.needs_reassignment, c.reassignment_reason,
                   c.subject_id, sub.name AS subject_name,
                   c.cancel_state, c.cancel_request_reason,
                   c.curriculum_id, cur.name AS curriculum_name,
                   t.staff_code AS teacher_code, t.full_name AS teacher_name,
                   COUNT(cs.student_id) AS student_count,
                   c.created_by, c.created_at, c.updated_at
            FROM school_class c
            LEFT JOIN department fd ON fd.id = c.faculty_department_id AND fd.org_id = c.org_id
            LEFT JOIN class_student cs ON cs.class_id = c.id AND cs.org_id = c.org_id
            LEFT JOIN staff_profile t ON t.user_id = c.teacher_id AND t.org_id = c.org_id
            LEFT JOIN subject sub ON sub.id = c.subject_id AND sub.org_id = c.org_id
            LEFT JOIN curriculum cur ON cur.id = c.curriculum_id AND cur.org_id = c.org_id
            """ + where + """
            GROUP BY c.id, c.org_id, c.class_code, c.name, c.academic_year,
                     c.faculty_department_id, fd.name, c.current_semester_no,
                     c.start_date, c.end_date, c.status,
                     c.teacher_id, c.close_state, c.version,
                     c.needs_reassignment, c.reassignment_reason,
                     c.subject_id, sub.name, c.cancel_state, c.cancel_request_reason,
                     c.curriculum_id, cur.name,
                     t.staff_code, t.full_name,
                     c.created_by, c.created_at, c.updated_at
            ORDER BY c.class_code ASC LIMIT ? OFFSET ?
            """;

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(size);
        queryParams.add(offset);

        List<SchoolClassResponse> items = jdbc.query(querySql, classMapper, queryParams.toArray());

        return Map.of(
            "items", items,
            "total", total,
            "page", page,
            "size", size
        );
    }

    public SchoolClassResponse require(String id, String orgId, boolean lock) {
        if (lock) {
            List<String> ids = jdbc.queryForList(
                "SELECT id FROM school_class WHERE id = ? AND org_id = ? AND deleted_at IS NULL FOR UPDATE",
                String.class, id, orgId);
            if (ids.isEmpty()) {
                throw new AppException(ErrorCode.CLASS_NOT_FOUND);
            }
        }

        String sql = """
            SELECT c.id, c.org_id, c.class_code, c.name, c.academic_year,
                   c.faculty_department_id, fd.name AS faculty_department_name,
                   c.current_semester_no,
                   c.start_date, c.end_date, c.status,
                   c.teacher_id, c.close_state, c.version,
                   c.needs_reassignment, c.reassignment_reason,
                   c.subject_id, sub.name AS subject_name,
                   c.cancel_state, c.cancel_request_reason,
                   c.curriculum_id, cur.name AS curriculum_name,
                   t.staff_code AS teacher_code, t.full_name AS teacher_name,
                   COUNT(cs.student_id) AS student_count,
                   c.created_by, c.created_at, c.updated_at,
                   (SELECT l.reason FROM class_status_log l
                    WHERE l.class_id = c.id AND l.org_id = c.org_id AND l.to_status = 'DA_HUY'
                    ORDER BY l.changed_at DESC, l.id DESC LIMIT 1) AS cancel_reason,
                   (SELECT e.reason FROM class_close_event e
                    WHERE e.class_id = c.id AND e.org_id = c.org_id AND e.action = 'REQUESTED'
                    ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS close_request_note,
                   (SELECT e.reason FROM class_close_event e
                    WHERE e.class_id = c.id AND e.org_id = c.org_id AND e.action = 'REJECTED'
                    ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS close_reject_reason
            FROM school_class c
            LEFT JOIN department fd ON fd.id = c.faculty_department_id AND fd.org_id = c.org_id
            LEFT JOIN class_student cs ON cs.class_id = c.id AND cs.org_id = c.org_id
            LEFT JOIN staff_profile t ON t.user_id = c.teacher_id AND t.org_id = c.org_id
            LEFT JOIN subject sub ON sub.id = c.subject_id AND sub.org_id = c.org_id
            LEFT JOIN curriculum cur ON cur.id = c.curriculum_id AND cur.org_id = c.org_id
            WHERE c.id = ? AND c.org_id = ? AND c.deleted_at IS NULL
            GROUP BY c.id, c.org_id, c.class_code, c.name, c.academic_year,
                     c.faculty_department_id, fd.name, c.current_semester_no,
                     c.start_date, c.end_date, c.status,
                     c.teacher_id, c.close_state, c.version,
                     c.needs_reassignment, c.reassignment_reason,
                     c.subject_id, sub.name, c.cancel_state, c.cancel_request_reason,
                     c.curriculum_id, cur.name,
                     t.staff_code, t.full_name,
                     c.created_by, c.created_at, c.updated_at
            """;

        List<SchoolClassResponse> rows = jdbc.query(sql, detailMapper, id, orgId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
        return rows.get(0);
    }

    /**
     * Các yêu cầu đóng/hủy lớp đang chờ duyệt trong tổ chức. Thẩm quyền duyệt
     * (trưởng phòng phụ trách đào tạo / GM được uỷ quyền) áp dụng sau, ở service.
     */
    public List<ClassLifecycleInboxItem> pendingLifecycle(String orgId) {
        return jdbc.query("""
            SELECT c.id AS class_id, c.class_code, c.name AS class_name, c.status AS class_status,
                   'CLOSE' AS kind, c.close_requested_by AS requester_id, rq.full_name AS requester_name,
                   (SELECT e.reason FROM class_close_event e
                     WHERE e.class_id=c.id AND e.org_id=c.org_id AND e.action='REQUESTED'
                     ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS reason,
                   (SELECT e.created_at FROM class_close_event e
                     WHERE e.class_id=c.id AND e.org_id=c.org_id AND e.action='REQUESTED'
                     ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS requested_at,
                   (SELECT COUNT(*) FROM class_student cs
                     WHERE cs.class_id=c.id AND cs.org_id=c.org_id) AS student_count
            FROM school_class c
            LEFT JOIN staff_profile rq ON rq.user_id=c.close_requested_by AND rq.org_id=c.org_id
            WHERE c.org_id=? AND c.deleted_at IS NULL AND c.close_state='PENDING'
            UNION ALL
            SELECT c.id, c.class_code, c.name, c.status,
                   'CANCEL', c.cancel_requested_by, rq.full_name,
                   (SELECT e.reason FROM class_close_event e
                     WHERE e.class_id=c.id AND e.org_id=c.org_id AND e.action='CANCEL_REQUESTED'
                     ORDER BY e.created_at DESC, e.id DESC LIMIT 1),
                   (SELECT e.created_at FROM class_close_event e
                     WHERE e.class_id=c.id AND e.org_id=c.org_id AND e.action='CANCEL_REQUESTED'
                     ORDER BY e.created_at DESC, e.id DESC LIMIT 1),
                   (SELECT COUNT(*) FROM class_student cs
                     WHERE cs.class_id=c.id AND cs.org_id=c.org_id)
            FROM school_class c
            LEFT JOIN staff_profile rq ON rq.user_id=c.cancel_requested_by AND rq.org_id=c.org_id
            WHERE c.org_id=? AND c.deleted_at IS NULL AND c.cancel_state='PENDING'
            ORDER BY requested_at DESC, class_code
            """, (rs, rowNum) -> new ClassLifecycleInboxItem(
                rs.getString("class_id"),
                rs.getString("class_code"),
                rs.getString("class_name"),
                rs.getString("class_status"),
                rs.getString("kind"),
                rs.getString("requester_id"),
                rs.getString("requester_name"),
                rs.getString("reason"),
                rs.getTimestamp("requested_at") != null
                    ? rs.getTimestamp("requested_at").toInstant() : null,
                rs.getInt("student_count")
            ), orgId, orgId);
    }

    public void checkClassCodeAvailable(String orgId, String classCode) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM school_class WHERE org_id = ? AND class_code = ?",
            Integer.class, orgId, classCode
        );
        if (count != null && count > 0) {
            throw new AppException(ErrorCode.CONFLICT, "Class code already exists in organization");
        }
    }

    public SchoolClassResponse create(String id, String orgId, String classCode, String name,
                                      String academicYear, String subjectId,
                                      LocalDate startDate, LocalDate endDate,
                                      String status, String createdBy) {
        return create(id, orgId, classCode, name, academicYear, subjectId, null, startDate, endDate, status, createdBy);
    }

    public SchoolClassResponse create(String id, String orgId, String classCode, String name,
                                      String academicYear, String subjectId, String facultyDepartmentId,
                                      LocalDate startDate, LocalDate endDate,
                                      String status, String createdBy) {
        Instant now = Instant.now();
        jdbc.update(
            """
            INSERT INTO school_class(id, org_id, faculty_department_id, class_code, name, academic_year,
                                     current_semester_no, subject_id, start_date, end_date, status, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
            """,
            id, orgId, facultyDepartmentId, classCode, name, academicYear, subjectId,
            startDate != null ? Date.valueOf(startDate) : null,
            endDate != null ? Date.valueOf(endDate) : null,
            normalizeStatus(status), createdBy, Timestamp.from(now)
        );
        return require(id, orgId, false);
    }

    public int update(String id, String orgId, String name, String academicYear, String subjectId,
                      LocalDate startDate, LocalDate endDate, long expectedVersion) {
        return update(id, orgId, name, academicYear, subjectId, null, startDate, endDate, expectedVersion);
    }

    public int update(String id, String orgId, String name, String academicYear, String subjectId,
                      String facultyDepartmentId,
                      LocalDate startDate, LocalDate endDate, long expectedVersion) {
        return jdbc.update(
            """
            UPDATE school_class
            SET name = ?, academic_year = ?, subject_id = ?,
                faculty_department_id = COALESCE(?, faculty_department_id),
                start_date = ?, end_date = ?,
                version = version + 1, updated_at = ?
            WHERE id = ? AND org_id = ? AND deleted_at IS NULL AND version = ?
            """,
            name, academicYear, subjectId, facultyDepartmentId,
            startDate != null ? Date.valueOf(startDate) : null,
            endDate != null ? Date.valueOf(endDate) : null,
            Timestamp.from(Instant.now()), id, orgId, expectedVersion
        );
    }

    public List<Map<String, Object>> listUnmappedFacultyClasses(String orgId) {
        return jdbc.queryForList("""
            SELECT c.id, c.class_code AS classCode, c.name, c.academic_year AS academicYear,
                   c.curriculum_id AS curriculumId, cur.name AS curriculumName,
                   cur.faculty_department_id AS curriculumFacultyDepartmentId
            FROM school_class c
            LEFT JOIN curriculum cur ON cur.id = c.curriculum_id AND cur.org_id = c.org_id
            WHERE c.org_id = ? AND c.deleted_at IS NULL AND c.faculty_department_id IS NULL
            ORDER BY c.class_code ASC
            """, orgId);
    }

    /** Đặt chương trình đào tạo áp dụng cho lớp và tăng version (optimistic lock). */
    public int setCurriculum(String id, String orgId, String curriculumId, long expectedVersion) {
        return jdbc.update("""
            UPDATE school_class
            SET curriculum_id = ?, version = version + 1, updated_at = ?
            WHERE id = ? AND org_id = ? AND deleted_at IS NULL AND version = ?
            """, curriculumId, Timestamp.from(Instant.now()), id, orgId, expectedVersion);
    }

    /** Gán giáo viên và xoá nhãn "cần phân công lại" (quy tắc 17). */
    public int assignTeacher(String id, String orgId, String teacherId, long expectedVersion) {
        return jdbc.update("""
            UPDATE school_class
            SET teacher_id = ?, needs_reassignment = FALSE, reassignment_reason = NULL,
                version = version + 1, updated_at = ?
            WHERE id = ? AND org_id = ? AND deleted_at IS NULL AND version = ?
            """, teacherId, Timestamp.from(Instant.now()), id, orgId, expectedVersion);
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) return "CHUA_BAT_DAU";
        String value = status.trim().toUpperCase(Locale.ROOT);
        return switch (value) {
            case "ACTIVE", "CHUA_BAT_DAU" -> "CHUA_BAT_DAU";
            case "INACTIVE", "DA_HUY" -> "DA_HUY";
            case "ARCHIVED", "DA_KET_THUC" -> "DA_KET_THUC";
            case "DANG_DIEN_RA" -> "DANG_DIEN_RA";
            default -> throw new AppException(ErrorCode.VALIDATION_ERROR, "status: invalid value");
        };
    }

    /**
     * Gắn nhãn "cần phân công lại" cho các lớp giáo viên còn phụ trách.
     * Không đổi teacher_id — quy tắc 17 yêu cầu giữ nguyên lớp.
     */
    public int markNeedsReassignment(String orgId, String teacherId, String reason) {
        return jdbc.update("""
            UPDATE school_class
            SET needs_reassignment = TRUE, reassignment_reason = ?, updated_at = ?
            WHERE teacher_id = ? AND org_id = ? AND deleted_at IS NULL
              AND status IN ('CHUA_BAT_DAU', 'DANG_DIEN_RA')
            """, reason, Timestamp.from(Instant.now()), teacherId, orgId);
    }

    /** Người tạo các lớp đang mở của một giáo viên — người quản lý cần được thông báo. */
    public List<String> classCreatorsForTeacher(String orgId, String teacherId) {
        return jdbc.queryForList("""
            SELECT DISTINCT created_by FROM school_class
            WHERE teacher_id = ? AND org_id = ? AND deleted_at IS NULL
              AND status IN ('CHUA_BAT_DAU', 'DANG_DIEN_RA')
            """, String.class, teacherId, orgId);
    }

    public void delete(String id, String orgId) {        Integer students = jdbc.queryForObject(
            "SELECT COUNT(*) FROM class_student WHERE class_id = ? AND org_id = ?",
            Integer.class, id, orgId
        );
        if (students != null && students > 0) {
            throw new AppException(ErrorCode.CLASS_NOT_EMPTY);
        }
        jdbc.update(
            "UPDATE school_class SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND org_id = ? AND deleted_at IS NULL",
            id, orgId
        );
    }

    public void enrollStudent(String classId, String studentId, String orgId) {
        List<String> currentClasses = jdbc.queryForList(
            "SELECT class_id FROM class_student WHERE student_id = ? AND org_id = ?",
            String.class, studentId, orgId
        );
        if (!currentClasses.isEmpty()) {
            if (currentClasses.contains(classId)) {
                return; // already enrolled in this class
            }
            throw new AppException(ErrorCode.STUDENT_ALREADY_IN_CLASS);
        }

        jdbc.update(
            "INSERT INTO class_student(class_id, student_id, org_id, enrolled_at) VALUES (?, ?, ?, ?)",
            classId, studentId, orgId, Timestamp.from(Instant.now())
        );
    }

    public void removeStudent(String classId, String studentId, String orgId) {
        jdbc.update(
            "DELETE FROM class_student WHERE class_id = ? AND student_id = ? AND org_id = ?",
            classId, studentId, orgId
        );
    }

    /** Lớp thuộc phạm vi các phòng ban (giáo viên hoặc người tạo lớp là thành viên phòng). */
    public boolean inDepartments(String orgId, String classId, Set<String> departmentIds) {
        if (departmentIds == null || departmentIds.isEmpty()) return false;
        String placeholders = String.join(",", Collections.nCopies(departmentIds.size(), "?"));
        List<Object> params = new ArrayList<>(List.of(orgId, classId));
        params.addAll(departmentIds);
        params.addAll(departmentIds);
        Integer count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM school_class c
            WHERE c.org_id = ? AND c.id = ? AND c.deleted_at IS NULL
              AND (EXISTS (SELECT 1 FROM department_member dm
                           WHERE dm.org_id = c.org_id AND dm.user_id = c.teacher_id
                             AND dm.department_id IN (""" + placeholders + """
                          ))
                OR EXISTS (SELECT 1 FROM department_member dm
                           WHERE dm.org_id = c.org_id AND dm.user_id = c.created_by
                             AND dm.department_id IN (""" + placeholders + """
                          )))
            """, Integer.class, params.toArray());
        return count != null && count > 0;
    }

    private void appendDepartmentFilter(StringBuilder where, List<Object> params,
                                        Set<String> departmentIds) {
        if (departmentIds == null || departmentIds.isEmpty()) return;
        String placeholders = String.join(",", Collections.nCopies(departmentIds.size(), "?"));
        where.append("""
             AND (EXISTS (SELECT 1 FROM department_member dm
                          WHERE dm.org_id = c.org_id AND dm.user_id = c.teacher_id
                            AND dm.department_id IN (""" + placeholders + """
                         ))
               OR EXISTS (SELECT 1 FROM department_member dm
                          WHERE dm.org_id = c.org_id AND dm.user_id = c.created_by
                            AND dm.department_id IN (""" + placeholders + """
                         )))
            """);
        params.addAll(departmentIds);
        params.addAll(departmentIds);
    }
}

