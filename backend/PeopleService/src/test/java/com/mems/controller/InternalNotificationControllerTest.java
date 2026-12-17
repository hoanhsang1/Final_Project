package com.mems.controller;

import com.mems.dto.InternalNotificationRequest;
import com.mems.repository.NotificationRepository;
import com.mems.security.Actor;
import com.mems.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

@JdbcTest
class InternalNotificationControllerTest {
    @Autowired
    private JdbcTemplate jdbc;

    private InternalNotificationController controller;

    @BeforeEach
    void setUp() {
        NotificationService service = new NotificationService(mock(Actor.class), new NotificationRepository(jdbc));
        controller = new InternalNotificationController(service);
    }

    @Test
    @DisplayName("Lưu thông báo nội bộ cho danh sách người nhận, loại trùng và bỏ trống")
    void persistsInternalNotificationsForTargets() {
        Map<String, Integer> result = controller.send(new InternalNotificationRequest(
            "org-1",
            "head-1",
            List.of("head-1", "head-2", " "),
            "FACILITY_ESCALATION",
            "Cảnh báo leo thang sự cố",
            "Sự cố chưa được bắt đầu sửa",
            "FACILITY_INCIDENT",
            "inc-1"
        ));

        assertThat(result).containsEntry("sent", 2);
        List<String> users = jdbc.queryForList(
            "SELECT user_id FROM notification WHERE org_id=? ORDER BY user_id", String.class, "org-1");
        assertThat(users).containsExactly("head-1", "head-2");
    }
}
