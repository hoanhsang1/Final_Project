package com.mems.dto;

import jakarta.validation.constraints.Min;

public record EscalationRuleDto(@Min(1) int level, @Min(1) int afterMinutes, boolean enabled) {}
