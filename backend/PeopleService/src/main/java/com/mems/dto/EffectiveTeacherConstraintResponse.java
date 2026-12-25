package com.mems.dto;

import java.util.Map;

/** Định mức hiệu lực đã hợp nhất (override ?? default) + ưu tiên môn học cho ScheduleService. */
public record EffectiveTeacherConstraintResponse(
    String userId,
    String contractType,
    int maxPeriodsPerDay,
    int maxPeriodsPerWeek,
    int maxConsecutivePeriods,
    int minBreakMinutes,
    Map<String, Integer> subjectPriorities
) {}
