package com.mems.repository;

import com.mems.dto.CurriculumResponse;
import com.mems.dto.CurriculumSubjectResponse;
import com.mems.dto.PageResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.TextNormalizer;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Repository
public class CurriculumRepository {

    private final JdbcTemplate jdbc;

    public CurriculumRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String SELECT_CURRICULUM = """
        SELECT c.*,
               COALESCE(sc.name, d.name) AS faculty_department_name,
               (SELECT COUNT(*) FROM curriculum_subject cs WHERE cs.curriculum_id=c.id) AS subject_count,
               GREATEST(1, COALESCE(
                   (SELECT MAX(cs.semester_no) FROM curriculum_subject cs WHERE cs.curriculum_id=c.id),
                   (SELECT MAX(csem.semester_no) FROM curriculum_semester csem WHERE csem.curriculum_id=c.id),
                   1
               )) AS semester_count
        FROM curriculum c
        LEFT JOIN subject_category sc ON sc.id=c.faculty_department_id AND sc.org_id=c.org_id
        LEFT JOIN department d ON d.id=c.faculty_department_id AND d.org_id=c.org_id
        """;

    public PageResponse<CurriculumResponse> list(String orgId, String q, Boolean isActive, int page, int size) {
        return list(orgId, q, isActive, null, page, size);
    }

    public PageResponse<CurriculumResponse> list(String orgId, String q, Boolean isActive,
                                                 String facultyDepartmentId, int page, int size) {
        String term = TextNormalizer.likeContains(q);
        String facultyFilter = trimToNull(facultyDepartmentId);
        StringBuilder where = new StringBuilder("WHERE c.org_id=? ");
        List<Object> params = new ArrayList<>();
        params.add(orgId);
        if (isActive != null) {
            where.append("AND c.is_active=? ");
            params.add(isActive);
        }
        if (facultyFilter != null) {
            where.append("AND c.faculty_department_id=? ");
            params.add(facultyFilter);
        }
        if (term != null) {
            where.append("AND (c.name LIKE ? ESCAPE '!' OR c.code LIKE ? ESCAPE '!' OR c.major_code LIKE ? ESCAPE '!') ");
            params.add(term);
            params.add(term);
            params.add(term);
        }

        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM curriculum c " + where,
            Integer.class, params.toArray());
        if (total == null) total = 0;

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(size);
        pageParams.add((page - 1) * size);

