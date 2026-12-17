package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StockReturnRequest(String componentId, String stockItemId, Integer quantity,
                                 @NotBlank String repairId,
                                 @Size(max = 300) String note) {}
