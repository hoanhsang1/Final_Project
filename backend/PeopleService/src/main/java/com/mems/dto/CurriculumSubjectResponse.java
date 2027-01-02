package com.mems.dto;

import java.util.List;

public record CurriculumSubjectResponse(
    String curriculumId,
    String subjectId,
    String subjectCode,
    String subjectName,
    String roomRequirement,
    int sequenceNo,
    int semesterNo,
    int stageNo,
    Double credits,
    String knowledgeBlock,
    int requiredSessions,
    int sessionMinutes,
    Integer sessionsPerWeek,
    Double totalHours,
    Double theoryHours,
    Double practiceHours,
    Double enterpriseHours,
    Double examHours,
    String examOrganizer,
    boolean isRequired,
    String notes,
    List<String> prerequisiteSubjectIds
) {
    public static String resolveExamOrganizer(Double credits) {
        if (credits == null) return null;
        return credits <= 2.0 ? "TEACHER" : "FACULTY";
    }

    public CurriculumSubjectResponse(String curriculumId, String subjectId, String subjectCode, String subjectName,
                                     int sequenceNo, int requiredSessions, int sessionMinutes,
                                     Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                     boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(curriculumId, subjectId, subjectCode, subjectName, "ANY", sequenceNo, 1, Math.max(1, sequenceNo),
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, null,
            isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse(String curriculumId, String subjectId, String subjectCode, String subjectName,
                                     int sequenceNo, int stageNo, int requiredSessions, int sessionMinutes,
                                     Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                     boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(curriculumId, subjectId, subjectCode, subjectName, "ANY", sequenceNo, 1, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, null,
            isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectResponse(String curriculumId, String subjectId, String subjectCode, String subjectName,
                                     int sequenceNo, int semesterNo, int stageNo,
                                     int requiredSessions, int sessionMinutes,
                                     Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                     boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(curriculumId, subjectId, subjectCode, subjectName, "ANY", sequenceNo, semesterNo, stageNo,
            null, "SPECIALIZED", requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, null,
            isRequired, notes, prerequisiteSubjectIds);
    }
}
