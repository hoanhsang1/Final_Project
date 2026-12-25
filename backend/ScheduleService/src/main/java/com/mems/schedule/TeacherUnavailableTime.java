package com.mems.schedule;

import java.time.Instant;

/** Lịch bận đột xuất của giáo viên theo khoảng ngày/giờ cụ thể. */
public record TeacherUnavailableTime(
    String id,
    String orgId,
    String teacherId,
    Instant startAt,
    Instant endAt,
    String reason,
    String status,
    String requestedBy,
    String approvedBy,
    Instant approvedAt,
    String rejectReason,
    Instant createdAt,
    Instant updatedAt
) {
    public boolean overlaps(Instant otherStart, Instant otherEnd) {
        if (startAt == null || endAt == null || otherStart == null || otherEnd == null) return false;
        return startAt.isBefore(otherEnd) && otherStart.isBefore(endAt);
    }
}
