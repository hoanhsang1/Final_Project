package com.mems.dto;

import java.time.Instant;

public record ComponentResponse(String id, String equipmentId, String componentType,
                                String brand, String model, String serialNumber,
                                String status, Instant installedAt) {}
