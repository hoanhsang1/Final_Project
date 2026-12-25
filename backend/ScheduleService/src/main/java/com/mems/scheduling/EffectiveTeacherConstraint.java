package com.mems.scheduling;

import java.util.Map;

/** Định mức hiệu lực của giáo viên (override ?? default) + ưu tiên môn học. */
public record EffectiveTeacherConstraint(
    String userId,
    String contractType,
    int maxPeriodsPerDay,
    int maxPeriodsPerWeek,
    int maxConsecutivePeriods,
    int minBreakMinutes,
    Map<String, Integer> subjectPriorities
) {
    public EffectiveTeacherConstraint {
        subjectPriorities = subjectPriorities == null ? Map.of() : Map.copyOf(subjectPriorities);
    }

    public static EffectiveTeacherConstraint defaultFor(String userId) {
        return new EffectiveTeacherConstraint(userId, "CO_HUU", 6, 20, 4, 15, Map.of());
    }

    /** 1 = Chính / ưu tiên cao, 2 = Phụ / có thể dạy thay. Mặc định 1. */
    public int priorityForSubject(String subjectId) {
        if (subjectId == null) return 1;
        return subjectPriorities.getOrDefault(subjectId, 1);
    }
}
