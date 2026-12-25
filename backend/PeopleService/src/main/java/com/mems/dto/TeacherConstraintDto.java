package com.mems.dto;

import java.time.Instant;

/** Ghi đè định mức riêng cho từng giáo viên (null = kế thừa từ loại hợp đồng). */
public record TeacherConstraintDto(
    String userId,
    String contractType,
    Integer maxPeriodsPerDay,
    Integer maxPeriodsPerWeek,
    Integer maxConsecutivePeriods,
    Integer minBreakMinutes,
    String note,
    EffectiveTeacherConstraintResponse effective,
    Instant updatedAt
) {}
