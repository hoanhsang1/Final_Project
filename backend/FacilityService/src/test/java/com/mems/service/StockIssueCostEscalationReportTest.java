package com.mems.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.outbox.OutboxEventRepository;
import com.mems.security.PeopleFacilityClient;
import com.mems.security.PeopleFacilityClient.RepairerCandidate;
import com.mems.security.ScheduleFacilityClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@JdbcTest
class StockIssueCostEscalationReportTest {
    @Autowired
    private JdbcTemplate jdbc;

    private FacilityService facility;
    private PeopleFacilityClient people;
    private IncidentWorkflowService incidents;
    private RepairWorkflowService repairs;
    private StockService stock;
    private StockIssueService stockIssues;
    private RepairCostService costs;
    private EscalationService escalation;
    private FacilityReportService reports;

    private String roomId;
    private String pcId;
    private String incidentId;

    @BeforeEach
    void setUp() {
        OutboxEventRepository outbox = mock(OutboxEventRepository.class);
        people = mock(PeopleFacilityClient.class);
        ScheduleFacilityClient schedules = mock(ScheduleFacilityClient.class);
        when(people.repairers("org-1", "dept-1")).thenReturn(List.of(
            new RepairerCandidate("tech-1", "Thợ Sửa 1", "dept-1", false)
        ));
        when(people.userNames(anyString(), anyCollection())).thenReturn(Map.of(
            "tech-1", "Thợ Sửa 1",
            "head-1", "Trưởng Phòng CSVC"
        ));

        IncidentEventLogger logger = new IncidentEventLogger(jdbc, new ObjectMapper());
        facility = new FacilityService(jdbc, outbox);
        incidents = new IncidentWorkflowService(jdbc, outbox, people, schedules, logger, null);
        repairs = new RepairWorkflowService(jdbc, outbox, people, logger, null);
        stock = new StockService(jdbc);
        stockIssues = new StockIssueService(jdbc, repairs, people, logger, null);
        costs = new RepairCostService(jdbc, repairs, people, logger, null);
        escalation = new EscalationService(jdbc, people, logger);
        reports = new FacilityReportService(jdbc, people);

        roomId = facility.createRoom("org-1", "dept-1",
            new RoomRequest("PM-1", "Phòng máy A", "B", "1", 30, "computer_room", "active")).id();
        pcId = facility.createEquipment("org-1", "dept-1",
            new EquipmentRequest("PC-100", "Máy 100", "computer", roomId, "in_use", null, "SN-100")).id();
        incidentId = incidents.reportIncident("org-1", "student-1",
            new OrgIncidentRequest(pcId, "Không nhận ổ cứng")).id();
    }

    @Test
    @DisplayName("Yêu cầu xuất kho: từ chối giữ nguyên tồn, duyệt mới trừ tồn và không xuất vượt tồn")
    void stockIssueApproveRejectAndReturnFlow() {
        StockItemResponse cable = stock.createItem("org-1",
            new StockItemRequest("CAP-SATA", "Cáp SATA", "Cáp", null, null, "sợi", 2));
        stock.importItem("org-1", cable.id(), 3, "Nhập lô 1", "head-1");

        StockIssueRequestResponse reqReject = stockIssues.createIssueRequest("org-1", "tech-1",
            new CreateStockIssueRequest(incidentId, "Xin 2 sợi", List.of(new StockIssueItemInput(null, cable.id(), 2))));
        StockIssueRequestResponse rejected = stockIssues.rejectIssueRequest("org-1", "head-1", reqReject.id(), "Chưa cần");
        assertThat(rejected.status()).isEqualTo("REJECTED");
        assertThat(stock.listItems("org-1").get(0).quantityOnHand()).isEqualTo(3);

        StockIssueRequestResponse reqOver = stockIssues.createIssueRequest("org-1", "tech-1",
            new CreateStockIssueRequest(incidentId, "Xin 5 sợi", List.of(new StockIssueItemInput(null, cable.id(), 5))));
        assertThatThrownBy(() -> stockIssues.approveIssueRequest("org-1", "head-1", reqOver.id(), null))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("INSUFFICIENT_STOCK"));

        StockIssueRequestResponse reqOk = stockIssues.createIssueRequest("org-1", "tech-1",
            new CreateStockIssueRequest(incidentId, "Xin 2 sợi", List.of(new StockIssueItemInput(null, cable.id(), 2))));
        StockIssueRequestResponse approved = stockIssues.approveIssueRequest("org-1", "head-1", reqOk.id(), "Duyệt");
        assertThat(approved.status()).isEqualTo("APPROVED");
        assertThat(stock.listItems("org-1").get(0).quantityOnHand()).isEqualTo(1);

