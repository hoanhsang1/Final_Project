package com.mems.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** Payload ghi đè định mức riêng cho từng giáo viên (mỗi trường null = kế thừa mặc định). */
public record TeacherConstraintUpdateRequest(
    @Min(1) @Max(16)
    Integer maxPeriodsPerDay,
    @Min(1) @Max(80)
    Integer maxPeriodsPerWeek,
    @Min(1) @Max(16)
    Integer maxConsecutivePeriods,
    @Min(0) @Max(180)
    Integer minBreakMinutes,
    @Size(max = 500)
    String note
) {}
