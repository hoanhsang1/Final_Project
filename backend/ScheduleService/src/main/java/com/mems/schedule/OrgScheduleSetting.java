package com.mems.schedule;

import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** Cài đặt thời gian học cấp tổ chức (mặc định T2–T7, Sáng < 12:00, Chiều < 18:00, Tối >= 18:00). */
public record OrgScheduleSetting(
    String orgId,
    Set<Integer> allowedWeekdays,
    LocalTime morningEndTime,
    LocalTime afternoonEndTime,
    Instant updatedAt
) {
    public static final Set<Integer> DEFAULT_WEEKDAYS = Set.of(1, 2, 3, 4, 5, 6);
    public static final LocalTime DEFAULT_MORNING_END = LocalTime.of(12, 0);
    public static final LocalTime DEFAULT_AFTERNOON_END = LocalTime.of(18, 0);

    public OrgScheduleSetting {
        allowedWeekdays = allowedWeekdays == null || allowedWeekdays.isEmpty()
            ? DEFAULT_WEEKDAYS : Set.copyOf(new TreeSet<>(allowedWeekdays));
        morningEndTime = morningEndTime == null ? DEFAULT_MORNING_END : morningEndTime;
        afternoonEndTime = afternoonEndTime == null ? DEFAULT_AFTERNOON_END : afternoonEndTime;
    }

    public static OrgScheduleSetting defaults(String orgId) {
        return new OrgScheduleSetting(orgId, DEFAULT_WEEKDAYS, DEFAULT_MORNING_END, DEFAULT_AFTERNOON_END, null);
    }

    /** Suy ra ca học (MORNING / AFTERNOON / EVENING) từ giờ bắt đầu của tiết học. */
    public String deriveShift(LocalTime startTime) {
        if (startTime == null) return "MORNING";
        if (startTime.isBefore(morningEndTime)) return "MORNING";
        if (startTime.isBefore(afternoonEndTime)) return "AFTERNOON";
        return "EVENING";
    }

    public List<Integer> sortedWeekdays() {
        return new TreeSet<>(allowedWeekdays).stream().toList();
    }
}
