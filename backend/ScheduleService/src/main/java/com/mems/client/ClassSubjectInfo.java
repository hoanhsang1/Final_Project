package com.mems.client;

public record ClassSubjectInfo(
    String classId,
    String subjectId,
    String subjectCode,
    String subjectName,
    String source,
    String curriculumId,
    Integer requiredSessions,
    Integer plannedSessions,
    Integer sessionMinutes,
    Integer sessionsPerWeek,
    Integer stageNo,
    Integer semesterNo,
    Double credits,
    String knowledgeBlock,
    Double totalHours,
    Double theoryHours,
    Double practiceHours,
    Double enterpriseHours,
    Double examHours,
    String categoryId,
    String roomRequirement,
    String teacherId,
    String teacherName,
    boolean isPrimary,
    String status
) {
    /** Tương thích với constructor cũ khi chưa có thông tin xếp lịch. */
    public ClassSubjectInfo(String classId, String subjectId, String subjectCode, String subjectName,
                            String source, String curriculumId, Integer requiredSessions,
                            Integer plannedSessions, Integer sessionMinutes, String teacherId,
                            String teacherName, boolean isPrimary, String status) {
        this(classId, subjectId, subjectCode, subjectName, source, curriculumId, requiredSessions,
            plannedSessions, sessionMinutes, null, null, 1,
            null, null, null, null, null, null, null,
            null, null, teacherId, teacherName, isPrimary, status);
    }

    /** Tương thích với constructor 17 tham số trước Migration 73. */
    public ClassSubjectInfo(String classId, String subjectId, String subjectCode, String subjectName,
                            String source, String curriculumId, Integer requiredSessions,
                            Integer plannedSessions, Integer sessionMinutes, Integer sessionsPerWeek,
                            Integer stageNo, String categoryId, String roomRequirement,
                            String teacherId, String teacherName, boolean isPrimary, String status) {
        this(classId, subjectId, subjectCode, subjectName, source, curriculumId, requiredSessions,
            plannedSessions, sessionMinutes, sessionsPerWeek, stageNo, 1,
            null, null, null, null, null, null, null,
            categoryId, roomRequirement, teacherId, teacherName, isPrimary, status);
    }

    public int resolvedSemesterNo() {
        return semesterNo != null && semesterNo > 0 ? semesterNo : 1;
    }

    public boolean isOffCampusExempt() {
        if ("OFF_CAMPUS".equalsIgnoreCase(roomRequirement)) return true;
        boolean zeroOnCampus = (plannedSessions != null && plannedSessions == 0)
            || (plannedSessions == null && requiredSessions != null && requiredSessions == 0);
        if (!zeroOnCampus) return false;
        return "INTERNSHIP".equalsIgnoreCase(knowledgeBlock)
            || (enterpriseHours != null && enterpriseHours > 0);
    }
}
