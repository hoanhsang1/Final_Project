package com.mems.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record FacilityReportOverviewResponse(
        long totalComputers,
        long inUseComputers,
        long brokenComputers,
        long outOfServiceComputers,
        long maintenanceComputers,
        Map<String, Long> incidentsByStatus,
        List<RoomIncidentStat> incidentsByRoom,
        List<MonthlyCountStat> incidentsByMonth,
        Double avgReportToAssignMinutes,
        Double avgAssignToStartMinutes,
        Double avgStartToResolveMinutes,
        long escalatedIncidents,
        long autoAssignFailedIncidents,
        Map<String, Long> stockRequestsByStatus,
        BigDecimal totalApprovedCost) {
    public record RoomIncidentStat(String roomId, String roomName, long count) {}
    public record MonthlyCountStat(String month, long count) {}
}
