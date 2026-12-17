package com.mems.security;

import com.mems.controller.FacilityIncidentController;
import com.mems.controller.FacilityRepairController;
import com.mems.controller.FacilityReportController;
import com.mems.controller.FacilityStockController;
import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class FacilityControllerSecurityTest {
    private Actor actor;
    private OrganizationModuleGuard modules;
    private FacilityHeadGuard heads;
    private FacilityIncidentController incidentController;
    private FacilityStockController stockController;
    private FacilityRepairController repairController;
    private FacilityReportController reportController;

    @BeforeEach
    void setUp() {
        actor = mock(Actor.class);
        modules = mock(OrganizationModuleGuard.class);
        heads = mock(FacilityHeadGuard.class);
        when(actor.orgId()).thenReturn("org-1");
        when(actor.userId()).thenReturn("staff-1");
        when(actor.departmentId()).thenReturn("dept-1");
        doThrow(new AppException(com.mems.exception.ErrorCode.FACILITY_HEAD_REQUIRED))
            .when(heads).requireFacilityHead("org-1");

        incidentController = new FacilityIncidentController(
            mock(IncidentWorkflowService.class), mock(RepairWorkflowService.class),
            actor, modules, heads);
        stockController = new FacilityStockController(
            mock(StockService.class), mock(StockIssueService.class),
            actor, modules, heads);
        repairController = new FacilityRepairController(
            mock(RepairWorkflowService.class), mock(RepairCostService.class),
            actor, modules, heads);
        reportController = new FacilityReportController(
            mock(EscalationService.class), mock(FacilityReportService.class),
            actor, modules, heads);
    }

    @Test
    @DisplayName("Nhân viên thường không phải Trưởng phòng CSVC bị chặn khỏi mọi API quản trị Trưởng phòng")
    void nonFacilityHeadIsBlockedFromHeadOnlyEndpoints() {
        assertThatThrownBy(() -> incidentController.assign("inc-1", new ManualAssignRequest("tech-1")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FACILITY_HEAD_REQUIRED"));

        assertThatThrownBy(() -> stockController.approveIssueRequest("req-1", new DecisionNoteRequest("OK")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FACILITY_HEAD_REQUIRED"));

        assertThatThrownBy(() -> stockController.directIssue(
            new DirectStockIssueRequest(null, "item-1", 1, "A", "B", null)))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FACILITY_HEAD_REQUIRED"));

        assertThatThrownBy(() -> repairController.approveCost("cost-1", new DecisionNoteRequest("OK")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FACILITY_HEAD_REQUIRED"));

        assertThatThrownBy(() -> reportController.updateSettings(
            new EscalationSettingsUpdateRequest(List.of(new EscalationRuleDto(1, 30, true)))))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FACILITY_HEAD_REQUIRED"));
    }
}
