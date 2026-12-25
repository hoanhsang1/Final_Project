package com.mems.dto;

import java.time.Instant;

public record TeacherAvailabilityEntryResponse(
    String id,
    String teacherId,
    int weekday,
    int fromPeriod,
    int toPeriod,
    String kind,
    String status,
    String reason,
    String requestedBy,
    String approvedBy,
    Instant approvedAt,
    String rejectReason
) {}
