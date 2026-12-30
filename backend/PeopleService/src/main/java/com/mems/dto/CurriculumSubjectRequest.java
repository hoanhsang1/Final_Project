package com.mems.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CurriculumSubjectRequest(
    @NotBlank(message = "SUBJECT_ID_REQUIRED") String subjectId,
    @NotNull @Min(1) int sequenceNo,
    @Min(1) Integer semesterNo,
    @Min(1) Integer stageNo,
    @PositiveOrZero Double credits,
    @Size(max = 40) String knowledgeBlock,
    @NotNull @Min(0) int requiredSessions,
    @NotNull @Min(1) int sessionMinutes,
    @Min(1) Integer sessionsPerWeek,
    @PositiveOrZero Double totalHours,
    @PositiveOrZero Double theoryHours,
    @PositiveOrZero Double practiceHours,
    @PositiveOrZero Double enterpriseHours,
    @PositiveOrZero Double examHours,
    Boolean isRequired,
    @Size(max = 500) String notes,
    List<String> prerequisiteSubjectIds
) {
    public CurriculumSubjectRequest(String subjectId, int sequenceNo, int requiredSessions, int sessionMinutes,
                                    Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                    Boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(subjectId, sequenceNo, null, null, null, null, requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectRequest(String subjectId, int sequenceNo, Integer stageNo, int requiredSessions,
                                    int sessionMinutes, Integer sessionsPerWeek, Double theoryHours,
                                    Double practiceHours, Boolean isRequired, String notes,
                                    List<String> prerequisiteSubjectIds) {
        this(subjectId, sequenceNo, null, stageNo, null, null, requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public CurriculumSubjectRequest(String subjectId, int sequenceNo, Integer semesterNo, Integer stageNo,
                                    int requiredSessions, int sessionMinutes, Integer sessionsPerWeek,
                                    Double theoryHours, Double practiceHours, Boolean isRequired, String notes,
                                    List<String> prerequisiteSubjectIds) {
        this(subjectId, sequenceNo, semesterNo, stageNo, null, null, requiredSessions, sessionMinutes, sessionsPerWeek,
            null, theoryHours, practiceHours, null, null, isRequired, notes, prerequisiteSubjectIds);
    }

    public boolean hasGdnnMetadata() {
        return credits != null || knowledgeBlock != null || totalHours != null
            || enterpriseHours != null || examHours != null;
    }

    public int resolvedSemesterNo() {
        return semesterNo != null && semesterNo > 0 ? semesterNo : 1;
    }

    public int resolvedStageNo() {
        return stageNo != null && stageNo > 0 ? stageNo : 1;
    }

    public String resolvedKnowledgeBlock() {
        if (knowledgeBlock == null || knowledgeBlock.isBlank()) return "SPECIALIZED";
        String upper = knowledgeBlock.trim().toUpperCase();
        return switch (upper) {
            case "GENERAL", "FOUNDATION", "SPECIALIZED", "INTERNSHIP" -> upper;
            default -> "SPECIALIZED";
        };
    }

    public Double resolvedTotalHours() {
        if (totalHours != null && totalHours > 0) return totalHours;
        if (theoryHours == null && practiceHours == null && enterpriseHours == null && examHours == null) {
            return null;
        }
        return nz(theoryHours) + nz(practiceHours) + nz(enterpriseHours) + nz(examHours);
    }

    private static double nz(Double v) {
        return v == null ? 0d : Math.max(0d, v);
    }
}
