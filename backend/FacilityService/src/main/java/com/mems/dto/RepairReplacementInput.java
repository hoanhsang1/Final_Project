package com.mems.dto;

import jakarta.validation.constraints.NotBlank;

public record RepairReplacementInput(@NotBlank String oldComponentId,
                                     @NotBlank String newComponentId,
                                     @NotBlank String oldDisposition) {}
