package com.mems.dto;

import java.time.Instant;
import java.util.List;

public record StockIssueRequestResponse(String id, String repairId, String incidentId,
                                        String equipmentName, String assetCode,
                                        String requestedBy, String requestedByName,
                                        String status, String note, String decidedBy,
                                        String decidedByName, Instant decidedAt,
                                        String decisionNote, Instant createdAt,
                                        List<StockIssueRequestItemResponse> items) {}
