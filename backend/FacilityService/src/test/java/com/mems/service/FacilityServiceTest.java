package com.mems.service;

import com.mems.client.PeopleDirectoryClient;
import com.mems.client.ScheduleLookupClient;
import com.mems.dto.EquipmentHistoryResponse;
import com.mems.dto.EquipmentRequest;
import com.mems.dto.EquipmentResponse;
import com.mems.dto.FacilityAssigneeResponse;
import com.mems.dto.InternalRoomResponse;
import com.mems.dto.IssueReportRequest;
import com.mems.dto.IssueResponse;
import com.mems.dto.RoomRequest;
import com.mems.dto.RoomResponse;
import com.mems.exception.AppException;
import com.mems.outbox.OutboxEventRepository;
import com.mems.outbox.OutboxEventTypes;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@JdbcTest
class FacilityServiceTest {
    @Autowired
    private JdbcTemplate jdbc;

    private FacilityService service;
    private OutboxEventRepository outbox;
    private PeopleDirectoryClient people;
    private ScheduleLookupClient schedules;

    @BeforeEach
    void setUp() {
        outbox = mock(OutboxEventRepository.class);
        people = mock(PeopleDirectoryClient.class);
        schedules = mock(ScheduleLookupClient.class);
        when(people.names(anyString(), anyCollection())).thenReturn(Map.of());
        when(people.facilityResolvers(anyString(), anyString())).thenReturn(List.of());
        when(people.studentClasses(anyString(), anyString())).thenReturn(List.of());
        when(schedules.classRooms(anyString(), anyCollection())).thenReturn(List.of());
        service = new FacilityService(jdbc, outbox, people, schedules);
    }

    private RoomResponse room(String code) {
        return service.createRoom("org-1", "dept-1",
            new RoomRequest(code, "Phòng " + code, "A", "1", 40, "classroom", "active"));
    }

    @Test
    @DisplayName("Tạo phòng và chỉ thấy phòng của đúng org + phòng ban")
    void roomsAreScopedByOrganizationAndDepartment() {
        RoomResponse created = room("R1");
        service.createRoom("org-2", "dept-1",
            new RoomRequest("R2", "Phòng org khác", null, null, 30, "classroom", null));

        assertThat(service.listRooms("org-1", "dept-1"))
            .extracting(RoomResponse::code).containsExactly("R1");
        assertThat(created.status()).isEqualTo("active");
    }

