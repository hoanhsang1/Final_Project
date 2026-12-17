package com.mems.service;

import com.mems.client.FacilityClient;
import com.mems.client.PeopleClient;
import com.mems.controller.InternalFacilityScheduleController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.jdbc.core.JdbcTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@JdbcTest
class BusyTeachersQueryTest {
    @Autowired
    private JdbcTemplate jdbc;

    @MockBean
    private PeopleClient people;
    @MockBean
    private FacilityClient facility;

    private ScheduleService scheduleService;
    private InternalFacilityScheduleController controller;

    @BeforeEach
    void setUp() {
        scheduleService = new ScheduleService(jdbc, people, facility);
        controller = new InternalFacilityScheduleController(scheduleService);

        jdbc.update("""
            INSERT INTO `class`(id, org_id, code, name, subject, max_size, start_date, end_date, status)
            VALUES ('c1', 'org-1', 'C1', 'Lớp 1', 'Tin', 30, '2026-01-01', '2026-12-31', 'ongoing')
            """);
        jdbc.update("""
            INSERT INTO `class`(id, org_id, code, name, subject, max_size, start_date, end_date, status)
            VALUES ('c2', 'org-2', 'C2', 'Lớp 2', 'Tin', 30, '2026-01-01', '2026-12-31', 'ongoing')
            """);

        Instant start = Instant.parse("2026-12-11T08:00:00Z");
        Instant end = Instant.parse("2026-12-11T09:30:00Z");

        // t-busy: đang dạy (08:00..09:30)
        insertSession("s1", "c1", "t-busy", start, end, "scheduled", null);
        // t-cancelled: đã huỷ -> không bận
        insertSession("s2", "c1", "t-cancelled", start, end, "cancelled", null);
        // t-deleted: đã xoá mềm -> không bận
        insertSession("s3", "c1", "t-deleted", start, end, "scheduled", Instant.now());
        // t-other-org: org khác -> không bận trong org-1
        insertSession("s4", "c2", "t-other-org", start, end, "scheduled", null);
    }

    private void insertSession(String id, String classId, String teacherId,
                               Instant start, Instant end, String status, Instant deletedAt) {
        jdbc.update("""
            INSERT INTO session(id, class_id, department_id, teacher_id, start_time, end_time, status, deleted_at, created_at)
            VALUES (?, ?, 'dept-1', ?, ?, ?, ?, ?, ?)
            """, id, classId, teacherId, Timestamp.from(start), Timestamp.from(end),
            status, deletedAt == null ? null : Timestamp.from(deletedAt), Timestamp.from(Instant.now()));
    }

    @Test
    @DisplayName("Kiểm tra biên start_time <= at < end_time, bỏ qua buổi huỷ/xoá và org khác")
    void returnsOnlyBusyTeachersAtExactInstant() {
        List<String> candidates = List.of("t-busy", "t-cancelled", "t-deleted", "t-other-org", "t-free");

        // Đúng giờ bắt đầu: bận
        assertThat(scheduleService.busyTeacherIds("org-1", Instant.parse("2026-12-11T08:00:00Z"), candidates))
            .containsExactly("t-busy");

        // Giữa buổi: bận
        Map<String, List<String>> mid = controller.busyTeachers(
            new InternalFacilityScheduleController.BusyTeachersRequest(
                "org-1", Instant.parse("2026-12-11T08:45:00Z"), candidates));
        assertThat(mid.get("busyTeacherIds")).containsExactly("t-busy");

        // Đúng giờ kết thúc (end_time): không còn bận (nửa mở [start, end))
        assertThat(scheduleService.busyTeacherIds("org-1", Instant.parse("2026-12-11T09:30:00Z"), candidates))
            .isEmpty();
    }
}
