package com.mems.scheduling;

import java.util.Comparator;

/**
 * Trọng số điểm mềm của một ô mẫu — nơi duy nhất khai báo các hệ số — và thứ tự
 * chọn phòng khi sửa ô lỗi. Điểm cao hơn được chọn trước.
 */
final class CandidateOrder {

    static final double COVERAGE_WEIGHT = 1_000d;
    static final double REUSE_BONUS = 120d;
    static final double PRIMARY_SUBJECT_BONUS = 80d;
    static final double COMPUTER_ROOM_PENALTY = 500d;
    static final double CAPACITY_WEIGHT = 0.2d;
    static final double TEACHER_LOAD_WEIGHT = 3d;
    static final double DAY_LOAD_WEIGHT = 1.5d;
    static final double GAP_PERIOD_PENALTY = 25d;
    static final double EXCEEDS_CONSECUTIVE_PENALTY = 40d;
    static final double VIOLATES_MIN_BREAK_PENALTY = 30d;
    static final double LATE_OR_ISOLATED_PENALTY = 20d;

    private CandidateOrder() {
    }

    /** Giữ tương thích với các bài test/caller cũ dùng 6 tham số. */
    static double score(double coverage, boolean reuse, boolean anyOnComputerRoom,
                        int capacityWaste, int teacherWeeklyLoad, int weekdayLoad) {
        return score(coverage, reuse, anyOnComputerRoom, capacityWaste, teacherWeeklyLoad, weekdayLoad,
            2, 0, false, false, false);
    }

    static double score(double coverage, boolean reuse, boolean anyOnComputerRoom,
                        int capacityWaste, int teacherWeeklyLoad, int weekdayLoad,
                        int subjectPriority, int gapPeriodsCount,
                        boolean exceedsConsecutiveLimit, boolean violatesMinBreak,
                        boolean isLateOrIsolatedSlot) {
        return COVERAGE_WEIGHT * coverage
            + (reuse ? REUSE_BONUS : 0d)
            + (subjectPriority == 1 ? PRIMARY_SUBJECT_BONUS : 0d)
            - (anyOnComputerRoom ? COMPUTER_ROOM_PENALTY : 0d)
            - CAPACITY_WEIGHT * capacityWaste
            - TEACHER_LOAD_WEIGHT * teacherWeeklyLoad
            - DAY_LOAD_WEIGHT * weekdayLoad
            - GAP_PERIOD_PENALTY * Math.max(0, gapPeriodsCount)
            - (exceedsConsecutiveLimit ? EXCEEDS_CONSECUTIVE_PENALTY : 0d)
            - (violatesMinBreak ? VIOLATES_MIN_BREAK_PENALTY : 0d)
            - (isLateOrIsolatedSlot ? LATE_OR_ISOLATED_PENALTY : 0d);
    }

    static Comparator<WeeklyCandidate> byScore() {
        return Comparator.comparingDouble(WeeklyCandidate::score).reversed()
            .thenComparingInt(WeeklyCandidate::weekday)
            .thenComparingInt(WeeklyCandidate::startPeriod)
            .thenComparing(WeeklyCandidate::roomId)
            .thenComparing(WeeklyCandidate::teacherId, Comparator.nullsFirst(Comparator.naturalOrder()));
    }

    /** Phòng vừa sức chứa nhất trước để không lãng phí phòng lớn. */
    static Comparator<SolverRoom> roomPreference() {
        return Comparator.comparingInt(SolverRoom::capacity).thenComparing(SolverRoom::id);
    }
}
