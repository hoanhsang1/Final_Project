package com.mems.dto;

import java.time.Instant;

public record TeacherUnavailableTimeResponse(
    String id,
    String teacherId,
    Instant startAt,
    Instant endAt,
    String reason,
    String status,
    String requestedBy,
    String approvedBy,
    Instant approvedAt,
    String rejectReason,
    Instant createdAt
) {}
