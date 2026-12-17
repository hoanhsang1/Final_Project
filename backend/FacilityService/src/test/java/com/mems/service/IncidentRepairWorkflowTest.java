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

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@JdbcTest
class IncidentRepairWorkflowTest {
    @Autowired
    private JdbcTemplate jdbc;

    private FacilityService facility;
    private OutboxEventRepository outbox;
    private PeopleFacilityClient people;
    private ScheduleFacilityClient schedules;
    private IncidentWorkflowService incidents;
    private RepairWorkflowService repairs;
    private StockService stock;
    private StockIssueService stockIssues;

    private String roomId;
    private String pcId;

    @BeforeEach
    void setUp() {
        outbox = mock(OutboxEventRepository.class);
        people = mock(PeopleFacilityClient.class);
        schedules = mock(ScheduleFacilityClient.class);
        when(people.userNames(anyString(), anyCollection())).thenReturn(Map.of(
            "reporter-1", "Người Báo",
            "tech-a", "Kỹ Thuật A",
            "tech-b", "Kỹ Thuật B"
        ));
        IncidentEventLogger logger = new IncidentEventLogger(jdbc, new ObjectMapper());
        facility = new FacilityService(jdbc, outbox);
        incidents = new IncidentWorkflowService(jdbc, outbox, people, schedules, logger, null);
        repairs = new RepairWorkflowService(jdbc, outbox, people, logger, null);
        stock = new StockService(jdbc);
        stockIssues = new StockIssueService(jdbc, repairs, people, logger, null);

        roomId = facility.createRoom("org-1", "dept-1",
            new RoomRequest("LAB-1", "Phòng máy 1", "A", "2", 40, "computer_room", "active")).id();
        pcId = facility.createEquipment("org-1", "dept-1",
            new EquipmentRequest("PC-01", "Máy trạm 01", "computer", roomId, "in_use", null, "SN-PC-01")).id();
    }

    @Test
    @DisplayName("Báo sự cố tự giao người rảnh ít việc nhất, loại giáo viên đang dạy")
    void reportAutoAssignsLeastLoadedExcludingBusyTeachers() {
        when(people.repairers("org-1", "dept-1")).thenReturn(List.of(
            new RepairerCandidate("teacher-busy", "GV Bận", "dept-1", true),
            new RepairerCandidate("tech-b", "Kỹ Thuật B", "dept-1", false),
            new RepairerCandidate("tech-a", "Kỹ Thuật A", "dept-1", false)
        ));
        when(schedules.busyTeacherIds(eq("org-1"), any(Instant.class), eq(List.of("teacher-busy"))))
            .thenReturn(Set.of("teacher-busy"));

        // tech-b có 1 việc đang mở; tech-a có 0 việc -> chọn tech-a
        String pc2 = facility.createEquipment("org-1", "dept-1",
            new EquipmentRequest("PC-02", "Máy 02", "computer", roomId, "in_use", null, "SN-PC-02")).id();
        jdbc.update("""
            INSERT INTO incident_report(id, org_id, equipment_id, reported_by, description, status, assigned_to, created_at, updated_at)
            VALUES ('old-1','org-1',?,'reporter-1','Hỏng cũ','assigned','tech-b', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            """, pc2);

        IncidentListItemResponse created = incidents.reportIncident("org-1", "reporter-1",
            new OrgIncidentRequest(pcId, "Không lên màn hình"));

        assertThat(created.status()).isEqualTo("assigned");
        assertThat(created.assignedTo()).isEqualTo("tech-a");
        assertThat(created.equipmentStatus()).isEqualTo("broken");
        verify(people).notify(eq("org-1"), eq(List.of("tech-a")),
            eq("FACILITY_INCIDENT_ASSIGNED"), anyString(), anyString(), eq("FACILITY_INCIDENT"), eq(created.id()));
    }

    @Test
    @DisplayName("Lỗi PeopleService/không có người sửa -> giữ sự cố open, máy broken, thông báo Trưởng phòng")
    void fallbackToOpenAndNotifyHeadWhenAutoAssignFails() {
        when(people.repairers("org-1", "dept-1")).thenThrow(new RuntimeException("People down"));

        IncidentListItemResponse created = incidents.reportIncident("org-1", "reporter-1",
            new OrgIncidentRequest(pcId, "Mất nguồn"));

        assertThat(created.status()).isEqualTo("open");
        assertThat(created.assignedTo()).isNull();
        assertThat(created.equipmentStatus()).isEqualTo("broken");
        verify(people).notifyFacilityHeads(eq("org-1"), eq("FACILITY_INCIDENT_UNASSIGNED"),
            anyString(), anyString(), eq("FACILITY_INCIDENT"), eq(created.id()));
    }

