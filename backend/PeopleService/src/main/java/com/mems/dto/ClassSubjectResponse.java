package com.mems.dto;

public record ClassSubjectResponse(
    String classId,
    String subjectId,
    String subjectCode,
    String subjectName,
    String source,         // CURRICULUM, MANUAL, LEGACY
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
    String roomRequirement, // ANY | THEORY | COMPUTER | OFF_CAMPUS
    String teacherId,
    String teacherName,
    boolean isPrimary,
    String status,          // PLANNED, IN_PROGRESS, COMPLETED, CANCELLED
    Integer executedSessions,
    String evaluationStatus // NOT_REQUIRED, PENDING, PASSED, FAILED
) {
    public ClassSubjectResponse(
        String classId, String subjectId, String subjectCode, String subjectName,
        String source, String curriculumId, Integer requiredSessions, Integer plannedSessions,
        Integer sessionMinutes, Integer sessionsPerWeek, Integer stageNo,
        String categoryId, String roomRequirement, String teacherId, String teacherName,
        boolean isPrimary, String status
    ) {
        this(classId, subjectId, subjectCode, subjectName, source, curriculumId,
            requiredSessions, plannedSessions, sessionMinutes, sessionsPerWeek, stageNo, 1,
            null, null, null, null, null, null, null,
            categoryId, roomRequirement, teacherId, teacherName, isPrimary, status, 0, "NOT_REQUIRED");
    }

    public ClassSubjectResponse(
        String classId, String subjectId, String subjectCode, String subjectName,
        String source, String curriculumId, Integer requiredSessions, Integer plannedSessions,
        Integer sessionMinutes, Integer sessionsPerWeek, Integer stageNo, Integer semesterNo,
        String categoryId, String roomRequirement, String teacherId, String teacherName,
        boolean isPrimary, String status, Integer executedSessions, String evaluationStatus
    ) {
        this(classId, subjectId, subjectCode, subjectName, source, curriculumId,
            requiredSessions, plannedSessions, sessionMinutes, sessionsPerWeek, stageNo, semesterNo,
            null, null, null, null, null, null, null,
            categoryId, roomRequirement, teacherId, teacherName, isPrimary, status,
            executedSessions, evaluationStatus);
    }
}
