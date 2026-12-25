package com.mems.dto;

import java.time.Instant;
import java.time.LocalTime;
import java.util.List;

public record OrgScheduleSettingDto(
    List<Integer> allowedWeekdays,
    LocalTime morningEndTime,
    LocalTime afternoonEndTime,
    Instant updatedAt
) {}