        String sql = SELECT_CURRICULUM + where + "ORDER BY c.is_active DESC, c.name LIMIT ? OFFSET ?";
        List<CurriculumResponse> items = jdbc.query(sql, (rs, n) -> mapFull(rs), pageParams.toArray());
        int pages = (int) Math.ceil((double) total / size);
        return new PageResponse<>(items, total, page, size, pages);
    }

    public CurriculumResponse require(String id, String orgId) {
        List<CurriculumResponse> rows = jdbc.query(
            SELECT_CURRICULUM + "WHERE c.id=? AND c.org_id=?",
            (rs, n) -> mapFull(rs), id, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.CURRICULUM_NOT_FOUND);
        return rows.get(0);
    }

    public CurriculumResponse create(String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, String createdBy) {
        return create(orgId, code, name, description, gradeLevel, majorCode, null,
            null, null, null, null, createdBy);
    }

    public CurriculumResponse create(String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, String facultyDepartmentId,
                                     String createdBy) {
        return create(orgId, code, name, description, gradeLevel, majorCode, facultyDepartmentId,
            null, null, null, null, createdBy);
    }

    public CurriculumResponse create(String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, String facultyDepartmentId,
                                     String admissionTarget, String durationText,
                                     Double totalCredits, Double totalHours,
                                     String createdBy) {
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        try {
            jdbc.update("""
                INSERT INTO curriculum(id, org_id, faculty_department_id, code, name, description,
                                      grade_level, major_code, admission_target, duration_text,
                                      total_credits, total_hours, is_active, version, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, 0, ?, ?)
                """, id, orgId, trimToNull(facultyDepartmentId), trimToNull(code), name.trim(),
                trimToNull(description), trimToNull(gradeLevel), trimToNull(majorCode),
                trimToNull(admissionTarget), trimToNull(durationText), totalCredits, totalHours,
                createdBy, now);
            ensureSemesterExists(orgId, id, 1);
        } catch (DuplicateKeyException e) {
            throw new AppException(ErrorCode.CURRICULUM_CODE_EXISTS);
        }
        return require(id, orgId);
    }

    public CurriculumResponse update(String id, String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, int expectedVersion, String updatedBy) {
        return update(id, orgId, code, name, description, gradeLevel, majorCode, null,
            null, null, null, null, expectedVersion, updatedBy);
    }

    public CurriculumResponse update(String id, String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, String facultyDepartmentId,
                                     int expectedVersion, String updatedBy) {
        return update(id, orgId, code, name, description, gradeLevel, majorCode, facultyDepartmentId,
            null, null, null, null, expectedVersion, updatedBy);
    }

    public CurriculumResponse update(String id, String orgId, String code, String name, String description,
                                     String gradeLevel, String majorCode, String facultyDepartmentId,
                                     String admissionTarget, String durationText,
                                     Double totalCredits, Double totalHours,
                                     int expectedVersion, String updatedBy) {
        CurriculumResponse current = require(id, orgId);
        if (current.version() != expectedVersion)
            throw new AppException(ErrorCode.VERSION_MISMATCH);
        try {
            jdbc.update("""
                UPDATE curriculum SET faculty_department_id=?, code=?, name=?, description=?,
                                     grade_level=?, major_code=?,
                                     admission_target=COALESCE(?, admission_target),
                                     duration_text=COALESCE(?, duration_text),
                                     total_credits=COALESCE(?, total_credits),
                                     total_hours=COALESCE(?, total_hours),
                                     version=version+1, updated_by=?, updated_at=?
                WHERE id=? AND org_id=?
                """, trimToNull(facultyDepartmentId), trimToNull(code), name.trim(), trimToNull(description),
                trimToNull(gradeLevel), trimToNull(majorCode),
                trimToNull(admissionTarget), trimToNull(durationText), totalCredits, totalHours,
                updatedBy, Timestamp.from(Instant.now()), id, orgId);
        } catch (DuplicateKeyException e) {
            throw new AppException(ErrorCode.CURRICULUM_CODE_EXISTS);
        }
        return require(id, orgId);
    }

    public CurriculumResponse setActive(String id, String orgId, boolean active, String updatedBy) {
        require(id, orgId);
        jdbc.update("UPDATE curriculum SET is_active=?, updated_by=?, updated_at=? WHERE id=? AND org_id=?",
            active, updatedBy, Timestamp.from(Instant.now()), id, orgId);
        return require(id, orgId);
    }

    public void ensureSemesterExists(String orgId, String curriculumId, int semesterNo) {
        int sem = Math.max(1, semesterNo);
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM curriculum_semester WHERE curriculum_id=? AND semester_no=?",
            Integer.class, curriculumId, sem);
        if (count == null || count == 0) {
            jdbc.update("""
                INSERT INTO curriculum_semester(id, org_id, curriculum_id, semester_no, name, description, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID().toString(), orgId, curriculumId, sem,
                "Học kỳ " + romanSemester(sem), "Học kỳ " + sem, Timestamp.from(Instant.now()));
        }
    }

    public void recalculateCurriculumTotals(String curriculumId) {
        jdbc.update("""
            UPDATE curriculum c
            SET c.total_credits = (
                    SELECT SUM(COALESCE(cs.credits, 0))
                    FROM curriculum_subject cs WHERE cs.curriculum_id = c.id
                ),
                c.total_hours = (
                    SELECT SUM(COALESCE(cs.total_hours,
                        COALESCE(cs.theory_hours, 0) + COALESCE(cs.practice_hours, 0)
                        + COALESCE(cs.enterprise_hours, 0) + COALESCE(cs.exam_hours, 0)))
                    FROM curriculum_subject cs WHERE cs.curriculum_id = c.id
                )
            WHERE c.id = ?
            """, curriculumId);
    }

    // ---- Curriculum Subjects ----

    public List<CurriculumSubjectResponse> listSubjects(String curriculumId) {
        return jdbc.query("""
            SELECT cs.*, s.code AS subject_code, s.name AS subject_name, s.room_requirement AS room_requirement
            FROM curriculum_subject cs JOIN subject s ON s.id=cs.subject_id
            WHERE cs.curriculum_id=? ORDER BY cs.semester_no, cs.stage_no, cs.sequence_no
            """, (rs, n) -> mapSubject(rs), curriculumId);
    }

    public CurriculumSubjectResponse addSubject(String curriculumId, String subjectId,
                                                int sequenceNo, int requiredSessions, int sessionMinutes,
                                                Integer sessionsPerWeek,
                                                Double theoryHours, Double practiceHours,
                                                boolean isRequired, String notes,
                                                List<String> prerequisiteSubjectIds) {
        return addSubject(curriculumId, subjectId, sequenceNo, 1, Math.max(1, sequenceNo),
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse addSubject(String curriculumId, String subjectId,
                                                int sequenceNo, int stageNo, int requiredSessions, int sessionMinutes,
                                                Integer sessionsPerWeek,
                                                Double theoryHours, Double practiceHours,
                                                boolean isRequired, String notes,
                                                List<String> prerequisiteSubjectIds) {
        return addSubject(curriculumId, subjectId, sequenceNo, 1, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse addSubject(String curriculumId, String subjectId,
                                                int sequenceNo, int semesterNo, int stageNo,
                                                int requiredSessions, int sessionMinutes,
                                                Integer sessionsPerWeek,
                                                Double theoryHours, Double practiceHours,
                                                boolean isRequired, String notes,
                                                List<String> prerequisiteSubjectIds) {
        return addSubject(curriculumId, subjectId, sequenceNo, semesterNo, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse addSubject(String curriculumId, String subjectId,
                                                int sequenceNo, int semesterNo, int stageNo,
                                                Double credits, String knowledgeBlock,
                                                int requiredSessions, int sessionMinutes,
                                                Integer sessionsPerWeek,
                                                Double totalHours, Double theoryHours, Double practiceHours,
                                                Double enterpriseHours, Double examHours,
                                                boolean isRequired, String notes,
                                                List<String> prerequisiteSubjectIds) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM curriculum_subject WHERE curriculum_id=? AND subject_id=?",
            Integer.class, curriculumId, subjectId);
        if (count != null && count > 0) throw new AppException(ErrorCode.CURRICULUM_SUBJECT_EXISTS);

        int resolvedSem = Math.max(1, semesterNo);
        String block = (knowledgeBlock == null || knowledgeBlock.isBlank()) ? "SPECIALIZED" : knowledgeBlock.trim();

        jdbc.update("""
            INSERT INTO curriculum_subject(curriculum_id, subject_id, sequence_no, semester_no, stage_no,
                                          credits, knowledge_block, required_sessions, session_minutes,
                                          sessions_per_week, total_hours, theory_hours, practice_hours,
                                          enterprise_hours, exam_hours, is_required, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, curriculumId, subjectId, sequenceNo, resolvedSem, Math.max(1, stageNo),
            credits, block, Math.max(0, requiredSessions), sessionMinutes,
            sessionsPerWeek, totalHours, theoryHours, practiceHours,
            enterpriseHours, examHours, isRequired, trimToNull(notes));

        List<String> orgRows = jdbc.queryForList(
            "SELECT org_id FROM curriculum WHERE id=?", String.class, curriculumId);
        if (!orgRows.isEmpty()) {
            ensureSemesterExists(orgRows.get(0), curriculumId, resolvedSem);
        }

        if (prerequisiteSubjectIds != null) {
            jdbc.update("DELETE FROM curriculum_subject_prerequisite WHERE curriculum_id=? AND subject_id=?",
                curriculumId, subjectId);
            for (String prereqId : prerequisiteSubjectIds) {
                jdbc.update("INSERT INTO curriculum_subject_prerequisite(curriculum_id, subject_id, prerequisite_subject_id) VALUES(?,?,?)",
                    curriculumId, subjectId, prereqId);
            }
        }

        recalculateCurriculumTotals(curriculumId);
        jdbc.update("UPDATE curriculum SET version=version+1, updated_at=? WHERE id=?",
            Timestamp.from(Instant.now()), curriculumId);

        return getSubject(curriculumId, subjectId);
    }

    public CurriculumSubjectResponse updateSubject(String curriculumId, String subjectId,
                                                   int sequenceNo, int requiredSessions, int sessionMinutes,
                                                   Integer sessionsPerWeek,
                                                   Double theoryHours, Double practiceHours,
                                                   boolean isRequired, String notes,
                                                   List<String> prerequisiteSubjectIds) {
        return updateSubject(curriculumId, subjectId, sequenceNo, 1, Math.max(1, sequenceNo),
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse updateSubject(String curriculumId, String subjectId,
                                                   int sequenceNo, int stageNo, int requiredSessions, int sessionMinutes,
                                                   Integer sessionsPerWeek,
                                                   Double theoryHours, Double practiceHours,
                                                   boolean isRequired, String notes,
                                                   List<String> prerequisiteSubjectIds) {
        return updateSubject(curriculumId, subjectId, sequenceNo, 1, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse updateSubject(String curriculumId, String subjectId,
                                                   int sequenceNo, int semesterNo, int stageNo,
                                                   int requiredSessions, int sessionMinutes,
                                                   Integer sessionsPerWeek,
                                                   Double theoryHours, Double practiceHours,
                                                   boolean isRequired, String notes,
                                                   List<String> prerequisiteSubjectIds) {
        return updateSubject(curriculumId, subjectId, sequenceNo, semesterNo, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse updateSubject(String curriculumId, String subjectId,
                                                   int sequenceNo, int semesterNo, int stageNo,
                                                   Double credits, String knowledgeBlock,
                                                   int requiredSessions, int sessionMinutes,
                                                   Integer sessionsPerWeek,
                                                   Double totalHours, Double theoryHours, Double practiceHours,
                                                   Double enterpriseHours, Double examHours,
                                                   boolean isRequired, String notes,
                                                   List<String> prerequisiteSubjectIds) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM curriculum_subject WHERE curriculum_id=? AND subject_id=?",
            Integer.class, curriculumId, subjectId);
        if (count == null || count == 0) throw new AppException(ErrorCode.CURRICULUM_SUBJECT_NOT_FOUND);

        int resolvedSem = Math.max(1, semesterNo);
        String block = (knowledgeBlock == null || knowledgeBlock.isBlank()) ? "SPECIALIZED" : knowledgeBlock.trim();

        jdbc.update("""
            UPDATE curriculum_subject SET sequence_no=?, semester_no=?, stage_no=?,
                                          credits=?, knowledge_block=?,
                                          required_sessions=?, session_minutes=?, sessions_per_week=?,
                                          total_hours=?, theory_hours=?, practice_hours=?,
                                          enterprise_hours=?, exam_hours=?,
                                          is_required=?, notes=?
            WHERE curriculum_id=? AND subject_id=?
            """, sequenceNo, resolvedSem, Math.max(1, stageNo), credits, block,
            Math.max(0, requiredSessions), sessionMinutes, sessionsPerWeek,
            totalHours, theoryHours, practiceHours, enterpriseHours, examHours,
            isRequired, trimToNull(notes), curriculumId, subjectId);

        List<String> orgRows = jdbc.queryForList(
            "SELECT org_id FROM curriculum WHERE id=?", String.class, curriculumId);
        if (!orgRows.isEmpty()) {
            ensureSemesterExists(orgRows.get(0), curriculumId, resolvedSem);
        }

        if (prerequisiteSubjectIds != null) {
            jdbc.update("DELETE FROM curriculum_subject_prerequisite WHERE curriculum_id=? AND subject_id=?",
                curriculumId, subjectId);
            for (String prereqId : prerequisiteSubjectIds) {
                jdbc.update("INSERT INTO curriculum_subject_prerequisite(curriculum_id, subject_id, prerequisite_subject_id) VALUES(?,?,?)",
                    curriculumId, subjectId, prereqId);
            }
        }

        recalculateCurriculumTotals(curriculumId);
        jdbc.update("UPDATE curriculum SET version=version+1, updated_at=? WHERE id=?",
            Timestamp.from(Instant.now()), curriculumId);

        return getSubject(curriculumId, subjectId);
    }

    public void removeSubject(String curriculumId, String subjectId) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM curriculum_subject WHERE curriculum_id=? AND subject_id=?",
            Integer.class, curriculumId, subjectId);
        if (count == null || count == 0) throw new AppException(ErrorCode.CURRICULUM_SUBJECT_NOT_FOUND);

        jdbc.update("DELETE FROM curriculum_subject_prerequisite WHERE curriculum_id=? AND subject_id=? OR prerequisite_subject_id=?",
            curriculumId, subjectId, subjectId);
        jdbc.update("DELETE FROM curriculum_subject WHERE curriculum_id=? AND subject_id=?",
            curriculumId, subjectId);
        recalculateCurriculumTotals(curriculumId);
        jdbc.update("UPDATE curriculum SET version=version+1, updated_at=? WHERE id=?",
            Timestamp.from(Instant.now()), curriculumId);
    }

    private CurriculumSubjectResponse getSubject(String curriculumId, String subjectId) {
        return jdbc.queryForObject("""
            SELECT cs.*, s.code AS subject_code, s.name AS subject_name, s.room_requirement AS room_requirement
            FROM curriculum_subject cs JOIN subject s ON s.id=cs.subject_id
            WHERE cs.curriculum_id=? AND cs.subject_id=?
            """, (rs, n) -> mapSubject(rs), curriculumId, subjectId);
    }

    private CurriculumResponse mapFull(ResultSet rs) throws SQLException {
        Timestamp upd = rs.getTimestamp("updated_at");
        return new CurriculumResponse(
            rs.getString("id"), rs.getString("org_id"),
            rs.getString("faculty_department_id"), rs.getString("faculty_department_name"),
            rs.getString("code"), rs.getString("name"),
            rs.getString("description"), rs.getString("grade_level"), rs.getString("major_code"),
            rs.getString("admission_target"), rs.getString("duration_text"),
            getDoubleOrNull(rs, "total_credits"), getDoubleOrNull(rs, "total_hours"),
            Math.max(1, rs.getInt("semester_count")),
            rs.getBoolean("is_active"), rs.getInt("version"), rs.getInt("subject_count"),
            rs.getTimestamp("created_at").toInstant(), upd == null ? null : upd.toInstant());
    }

    private CurriculumSubjectResponse mapSubject(ResultSet rs) throws SQLException {
        String currId = rs.getString("curriculum_id");
        String subId = rs.getString("subject_id");
        List<String> prereqIds = jdbc.queryForList(
            "SELECT prerequisite_subject_id FROM curriculum_subject_prerequisite WHERE curriculum_id=? AND subject_id=?",
            String.class, currId, subId);
        int semesterNo = Math.max(1, rs.getInt("semester_no"));
        Double credits = getDoubleOrNull(rs, "credits");
        String knowledgeBlock = rs.getString("knowledge_block");
        if (knowledgeBlock == null || knowledgeBlock.isBlank()) knowledgeBlock = "SPECIALIZED";
        String roomReq = rs.getString("room_requirement");
        if (roomReq == null || roomReq.isBlank()) roomReq = "ANY";
        return new CurriculumSubjectResponse(
            currId, subId, rs.getString("subject_code"), rs.getString("subject_name"),
            roomReq,
            rs.getInt("sequence_no"), semesterNo, Math.max(1, rs.getInt("stage_no")),
            credits, knowledgeBlock,
            rs.getInt("required_sessions"), rs.getInt("session_minutes"),
            getIntOrNull(rs, "sessions_per_week"),
            getDoubleOrNull(rs, "total_hours"),
            getDoubleOrNull(rs, "theory_hours"), getDoubleOrNull(rs, "practice_hours"),
            getDoubleOrNull(rs, "enterprise_hours"), getDoubleOrNull(rs, "exam_hours"),
            CurriculumSubjectResponse.resolveExamOrganizer(credits),
            rs.getBoolean("is_required"), rs.getString("notes"), prereqIds);
    }

    /** Toàn bộ cạnh tiên quyết của chương trình: subjectId -> danh sách môn phải học trước. */
    public Map<String, List<String>> prerequisiteEdges(String curriculumId) {
        Map<String, List<String>> edges = new LinkedHashMap<>();
        jdbc.query("""
            SELECT subject_id, prerequisite_subject_id
            FROM curriculum_subject_prerequisite WHERE curriculum_id=?
            """, rs -> {
                edges.computeIfAbsent(rs.getString("subject_id"), k -> new ArrayList<>())
                    .add(rs.getString("prerequisite_subject_id"));
            }, curriculumId);
        return edges;
    }

    public static String romanSemester(int sem) {
        return switch (sem) {
            case 1 -> "I";
            case 2 -> "II";
            case 3 -> "III";
            case 4 -> "IV";
            case 5 -> "V";
            case 6 -> "VI";
            case 7 -> "VII";
            case 8 -> "VIII";
            default -> String.valueOf(sem);
        };
    }

    private Integer getIntOrNull(ResultSet rs, String col) throws SQLException {
        int v = rs.getInt(col);
        return rs.wasNull() ? null : v;
    }

    private Double getDoubleOrNull(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    private String trimToNull(String v) {
        if (v == null) return null;
        String t = v.trim();
        return t.isEmpty() ? null : t;
    }
}
