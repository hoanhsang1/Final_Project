package com.mems.dto;

import java.time.Instant;

public record IncidentEventLogResponse(String id, String eventType, String actorId,
                                       String actorName, String detail, Instant createdAt) {}
