package com.mems.dto;

import java.time.Instant;

/** Định mức tiết dạy mặc định theo loại hợp đồng (CO_HUU / THINH_GIANG). */
public record TeacherWorkloadDefaultDto(
    String contractType,
    int maxPeriodsPerDay,
    int maxPeriodsPerWeek,
    int maxConsecutivePeriods,
    int minBreakMinutes,
    Instant updatedAt
) {}
