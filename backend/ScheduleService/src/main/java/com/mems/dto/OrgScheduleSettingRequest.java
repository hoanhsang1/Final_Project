package com.mems.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;
import java.util.List;

public record OrgScheduleSettingRequest(
    @NotEmpty
    List<Integer> allowedWeekdays,
    @NotNull
    LocalTime morningEndTime,
    @NotNull
    LocalTime afternoonEndTime
) {}
