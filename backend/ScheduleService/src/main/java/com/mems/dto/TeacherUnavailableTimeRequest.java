package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record TeacherUnavailableTimeRequest(
    @NotNull
    Instant startAt,
    @NotNull
    Instant endAt,
    @NotBlank @Size(max = 500)
    String reason
) {}
