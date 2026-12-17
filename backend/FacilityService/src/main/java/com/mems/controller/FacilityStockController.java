package com.mems.controller;

import com.mems.dto.*;
import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.StockIssueService;
import com.mems.service.StockService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Kho dùng chung: xem cho người có quyền, nhập kho và quản lý danh mục cho Trưởng phòng CSVC. */
@RestController
@RequestMapping("/facility/stock")
@PreAuthorize("isAuthenticated()")
public class FacilityStockController {
    private static final String MODULE = "FACILITY_MANAGEMENT";
    private static final Set<String> STOCK_VIEW = Set.of(
        "facility.stock.view", "facility.manage");
    private static final Set<String> STOCK_REQUEST_VIEW = Set.of(
        "facility.stock.view", "facility.stock.manage", "facility.computer.repair", "facility.manage");

    private final StockService stock;
    private final StockIssueService issues;
    private final Actor actor;
    private final OrganizationModuleGuard modules;
    private final FacilityHeadGuard heads;

    public FacilityStockController(StockService stock, StockIssueService issues, Actor actor,
                                   OrganizationModuleGuard modules, FacilityHeadGuard heads) {
        this.stock = stock;
        this.issues = issues;
        this.actor = actor;
        this.modules = modules;
        this.heads = heads;
    }

    @GetMapping("/components")
    public List<ComponentResponse> components(@RequestParam(required = false) String status,
                                              @RequestParam(required = false) String type,
                                              @RequestParam(required = false) String q) {
        authorizeCatalogRead();
        return stock.listComponents(actor.orgId(), status, type, q);
    }

    @GetMapping("/items")
    public List<StockItemResponse> items() {
        authorizeCatalogRead();
        return stock.listItems(actor.orgId());
    }

    @PostMapping("/items")
    public ResponseEntity<StockItemResponse> createItem(@Valid @RequestBody StockItemRequest request) {
        authorizeManage();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(stock.createItem(actor.orgId(), request));
    }

    @PutMapping("/items/{itemId}")
    public StockItemResponse updateItem(@PathVariable String itemId,
                                        @Valid @RequestBody StockItemRequest request) {
        authorizeManage();
        return stock.updateItem(actor.orgId(), itemId, request);
    }

    @PostMapping("/components/import")
    public Map<String, Integer> importComponents(@Valid @RequestBody ComponentImportRequest request) {
        authorizeManage();
        int created = stock.importComponents(actor.orgId(), actor.userId(), request.items());
        return Map.of("created", created);
    }

    @PostMapping("/items/{itemId}/import")
    public StockItemResponse importItem(@PathVariable String itemId,
                                        @Valid @RequestBody StockItemImportRequest request) {
        authorizeManage();
        return stock.importItem(actor.orgId(), itemId, request.quantity(), request.note(), actor.userId());
    }

    @GetMapping("/summary")
    public StockSummaryResponse summary() {
        authorizeRead();
        return stock.summary(actor.orgId());
    }

    @GetMapping("/movements")
    public PageResponse<StockMovementResponse> movements(
            @RequestParam(required = false) String componentId,
            @RequestParam(required = false) String stockItemId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        authorizeRead();
        return stock.movements(actor.orgId(), componentId, stockItemId, from, to, page, size);
    }

    @GetMapping("/issue-requests")
    public List<StockIssueRequestResponse> listIssueRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String incidentId,
            @RequestParam(defaultValue = "false") boolean mineOnly) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, MODULE);
        boolean isHead = heads.isFacilityHead(orgId);
        if (!isHead) {
            actor.requireAnyPermissionIn(STOCK_REQUEST_VIEW, actor.departmentId());
        }
        boolean orgWide = isHead || actor.owner()
            || STOCK_REQUEST_VIEW.stream().anyMatch(code -> actor.hasPermissionIn(code, null));
        return issues.listIssueRequests(orgId, actor.userId(), actor.departmentId(),
            orgWide, status, incidentId, mineOnly);
    }

    @PostMapping("/issue-requests")
    public ResponseEntity<StockIssueRequestResponse> createIssueRequest(
            @Valid @RequestBody CreateStockIssueRequest request) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(issues.createIssueRequest(orgId, actor.userId(), request));
    }

    @PostMapping("/issue-requests/{id}/approve")
    public StockIssueRequestResponse approveIssueRequest(@PathVariable String id,
                                                         @RequestBody(required = false) DecisionNoteRequest request) {
        authorizeManage();
        return issues.approveIssueRequest(actor.orgId(), actor.userId(), id, request == null ? null : request.note());
    }

    @PostMapping("/issue-requests/{id}/reject")
    public StockIssueRequestResponse rejectIssueRequest(@PathVariable String id,
                                                        @RequestBody(required = false) DecisionNoteRequest request) {
        authorizeManage();
        return issues.rejectIssueRequest(actor.orgId(), actor.userId(), id, request == null ? null : request.note());
    }

    @PostMapping("/issue-requests/{id}/cancel")
    public StockIssueRequestResponse cancelIssueRequest(@PathVariable String id) {
        String orgId = actor.orgId();
        modules.requireModuleForWrite(orgId, MODULE);
        actor.requireAnyPermissionIn(Set.of("facility.computer.repair", "facility.manage"), actor.departmentId());
        return issues.cancelIssueRequest(orgId, actor.userId(), id);
    }

    @PostMapping("/issue")
    public ResponseEntity<StockMovementResponse> directIssue(@Valid @RequestBody DirectStockIssueRequest request) {
        authorizeManage();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(issues.directIssue(actor.orgId(), actor.userId(), request));
    }

    @PostMapping("/return")
    public ResponseEntity<StockMovementResponse> returnToStock(@Valid @RequestBody StockReturnRequest request) {
        authorizeManage();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(issues.returnToStock(actor.orgId(), actor.userId(), request));
    }

    private void authorizeRead() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        if (heads.isFacilityHead(actor.orgId())) return;
        actor.requireAnyPermissionIn(STOCK_VIEW, actor.departmentId());
    }

    private void authorizeCatalogRead() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        if (heads.isFacilityHead(actor.orgId())) return;
        actor.requireAnyPermissionIn(STOCK_REQUEST_VIEW, actor.departmentId());
    }

    private void authorizeManage() {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn("facility.stock.manage", actor.departmentId());
        heads.requireFacilityHead(actor.orgId());
    }
}
