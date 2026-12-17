package com.mems.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record RepairCostResponse(String id, String repairId, String incidentId, String equipmentName,
                                 String costType, String description, BigDecimal amount,
                                 String declaredBy, String declaredByName, Instant declaredAt,
                                 String status, String decidedBy, String decidedByName,
                                 Instant decidedAt, String decisionNote) {}
