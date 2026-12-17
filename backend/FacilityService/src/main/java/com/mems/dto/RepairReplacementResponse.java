package com.mems.dto;

import java.time.Instant;

public record RepairReplacementResponse(String id, String oldComponentId, String oldSerial,
                                        String oldComponentType, String newComponentId,
                                        String newSerial, String newComponentType,
                                        String oldDisposition, Instant createdAt) {}