    @Test
    @DisplayName("Trưởng phòng giao tay sự cố open; chỉ đúng người được giao mới bắt đầu và hoàn tất kèm thay linh kiện")
    void manualAssignStartAndCompleteWithReplacement() {
        when(people.repairers("org-1", "dept-1")).thenReturn(List.of());
        IncidentListItemResponse inc = incidents.reportIncident("org-1", "reporter-1",
            new OrgIncidentRequest(pcId, "Hỏng RAM"));
        assertThat(inc.status()).isEqualTo("open");

        when(people.repairers("org-1", "dept-1")).thenReturn(List.of(
            new RepairerCandidate("tech-a", "Kỹ Thuật A", "dept-1", false)
        ));
        IncidentListItemResponse assigned = incidents.manualAssign("org-1", "head-1", inc.id(),
            new ManualAssignRequest("tech-a"));
        assertThat(assigned.status()).isEqualTo("assigned");
        assertThat(assigned.assignedTo()).isEqualTo("tech-a");

        // Người khác không bắt đầu được
        assertThatThrownBy(() -> repairs.startRepair("org-1", "tech-b", inc.id()))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("NOT_ASSIGNED_REPAIRER"));

        RepairDetailResponse started = repairs.startRepair("org-1", "tech-a", inc.id());
        assertThat(started.incidentStatus()).isEqualTo("in_progress");

        // Gắn linh kiện cũ trên máy + nhập linh kiện mới vào kho và duyệt xuất cho phiếu
        ComponentResponse oldRam = facility.registerComponent("org-1", "dept-1", pcId,
            new ComponentRegistrationRequest(null, "RAM", "Corsair", "8GB", "RAM-OLD-1"), "head-1");
        stock.importComponents("org-1", "head-1",
            List.of(new ImportComponentItem("RAM", "Kingston", "16GB", "RAM-NEW-1")));
        String newRamId = stock.listComponents("org-1", "IN_STOCK", "RAM", "RAM-NEW-1").get(0).id();

        StockItemResponse paste = stock.createItem("org-1",
            new StockItemRequest("KEO-TN", "Keo tản nhiệt", "Vật tư", null, null, "tuýp", 1));
        stock.importItem("org-1", paste.id(), 5, "Nhập đầu kỳ", "head-1");

        StockIssueRequestResponse req = stockIssues.createIssueRequest("org-1", "tech-a",
            new CreateStockIssueRequest(inc.id(), "Thay RAM và tra keo", List.of(
                new StockIssueItemInput(newRamId, null, null),
                new StockIssueItemInput(null, paste.id(), 2)
            )));
        stockIssues.approveIssueRequest("org-1", "head-1", req.id(), "OK");

        RepairDetailResponse completed = repairs.completeRepair("org-1", "tech-a", inc.id(),
            new RepairCompleteRequest("Đã thay RAM mới và tra keo",
                List.of(new RepairReplacementInput(oldRam.id(), newRamId, "FAULTY_STOCK")),
                List.of(new RepairStockUsageInput(paste.id(), 1))));

        assertThat(completed.incidentStatus()).isEqualTo("resolved");
        assertThat(completed.result()).isEqualTo("REPAIRED");
        assertThat(completed.equipmentStatus()).isEqualTo("in_use");
        assertThat(completed.installedComponents()).extracting(ComponentResponse::serialNumber)
            .containsExactly("RAM-NEW-1");
        assertThat(stock.listComponents("org-1", "FAULTY_STOCK", null, null))
            .extracting(ComponentResponse::serialNumber).containsExactly("RAM-OLD-1");
        assertThat(stock.listItems("org-1").get(0).quantityOnHand()).isEqualTo(3);

        ComputerDetailResponse computerDetail = facility.getComputer("org-1", "dept-1", pcId);
        assertThat(computerDetail.repairHistory()).hasSize(1);
        assertThat(computerDetail.repairHistory().get(0).replacements()).hasSize(1);
    }

    @Test
    @DisplayName("Đánh dấu không sửa được -> incident unresolved, máy out_of_service, thông báo Trưởng phòng")
    void markUnrepairableSetsOutOfServiceAndNotifiesHead() {
        when(people.repairers("org-1", "dept-1")).thenReturn(List.of(
            new RepairerCandidate("tech-a", "Kỹ Thuật A", "dept-1", false)
        ));
        IncidentListItemResponse inc = incidents.reportIncident("org-1", "reporter-1",
            new OrgIncidentRequest(pcId, "Cháy mainboard"));
        repairs.startRepair("org-1", "tech-a", inc.id());

        RepairDetailResponse res = repairs.markUnrepairable("org-1", "tech-a", inc.id(),
            new UnrepairableRequest("Chập nguồn mainboard, cần gửi hãng"));

        assertThat(res.incidentStatus()).isEqualTo("unresolved");
        assertThat(res.result()).isEqualTo("UNREPAIRABLE");
        assertThat(res.equipmentStatus()).isEqualTo("out_of_service");
        assertThat(facility.internalRoom("org-1", roomId).brokenEquipmentCount()).isEqualTo(1);
        verify(people).notifyFacilityHeads(eq("org-1"), eq("FACILITY_EQUIPMENT_OUT_OF_SERVICE"),
            anyString(), contains("Chập nguồn mainboard"), eq("FACILITY_INCIDENT"), eq(inc.id()));

        // Người ngoài tổ chức không đọc được sự cố
        assertThatThrownBy(() -> incidents.getIncidentDetail("org-2", "other", null, true, inc.id(), repairs))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("ISSUE_NOT_FOUND"));
    }
}
