package com.mems.dto;

import java.time.Instant;

public record StockMovementResponse(String id, String componentId, String stockItemId,
                                    String movementType, int quantity, String repairId,
                                    String stockIssueRequestId, String note, String createdBy,
                                    Instant createdAt) {}
