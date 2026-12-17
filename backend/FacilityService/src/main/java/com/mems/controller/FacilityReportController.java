package com.mems.controller;

import com.mems.dto.*;
import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.EscalationService;
import com.mems.service.FacilityReportService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Set;

/** Cấu hình quy tắc leo thang (Trưởng phòng CSVC) và báo cáo thống kê (theo phạm vi quyền). */
@RestController
@RequestMapping("/facility")
@PreAuthorize("isAuthenticated()")
public class FacilityReportController {
    private static final String MODULE = "FACILITY_MANAGEMENT";
    private static final Set<String> REPORT_VIEW = Set.of("facility.report.view", "facility.manage");

    private final EscalationService escalation;
    private final FacilityReportService reports;
    private final Actor actor;
    private final OrganizationModuleGuard modules;
    private final FacilityHeadGuard heads;

    public FacilityReportController(EscalationService escalation, FacilityReportService reports,
                                    Actor actor, OrganizationModuleGuard modules, FacilityHeadGuard heads) {
        this.escalation = escalation;
        this.reports = reports;
        this.actor = actor;
        this.modules = modules;
        this.heads = heads;
    }

    @GetMapping("/repair-settings")
    public List<EscalationRuleDto> getSettings() {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.settings", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return escalation.getRules(orgId);
    }

    @PutMapping("/repair-settings")
    public List<EscalationRuleDto> updateSettings(@Valid @RequestBody EscalationSettingsUpdateRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.settings", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return escalation.updateRules(orgId, request);
    }

    @GetMapping("/reports/overview")
    public FacilityReportOverviewResponse overview(
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to) {
        String scopedDept = authorizeReportAndResolveDepartment(departmentId);
        return reports.overview(actor.orgId(), scopedDept, from, to);
    }

    @GetMapping("/reports/computers")
    public PageResponse<ComputerIncidentReportRow> computers(
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "broken") String mode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String scopedDept = authorizeReportAndResolveDepartment(departmentId);
        return reports.computerReport(actor.orgId(), scopedDept, from, to, mode, page, size);
    }

    @GetMapping("/reports/components")
    public ComponentStockReportResponse components(
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to) {
        String scopedDept = authorizeReportAndResolveDepartment(departmentId);
        return reports.componentStockReport(actor.orgId(), scopedDept, from, to);
    }

    @GetMapping("/reports/costs")
    public ApprovedCostReportResponse costs(
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String scopedDept = authorizeReportAndResolveDepartment(departmentId);
        return reports.costReport(actor.orgId(), scopedDept, from, to, page, size);
    }

    @GetMapping("/reports/repairers")
    public PageResponse<RepairerPerformanceRow> repairers(
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String scopedDept = authorizeReportAndResolveDepartment(departmentId);
        return reports.repairerReport(actor.orgId(), scopedDept, from, to, page, size);
    }

    private String authorizeReportAndResolveDepartment(String requestedDepartmentId) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        if (!isHead) {
            actor.requireAnyPermissionIn(REPORT_VIEW, actor.departmentId());
        }
        boolean orgWide = isHead || actor.owner()
            || REPORT_VIEW.stream().anyMatch(code -> actor.hasPermissionIn(code, null));
        if (orgWide) {
            return (requestedDepartmentId != null && !requestedDepartmentId.isBlank())
                ? requestedDepartmentId.trim() : null;
        }
        return actor.departmentId();
    }
}
