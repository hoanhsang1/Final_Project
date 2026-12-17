package com.mems.controller;

import com.mems.dto.*;
import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.RepairCostService;
import com.mems.service.RepairWorkflowService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

/** API sửa chữa máy tính và chi phí sửa chữa. */
@RestController
@RequestMapping("/facility")
@PreAuthorize("isAuthenticated()")
public class FacilityRepairController {
    private static final String MODULE = "FACILITY_MANAGEMENT";
    private static final Set<String> REPAIR_VIEW = Set.of(
        "facility.computer.repair", "facility.repair.approve_cost", "facility.manage");

    private final RepairWorkflowService repairs;
    private final RepairCostService costs;
    private final Actor actor;
    private final OrganizationModuleGuard modules;
    private final FacilityHeadGuard heads;

    public FacilityRepairController(RepairWorkflowService repairs, RepairCostService costs,
                                    Actor actor, OrganizationModuleGuard modules, FacilityHeadGuard heads) {
        this.repairs = repairs;
        this.costs = costs;
        this.actor = actor;
        this.modules = modules;
        this.heads = heads;
    }

    @GetMapping("/repairs/my")
    public List<RepairTaskResponse> myRepairs(@RequestParam(required = false) String status) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return repairs.myRepairs(orgId, actor.userId(), status);
    }

    @GetMapping("/repairs/{incidentId}")
    public RepairDetailResponse detail(@PathVariable String incidentId) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        if (!isHead) {
            actor.requireAnyPermissionIn(REPAIR_VIEW, actor.departmentId());
        }
        boolean orgWide = isHead || actor.owner()
            || REPAIR_VIEW.stream().anyMatch(code -> actor.hasPermissionIn(code, null));
        return repairs.getRepairDetail(orgId, actor.userId(), actor.departmentId(), orgWide, incidentId);
    }

    @PostMapping("/repairs/{incidentId}/start")
    public RepairDetailResponse start(@PathVariable String incidentId) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return repairs.startRepair(orgId, actor.userId(), incidentId);
    }

    @PostMapping("/repairs/{incidentId}/complete")
    public RepairDetailResponse complete(@PathVariable String incidentId,
                                         @Valid @RequestBody RepairCompleteRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return repairs.completeRepair(orgId, actor.userId(), incidentId, request);
    }

    @PostMapping("/repairs/{incidentId}/unrepairable")
    public RepairDetailResponse unrepairable(@PathVariable String incidentId,
                                             @Valid @RequestBody UnrepairableRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return repairs.markUnrepairable(orgId, actor.userId(), incidentId, request);
    }

    @PostMapping("/repairs/{incidentId}/costs")
    public ResponseEntity<RepairCostResponse> declareCost(@PathVariable String incidentId,
                                                          @Valid @RequestBody RepairCostRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(costs.declareCost(orgId, actor.userId(), incidentId, request));
    }

    @GetMapping("/repair-costs")
    public List<RepairCostResponse> listCosts(@RequestParam(required = false) String status,
                                              @RequestParam(required = false) String incidentId) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        if (!isHead) {
            actor.requireAnyPermissionIn(REPAIR_VIEW, actor.departmentId());
        }
        boolean orgWide = isHead || actor.owner()
            || REPAIR_VIEW.stream().anyMatch(code -> actor.hasPermissionIn(code, null));
        return costs.listCosts(orgId, actor.userId(), actor.departmentId(), orgWide, status, incidentId);
    }

    @PostMapping("/repair-costs/{id}/approve")
    public RepairCostResponse approveCost(@PathVariable String id,
                                          @RequestBody(required = false) DecisionNoteRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.approve_cost", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return costs.decideCost(orgId, actor.userId(), id, true, request == null ? null : request.note());
    }

    @PostMapping("/repair-costs/{id}/reject")
    public RepairCostResponse rejectCost(@PathVariable String id,
                                         @RequestBody(required = false) DecisionNoteRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requirePermissionIn("facility.repair.approve_cost", actor.departmentId());
        heads.requireFacilityHead(orgId);
        return costs.decideCost(orgId, actor.userId(), id, false, request == null ? null : request.note());
    }
}
