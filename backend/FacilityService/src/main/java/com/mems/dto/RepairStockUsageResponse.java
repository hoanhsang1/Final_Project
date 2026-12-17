package com.mems.dto;

import java.time.Instant;

public record RepairStockUsageResponse(String movementId, String stockItemId, String itemCode,
                                       String itemName, String unit, String movementType,
                                       int quantity, String stockIssueRequestId, Instant createdAt) {}
