package com.mems.dto;

import java.time.Instant;
import java.util.List;

public record ComputerRepairHistoryResponse(String repairId, String incidentId, String incidentStatus,
                                            String incidentDescription, String repairedBy,
                                            Instant startedAt, Instant finishedAt, String result,
                                            String workDescription, String unrepairableReason,
                                            List<RepairReplacementResponse> replacements,
                                            List<RepairStockUsageResponse> stockMovements) {}
