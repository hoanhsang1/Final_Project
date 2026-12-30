package com.mems.dto;

public record ScheduleDraftUnscheduledResponse(
    String id, String classId, String subjectId, String subjectName, Integer sessionNo, String reason
) {
    public ScheduleDraftUnscheduledResponse(String id, String classId, String subjectId, Integer sessionNo, String reason) {
        this(id, classId, subjectId, null, sessionNo, reason);
    }
}
