package com.mems.dto;

import java.time.Instant;

public record ComputerIncidentReportRow(String equipmentId, String assetCode, String serialNumber,
                                        String name, String roomId, String roomName,
                                        String departmentId, String status, long incidentCount,
                                        String unrepairableReason, Instant updatedAt) {}
