package com.mems.dto;

import java.util.List;

public record CurriculumSubjectResponse(
    String curriculumId,
    String subjectId,
    String subjectCode,
    String subjectName,
    int sequenceNo,
    int stageNo,
    int requiredSessions,
    int sessionMinutes,
    Integer sessionsPerWeek,
    Double theoryHours,
    Double practiceHours,
    boolean isRequired,
    String notes,
    List<String> prerequisiteSubjectIds
) {
    public CurriculumSubjectResponse(String curriculumId, String subjectId, String subjectCode, String subjectName,
                                     int sequenceNo, int requiredSessions, int sessionMinutes,
                                     Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                     boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(curriculumId, subjectId, subjectCode, subjectName, sequenceNo, Math.max(1, sequenceNo),
            requiredSessions, sessionMinutes, sessionsPerWeek, theoryHours, practiceHours,
            isRequired, notes, prerequisiteSubjectIds);
    }
}
