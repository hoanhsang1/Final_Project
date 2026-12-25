package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

/** Payload cập nhật định mức mặc định theo loại hợp đồng của tổ chức. */
public record TeacherWorkloadDefaultsRequest(
    @NotEmpty(message = "DEFAULTS_REQUIRED")
    List<@Valid Item> defaults
) {
    public record Item(
        @NotBlank(message = "CONTRACT_TYPE_REQUIRED")
        String contractType,
        @Min(1) @Max(16)
        int maxPeriodsPerDay,
        @Min(1) @Max(80)
        int maxPeriodsPerWeek,
        @Min(1) @Max(16)
        int maxConsecutivePeriods,
        @Min(0) @Max(180)
        int minBreakMinutes
    ) {}
}
