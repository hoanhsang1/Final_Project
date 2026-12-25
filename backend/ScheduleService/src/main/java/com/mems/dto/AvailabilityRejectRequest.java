package com.mems.dto;

import jakarta.validation.constraints.Size;

public record AvailabilityRejectRequest(
    @Size(max = 500)
    String rejectReason
) {}
