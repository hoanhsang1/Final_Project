package com.mems.dto;

import java.time.Instant;
import java.util.List;

public record RepairDetailResponse(String id, String incidentId, String equipmentId,
                                   String equipmentName, String assetCode, String serialNumber,
                                   String roomName, String equipmentStatus, String incidentStatus,
                                   String incidentDescription, String repairedBy, String repairedByName,
                                   Instant startedAt, Instant finishedAt, String result,
                                   String workDescription, String unrepairableReason,
                                   int escalationLevel, List<ComponentResponse> installedComponents,
                                   List<ComponentResponse> issuedComponents,
                                   List<IssuedStockItemBalance> issuedStockItems,
                                   List<RepairReplacementResponse> replacements,
                                   List<RepairStockUsageResponse> stockMovements,
                                   List<RepairCostResponse> costs) {}