    @Test
    @DisplayName("Xoá phòng còn thiết bị → ROOM_IN_USE")
    void deleteRoomRejectsActiveEquipment() {
        RoomResponse created = room("R1");
        service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));

        assertThatThrownBy(() -> service.deleteRoom("org-1", "dept-1", created.id()))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("ROOM_IN_USE"));
    }

    @Test
    @DisplayName("Báo sự cố đánh dấu thiết bị hỏng; xử lý đưa về in_use")
    void reportAndResolveIssueUpdatesEquipmentStatus() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));

        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Không lên nguồn", null));
        assertThat(issue.status()).isEqualTo("open");
        assertThat(jdbc.queryForObject("SELECT status FROM equipment WHERE id=?",
            String.class, equipment.id())).isEqualTo("broken");
        assertThat(service.internalRoom("org-1", created.id()).brokenEquipmentCount()).isEqualTo(1);

        IssueResponse resolved = service.resolveIssue("org-1", "dept-1", "user-1", issue.id());
        assertThat(resolved.status()).isEqualTo("resolved");
        assertThat(jdbc.queryForObject("SELECT status FROM equipment WHERE id=?",
            String.class, equipment.id())).isEqualTo("in_use");
    }

    @Test
    @DisplayName("FAC-01: xử lý sự cố khôi phục đúng trạng thái trước khi báo hỏng")
    void resolveRestoresPreviousEquipmentStatus() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_storage", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));

        service.resolveIssue("org-1", "dept-1", "user-1", issue.id());

        assertThat(jdbc.queryForObject("SELECT status FROM equipment WHERE id=?",
            String.class, equipment.id())).isEqualTo("in_storage");
    }

    @Test
    @DisplayName("FAC-01: còn sự cố khác đang mở thì thiết bị vẫn broken")
    void equipmentStaysBrokenWhileOtherIssuesOpen() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));
        IssueResponse first = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng 1", null));
        service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng 2", null));

        service.resolveIssue("org-1", "dept-1", "user-1", first.id());

        assertThat(jdbc.queryForObject("SELECT status FROM equipment WHERE id=?",
            String.class, equipment.id())).isEqualTo("broken");
    }

    @Test
    @DisplayName("SCH-04: báo sự cố phát FacilityIncidentOpened, không lộ mô tả/ảnh/người báo")
    void reportIssuePublishesOpenedEvent() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));

        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Không lên nguồn", "https://cdn/x.png"));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> payload = ArgumentCaptor.forClass(Map.class);
        verify(outbox).append(eq("org-1"), eq("FACILITY_INCIDENT"), eq(issue.id()), isNull(),
            eq(OutboxEventTypes.FACILITY_INCIDENT_OPENED), eq(1), anyString(), payload.capture());
        assertThat(payload.getValue())
            .containsEntry("incidentId", issue.id())
            .containsEntry("equipmentId", equipment.id())
            .containsEntry("equipmentName", "Máy chiếu")
            .containsEntry("roomId", created.id())
            .containsEntry("status", "open")
            .doesNotContainKeys("description", "photoUrl", "reportedBy");
    }

    @Test
    @DisplayName("SCH-04: xử lý sự cố phát FacilityIncidentResolved kèm phòng")
    void resolveIssuePublishesResolvedEvent() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));

        service.resolveIssue("org-1", "dept-1", "user-1", issue.id());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> payload = ArgumentCaptor.forClass(Map.class);
        verify(outbox).append(eq("org-1"), eq("FACILITY_INCIDENT"), eq(issue.id()), isNull(),
            eq(OutboxEventTypes.FACILITY_INCIDENT_RESOLVED), eq(1), anyString(), payload.capture());
        assertThat(payload.getValue())
            .containsEntry("incidentId", issue.id())
            .containsEntry("roomId", created.id())
            .containsEntry("status", "resolved")
            .containsKey("resolvedAt");
    }

    @Test
    @DisplayName("Không xử lý được sự cố của tổ chức khác")
    void cannotSeeIssuesFromAnotherOrganization() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));

        assertThatThrownBy(() -> service.resolveIssue("org-2", "dept-1", "user-2", issue.id()))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("ISSUE_NOT_FOUND"));
    }

    @Test
    @DisplayName("Sự cố đã xử lý không xử lý lại được")
    void resolveIsIdempotencyGuarded() {
        RoomResponse created = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", created.id(), "in_use", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));
        service.resolveIssue("org-1", "dept-1", "user-1", issue.id());

        assertThatThrownBy(() -> service.resolveIssue("org-1", "dept-1", "user-1", issue.id()))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("ISSUE_ALREADY_RESOLVED"));
    }

    @Test
    @DisplayName("API nội bộ trả roomType đúng cho phòng thường và phòng máy")
    void internalRoomsReturnRoomType() {
        RoomResponse normal = room("R1");
        RoomResponse computer = service.createRoom("org-1", "dept-1",
            new RoomRequest("R2", "Phòng máy 1", "A", "1", 30, "computer_room", "active"));

        assertThat(service.internalRoom("org-1", normal.id()).roomType()).isEqualTo("classroom");
        assertThat(service.internalRoom("org-1", computer.id()).roomType()).isEqualTo("computer_room");
    }

    @Test
    @DisplayName("API nội bộ không departmentId trả mọi phòng của org, không lẫn org khác")
    void internalRoomsWithoutDepartmentReturnsWholeOrg() {
        room("R1");
        service.createRoom("org-1", "dept-2",
            new RoomRequest("R2", "Phòng khoa 2", "A", "2", 40, "classroom", "active"));
        service.createRoom("org-2", "dept-1",
            new RoomRequest("R9", "Phòng org khác", null, null, 30, "classroom", "active"));

        assertThat(service.internalRooms("org-1", null))
            .extracting(InternalRoomResponse::code)
            .containsExactly("R1", "R2");
        assertThat(service.internalRooms("org-1", "dept-1"))
            .extracting(InternalRoomResponse::code)
            .containsExactly("R1");
    }

    @Test
    @DisplayName("Tìm/lọc thiết bị theo tên, mã, trạng thái và phòng")
    void filtersEquipment() {
        RoomResponse room = room("R1");
        EquipmentResponse projector = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));
        service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-2", "Quạt trần", "fan", room.id(), "broken", null));

        assertThat(service.listEquipment("org-1", "dept-1", "máy", null, null, false))
            .extracting(EquipmentResponse::assetCode).containsExactly("EQ-1");
        assertThat(service.listEquipment("org-1", "dept-1", "eq-2", null, null, false))
            .extracting(EquipmentResponse::name).containsExactly("Quạt trần");
        assertThat(service.listEquipment("org-1", "dept-1", null, "broken", null, false))
            .extracting(EquipmentResponse::assetCode).containsExactly("EQ-2");
        assertThat(service.listEquipment("org-1", "dept-1", null, null, room.id(), false))
            .extracting(EquipmentResponse::id).containsExactlyInAnyOrder(projector.id(),
                service.listEquipment("org-1", "dept-1", "eq-2", null, null, false).get(0).id());
    }

    @Test
    @DisplayName("Vô hiệu hoá ẩn thiết bị khỏi danh sách; includeDeleted + khôi phục hiện lại")
    void disableAndRestoreEquipment() {
        RoomResponse room = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));

        service.deleteEquipment("org-1", "dept-1", equipment.id());

        assertThat(service.listEquipment("org-1", "dept-1"))
            .extracting(EquipmentResponse::id).doesNotContain(equipment.id());
        assertThat(service.listEquipment("org-1", "dept-1", null, null, null, true))
            .extracting(EquipmentResponse::id).contains(equipment.id());

        EquipmentResponse restored = service.restoreEquipment("org-1", "dept-1", equipment.id(), "user-9");
        assertThat(restored.deletedAt()).isNull();
        assertThat(service.listEquipment("org-1", "dept-1"))
            .extracting(EquipmentResponse::id).contains(equipment.id());
    }

    @Test
    @DisplayName("Lịch sử trạng thái có người đổi, lý do tiếng Việt (kể cả dữ liệu cũ tiếng Anh)")
    void equipmentHistoryShowsVietnameseReasonAndChangedBy() {
        RoomResponse room = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));
        service.updateEquipment("org-1", "dept-1", equipment.id(),
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "maintenance", null),
            "user-9");
        jdbc.update("""
            INSERT INTO equipment_status_log(id,equipment_id,changed_by,old_status,new_status,reason,changed_at)
            VALUES ('log-old','%s','user-8','in_use','broken','Issue reported',CURRENT_TIMESTAMP)
            """.formatted(equipment.id()));
        when(people.names(eq("org-1"), anyCollection()))
            .thenReturn(Map.of("user-9", "Nguyễn Văn A", "user-8", "Trần Thị B"));

        List<EquipmentHistoryResponse> history =
            service.equipmentHistory("org-1", "dept-1", equipment.id());

        assertThat(history).hasSize(2);
        assertThat(history).extracting(EquipmentHistoryResponse::reason)
            .containsExactlyInAnyOrder("Cập nhật bởi quản lý cơ sở vật chất", "Báo sự cố");
        assertThat(history).extracting(EquipmentHistoryResponse::changedByName)
            .containsExactlyInAnyOrder("Nguyễn Văn A", "Trần Thị B");
    }

    @Test
    @DisplayName("Chỉ người được phân công hoặc quản lý CSVC mới bấm xử lý được")
    void onlyAssigneeOrManagerCanResolve() {
        RoomResponse room = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));
        when(people.facilityResolvers("org-1", "dept-1"))
            .thenReturn(List.of(new FacilityAssigneeResponse("user-2", "Người xử lý")));

        IssueResponse assigned = service.assignIssue("org-1", "dept-1", issue.id(), "user-2");
        assertThat(assigned.assignedTo()).isEqualTo("user-2");

        assertThatThrownBy(() -> service.resolveIssue("org-1", "dept-1", "user-3", issue.id(), false))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("NOT_ASSIGNED_TO_ISSUE"));

        IssueResponse resolved = service.resolveIssue("org-1", "dept-1", "user-2", issue.id(), false);
        assertThat(resolved.status()).isEqualTo("resolved");
        assertThat(resolved.resolvedBy()).isEqualTo("user-2");
    }

    @Test
    @DisplayName("Quản lý CSVC xử lý được sự cố đã phân công cho người khác")
    void managerCanResolveSomeoneElsesIssue() {
        RoomResponse room = room("R1");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));
        IssueResponse issue = service.reportIssue("org-1", "dept-1", "user-1",
            new IssueReportRequest(equipment.id(), "Hỏng", null));
        when(people.facilityResolvers("org-1", "dept-1"))
            .thenReturn(List.of(new FacilityAssigneeResponse("user-2", "Người xử lý")));
        service.assignIssue("org-1", "dept-1", issue.id(), "user-2");

        IssueResponse resolved = service.resolveIssue("org-1", "dept-1", "manager-9", issue.id(), true);
        assertThat(resolved.status()).isEqualTo("resolved");
        assertThat(resolved.resolvedBy()).isEqualTo("manager-9");
    }

    @Test
    @DisplayName("Học sinh chỉ thấy phòng/thiết bị của lớp mình và sự cố do mình báo")
    void studentSeesOnlyOwnClassRoomsAndIssues() {
        RoomResponse room = room("R1");
        RoomResponse otherRoom = room("R2");
        EquipmentResponse equipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-1", "Máy chiếu", "projector", room.id(), "in_use", null));
        EquipmentResponse otherEquipment = service.createEquipment("org-1", "dept-1",
            new EquipmentRequest("EQ-2", "Quạt", "fan", otherRoom.id(), "in_use", null));
        when(people.studentClasses("org-1", "student-1")).thenReturn(List.of("class-1"));
        when(schedules.classRooms("org-1", List.of("class-1"))).thenReturn(List.of(room.id()));

        assertThat(service.myRooms("org-1", "student-1"))
            .extracting(RoomResponse::id).containsExactly(room.id());
        assertThat(service.myEquipment("org-1", "student-1", null))
            .extracting(EquipmentResponse::id).containsExactly(equipment.id());
        assertThatThrownBy(() -> service.myEquipment("org-1", "student-1", otherRoom.id()))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("FORBIDDEN"));
        assertThatThrownBy(() -> service.reportMyIssue("org-1", "student-1",
            new IssueReportRequest(otherEquipment.id(), "Hỏng", null)))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("EQUIPMENT_NOT_FOUND"));

        IssueResponse issue = service.reportMyIssue("org-1", "student-1",
            new IssueReportRequest(equipment.id(), "Không lên nguồn", null));
        assertThat(service.myIssues("org-1", "student-1"))
            .extracting(IssueResponse::id).contains(issue.id());
        assertThat(service.myIssues("org-1", "student-2")).isEmpty();
    }
}
