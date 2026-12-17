package com.mems.dto;

import java.util.List;

public record IncidentDetailResponse(IncidentListItemResponse incident, RepairDetailResponse repair,
                                     List<IncidentEventLogResponse> timeline) {}
