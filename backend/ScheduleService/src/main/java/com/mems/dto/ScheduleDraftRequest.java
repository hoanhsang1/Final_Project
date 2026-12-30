package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

/**
 * Tạo lịch nháp cho nhiều lớp trong một khoảng ngày.
 * Khung giờ lấy từ cấu hình tiết của tổ chức, không nhận từ request.
 */
public record ScheduleDraftRequest(
    @NotEmpty List<@NotBlank String> classIds,
    @NotNull LocalDate dateFrom,
    @NotNull LocalDate dateTo,
    List<Integer> sessionDays,
    List<String> roomIds,
    String facultyDepartmentId,
    Integer semesterNo
) {
    public ScheduleDraftRequest(List<String> classIds, LocalDate dateFrom, LocalDate dateTo,
                                List<Integer> sessionDays) {
        this(classIds, dateFrom, dateTo, sessionDays, null, null, null);
    }

    public ScheduleDraftRequest(List<String> classIds, LocalDate dateFrom, LocalDate dateTo,
                                List<Integer> sessionDays, List<String> roomIds) {
        this(classIds, dateFrom, dateTo, sessionDays, roomIds, null, null);
    }
}
