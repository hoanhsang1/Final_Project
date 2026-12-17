package com.mems.dto;

import jakarta.validation.constraints.NotBlank;

public record ManualAssignRequest(@NotBlank String assignedTo) {}
