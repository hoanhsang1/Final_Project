package com.mems.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CurriculumSubjectUpdateRequest(
    @NotNull @Min(1) int sequenceNo,
    @Min(1) Integer stageNo,
    @NotNull @Min(1) int requiredSessions,
    @NotNull @Min(1) int sessionMinutes,
    @Min(1) Integer sessionsPerWeek,
    Double theoryHours,
    Double practiceHours,
    Boolean isRequired,
    @jakarta.validation.constraints.Size(max = 500) String notes,
    List<String> prerequisiteSubjectIds
) {
    public CurriculumSubjectUpdateRequest(int sequenceNo, int requiredSessions, int sessionMinutes,
                                          Integer sessionsPerWeek, Double theoryHours, Double practiceHours,
                                          Boolean isRequired, String notes, List<String> prerequisiteSubjectIds) {
        this(sequenceNo, null, requiredSessions, sessionMinutes, sessionsPerWeek,
            theoryHours, practiceHours, isRequired, notes, prerequisiteSubjectIds);
    }

    public int resolvedStageNo() {
        return stageNo != null && stageNo > 0 ? stageNo : Math.max(1, sequenceNo);
    }
}
