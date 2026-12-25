package com.mems.dto;

import java.util.List;

public record PendingAvailabilityResponse(
    List<TeacherAvailabilityEntryResponse> weekly,
    List<TeacherUnavailableTimeResponse> adHoc
) {}
