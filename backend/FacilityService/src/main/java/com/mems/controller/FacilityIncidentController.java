package com.mems.controller;

import com.mems.dto.*;
import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import com.mems.security.OrganizationModuleGuard;
import com.mems.security.PeopleFacilityClient.RepairerCandidate;
import com.mems.service.IncidentWorkflowService;
import com.mems.service.RepairWorkflowService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

/** API sự cố cấp tổ chức: báo sự cố (mọi tài khoản), danh sách theo phạm vi, giao việc thủ công. */
@RestController
@RequestMapping("/facility")
@PreAuthorize("isAuthenticated()")
public class FacilityIncidentController {
    private static final String MODULE = "FACILITY_MANAGEMENT";
    private static final Set<String> INCIDENT_VIEW = Set.of(
        "facility.computer.repair", "facility.computer.manage", "facility.repair.assign",
        "facility.issue.resolve", "facility.view", "facility.manage", "facility.report.view");

    private final IncidentWorkflowService incidents;
    private final RepairWorkflowService repairs;
    private final Actor actor;
    private final OrganizationModuleGuard modules;
    private final FacilityHeadGuard heads;

    public FacilityIncidentController(IncidentWorkflowService incidents, RepairWorkflowService repairs,
                                      Actor actor, OrganizationModuleGuard modules, FacilityHeadGuard heads) {
        this.incidents = incidents;
        this.repairs = repairs;
        this.actor = actor;
        this.modules = modules;
        this.heads = heads;
    }

    @GetMapping("/rooms/reportable")
    public List<ReportableRoomResponse> reportableRooms() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        return incidents.listReportableRooms(actor.orgId());
    }

    @GetMapping("/rooms/{roomId}/computers/reportable")
    public List<ReportableComputerResponse> reportableComputers(@PathVariable String roomId) {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        return incidents.listReportableComputers(actor.orgId(), roomId);
    }

    @PostMapping("/incidents")
    public ResponseEntity<IncidentListItemResponse> report(@Valid @RequestBody OrgIncidentRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(incidents.reportIncident(orgId, actor.userId(), request));
    }

    @GetMapping("/incidents/my-reports")
    public PageResponse<IncidentListItemResponse> myReports(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        return incidents.listIncidents(orgId, actor.userId(), actor.departmentId(), false,
            status, null, null, false, false, true, null, page, size);
    }

    @GetMapping("/incidents")
    public PageResponse<IncidentListItemResponse> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String roomId,
            @RequestParam(required = false) String departmentId,
            @RequestParam(defaultValue = "false") boolean unassignedOnly,
            @RequestParam(defaultValue = "false") boolean escalatedOnly,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        if (!isHead) {
            actor.requireAnyPermissionIn(INCIDENT_VIEW, actor.departmentId());
        }
        boolean orgWide = isHead || hasOrgWideView();
        return incidents.listIncidents(orgId, actor.userId(), actor.departmentId(), orgWide,
            status, roomId, departmentId, unassignedOnly, escalatedOnly, false, q, page, size);
    }

    @GetMapping("/incidents/{id}")
    public IncidentDetailResponse detail(@PathVariable String id) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        boolean orgWide = isHead || hasOrgWideView();
        boolean permittedInDept = isHead || actor.hasAnyPermissionIn(INCIDENT_VIEW, actor.departmentId());
        // Nếu chưa có quyền chung vẫn xem được nếu là người báo hoặc người được giao (kiểm trong service).
        return incidents.getIncidentDetail(orgId, actor.userId(),
            permittedInDept ? actor.departmentId() : null, orgWide, id, repairs);
    }

    @GetMapping("/repairers")
    public List<RepairerCandidate> repairers(@RequestParam(required = false) String departmentId) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.assign", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return incidents.eligibleRepairers(orgId, departmentId);
    }

    @PostMapping("/incidents/{id}/assign")
    public IncidentListItemResponse assign(@PathVariable String id,
                                           @Valid @RequestBody ManualAssignRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.assign", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return incidents.manualAssign(orgId, actor.userId(), id, request);
    }

    private boolean hasOrgWideView() {
        return actor.owner() || INCIDENT_VIEW.stream().anyMatch(code -> actor.hasPermissionIn(code, null));
    }
}
