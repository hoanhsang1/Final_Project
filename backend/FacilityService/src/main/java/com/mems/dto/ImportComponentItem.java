package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ImportComponentItem(@NotBlank String componentType,
                                  @Size(max = 100) String brand,
                                  @Size(max = 100) String model,
                                  @NotBlank @Size(max = 100) String serialNumber) {}
