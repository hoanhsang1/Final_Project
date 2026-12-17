package com.mems.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record RepairStockUsageInput(@NotBlank String stockItemId, @Min(1) int quantity) {}
