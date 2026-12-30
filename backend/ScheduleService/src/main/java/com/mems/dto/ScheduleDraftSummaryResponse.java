package com.mems.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Dòng trong danh sách lịch nháp của phòng ban. */
public record ScheduleDraftSummaryResponse(
    String id, String status, String departmentId, String facultyDepartmentId, int semesterNo,
    List<String> classIds, LocalDate dateFrom, LocalDate dateTo, int itemCount, int unscheduledCount,
    int exceptionCount, String reviewNote, Instant expiresAt, Instant createdAt, Instant confirmedAt
) {
    public ScheduleDraftSummaryResponse(
        String id, String status, String departmentId, List<String> classIds,
        LocalDate dateFrom, LocalDate dateTo, int itemCount, int unscheduledCount,
        int exceptionCount, Instant createdAt, Instant confirmedAt
    ) {
        this(id, status, departmentId, null, 1, classIds, dateFrom, dateTo, itemCount,
            unscheduledCount, exceptionCount, null, null, createdAt, confirmedAt);
    }
}
