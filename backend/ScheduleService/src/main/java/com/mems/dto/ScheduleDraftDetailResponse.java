package com.mems.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Chi tiết lịch nháp theo một tuần (week 1..totalWeeks).
 * Luôn kèm danh sách mục chưa xếp được và số liệu tổng hợp.
 */
public record ScheduleDraftDetailResponse(
    String id, String status, String departmentId, String facultyDepartmentId, int semesterNo,
    List<String> classIds, LocalDate dateFrom, LocalDate dateTo, int week, int totalWeeks,
    List<ScheduleDraftItemResponse> items,
    List<ScheduleDraftUnscheduledResponse> unscheduled,
    int totalItems, int exceptionCount, int unscheduledCount,
    boolean complete, long steps, long elapsedMillis,
    String reviewNote, Instant expiresAt, Instant submittedAt, Instant reviewedAt, Instant publishedAt,
    Instant createdAt, Instant confirmedAt,
    List<ClassScheduleProgress> classProgress
) {
    public record SubjectScheduleProgress(
        String subjectId,
        String subjectName,
        int plannedSessions,
        int existingOfficialSessions,
        int draftSessions,
        int unscheduledSessions,
        int totalScheduled,
        int missingSessions,
        boolean complete,
        String roomRequirement,
        Double credits,
        Double enterpriseHours,
        boolean offCampusExempt
    ) {
        public SubjectScheduleProgress(
            String subjectId, String subjectName, int plannedSessions,
            int existingOfficialSessions, int draftSessions, int unscheduledSessions,
            int totalScheduled, int missingSessions, boolean complete
        ) {
            this(subjectId, subjectName, plannedSessions, existingOfficialSessions, draftSessions,
                unscheduledSessions, totalScheduled, missingSessions, complete,
                "ANY", null, null, false);
        }
    }

    public record ClassScheduleProgress(
        String classId, String classCode, String className,
        int semesterNo, boolean complete, int totalSubjects, int completeSubjects,
        List<SubjectScheduleProgress> subjects
    ) {}

    public ScheduleDraftDetailResponse(
        String id, String status, String departmentId, List<String> classIds,
        LocalDate dateFrom, LocalDate dateTo, int week, int totalWeeks,
        List<ScheduleDraftItemResponse> items, List<ScheduleDraftUnscheduledResponse> unscheduled,
        int totalItems, int exceptionCount, int unscheduledCount,
        boolean complete, long steps, long elapsedMillis,
        Instant createdAt, Instant confirmedAt
    ) {
        this(id, status, departmentId, null, 1, classIds, dateFrom, dateTo, week, totalWeeks,
            items, unscheduled, totalItems, exceptionCount, unscheduledCount, complete, steps,
            elapsedMillis, null, null, null, null, null, createdAt, confirmedAt, List.of());
    }

    public ScheduleDraftDetailResponse(
        String id, String status, String departmentId, String facultyDepartmentId, int semesterNo,
        List<String> classIds, LocalDate dateFrom, LocalDate dateTo, int week, int totalWeeks,
        List<ScheduleDraftItemResponse> items, List<ScheduleDraftUnscheduledResponse> unscheduled,
        int totalItems, int exceptionCount, int unscheduledCount,
        boolean complete, long steps, long elapsedMillis,
        String reviewNote, Instant expiresAt, Instant submittedAt, Instant reviewedAt, Instant publishedAt,
        Instant createdAt, Instant confirmedAt
    ) {
        this(id, status, departmentId, facultyDepartmentId, semesterNo, classIds, dateFrom, dateTo,
            week, totalWeeks, items, unscheduled, totalItems, exceptionCount, unscheduledCount,
            complete, steps, elapsedMillis, reviewNote, expiresAt, submittedAt, reviewedAt,
            publishedAt, createdAt, confirmedAt, List.of());
    }
}
