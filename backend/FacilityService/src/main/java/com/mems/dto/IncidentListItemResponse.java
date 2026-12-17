package com.mems.dto;

import java.time.Instant;

public record IncidentListItemResponse(String id, String equipmentId, String equipmentName,
                                     String assetCode, String serialNumber, String roomId,
                                     String roomName, String departmentId, String equipmentStatus,
                                     String reportedBy, String reportedByName, String description,
                                     String status, String assignedTo, String assignedToName,
                                     Instant assignedAt, Instant startedAt, Instant resolvedAt,
                                     int escalationLevel, Instant lastEscalatedAt, Instant createdAt) {}
