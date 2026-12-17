package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UnrepairableRequest(@NotBlank @Size(max = 2000) String unrepairableReason) {}