        // Hoàn trả 1 sợi chưa dùng hết về kho
        stockIssues.returnToStock("org-1", "head-1",
            new StockReturnRequest(null, cable.id(), 1, approved.repairId(), "Trả thừa 1 sợi"));
        assertThat(stock.listItems("org-1").get(0).quantityOnHand()).isEqualTo(2);
    }

    @Test
    @DisplayName("Chi phí sửa chữa: chặn tự duyệt, báo cáo chỉ cộng chi phí APPROVED")
    void costDeclarationSelfApprovalBlockedAndReportCountsApprovedOnly() {
        RepairCostResponse c1 = costs.declareCost("org-1", "tech-1", incidentId,
            new RepairCostRequest("PURCHASED_PART", "Mua SSD ngoài", new BigDecimal("850000")));
        RepairCostResponse c2 = costs.declareCost("org-1", "tech-1", incidentId,
            new RepairCostRequest("EXTERNAL_REPAIR", "Gửi sửa nguồn", new BigDecimal("300000")));

        assertThatThrownBy(() -> costs.decideCost("org-1", "tech-1", c1.id(), true, "Tự duyệt"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("SELF_APPROVAL_NOT_ALLOWED"));

        costs.decideCost("org-1", "head-1", c1.id(), true, "Hợp lệ");
        costs.decideCost("org-1", "head-1", c2.id(), false, "Không có hoá đơn");

        ApprovedCostReportResponse costReport = reports.costReport("org-1", null, null, null, 0, 20);
        assertThat(costReport.totalApprovedCost()).isEqualByComparingTo("850000.00");
        assertThat(costReport.items().content()).hasSize(1);
    }

    @Test
    @DisplayName("Leo thang gửi đúng Trưởng phòng CSVC, không gửi trùng và dừng khi đã bắt đầu sửa")
    void escalationNotifiesHeadWithoutDuplicatesAndStopsOnStart() {
        Instant assignedAt = Instant.now().minus(90, ChronoUnit.MINUTES);
        jdbc.update("UPDATE incident_report SET assigned_at=? WHERE id=?", Timestamp.from(assignedAt), incidentId);

        int firstRun = escalation.processDueEscalations(Instant.now());
        assertThat(firstRun).isEqualTo(1);
        int secondRunSameWindow = escalation.processDueEscalations(Instant.now());
        assertThat(secondRunSameWindow).isEqualTo(0);

        // Nâng cấp lên level 2 ở mốc >= 240 phút
        escalation.processDueEscalations(assignedAt.plus(250, ChronoUnit.MINUTES));
        Integer level = jdbc.queryForObject("SELECT escalation_level FROM incident_report WHERE id=?",
            Integer.class, incidentId);
        assertThat(level).isEqualTo(2);

        verify(people, times(2)).notifyFacilityHeads(eq("org-1"), eq("FACILITY_INCIDENT_ESCALATED"),
            anyString(), anyString(), eq("FACILITY_INCIDENT"), eq(incidentId));
        verify(people, never()).notify(eq("org-1"), eq(List.of("tech-1")),
            eq("FACILITY_INCIDENT_ESCALATED"), anyString(), anyString(), anyString(), anyString());

        // Bắt đầu sửa -> không còn leo thang thêm dù quá hạn
        escalation.updateRules("org-1", new EscalationSettingsUpdateRequest(List.of(
            new EscalationRuleDto(1, 60, true),
            new EscalationRuleDto(2, 240, true),
            new EscalationRuleDto(3, 300, true)
        )));
        repairs.startRepair("org-1", "tech-1", incidentId);
        assertThat(escalation.processDueEscalations(assignedAt.plus(400, ChronoUnit.MINUTES))).isEqualTo(0);
    }

    @Test
    @DisplayName("Báo cáo tổng quan và hiệu suất người sửa phản ánh đúng dữ liệu theo org")
    void reportsAggregateOverviewAndRepairerMetrics() {
        FacilityReportOverviewResponse overview = reports.overview("org-1", null, null, null);
        assertThat(overview.totalComputers()).isEqualTo(1);
        assertThat(overview.brokenComputers()).isEqualTo(1);
        assertThat(overview.incidentsByStatus().get("assigned")).isEqualTo(1L);

        PageResponse<RepairerPerformanceRow> repairers = reports.repairerReport("org-1", null, null, null, 0, 20);
        assertThat(repairers.content()).hasSize(1);
        assertThat(repairers.content().get(0).userId()).isEqualTo("tech-1");
        assertThat(repairers.content().get(0).assignedCount()).isEqualTo(1);

        // Org khác không thấy dữ liệu của org-1
        assertThat(reports.overview("org-2", null, null, null).totalComputers()).isEqualTo(0);
    }
}
