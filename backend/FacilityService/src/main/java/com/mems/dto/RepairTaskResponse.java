package com.mems.dto;

import java.time.Instant;

public record RepairTaskResponse(String incidentId, String repairId, String equipmentId,
                                 String equipmentName, String assetCode, String serialNumber,
                                 String roomId, String roomName, String departmentId,
                                 String equipmentStatus, String incidentStatus, String description,
                                 String reportedBy, String reportedByName, Instant assignedAt,
                                 Instant startedAt, Instant resolvedAt, int escalationLevel,
                                 String result) {}
