package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StockItemRequest(@NotBlank @Size(max = 50) String itemCode,
                               @NotBlank @Size(max = 200) String name,
                               @Size(max = 100) String category,
                               @Size(max = 100) String brand,
                               @Size(max = 100) String model,
                               @NotBlank @Size(max = 30) String unit,
                               int minimumQuantity) {}
