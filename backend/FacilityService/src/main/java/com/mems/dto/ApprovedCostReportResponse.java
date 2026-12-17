package com.mems.dto;

import java.math.BigDecimal;
import java.util.List;

public record ApprovedCostReportResponse(
        BigDecimal totalApprovedCost,
        List<MonthlyCostStat> byMonth,
        List<DepartmentCostStat> byDepartment,
        PageResponse<RepairCostResponse> items) {
    public record MonthlyCostStat(String month, BigDecimal totalAmount, long count) {}
    public record DepartmentCostStat(String departmentId, BigDecimal totalAmount, long count) {}
}
