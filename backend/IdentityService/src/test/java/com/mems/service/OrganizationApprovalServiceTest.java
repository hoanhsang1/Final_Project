package com.mems.service;

import com.mems.client.PeopleNotificationClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrganizationApprovalServiceTest {

    @Mock
    private JdbcTemplate jdbc;

    @Mock
    private PeopleNotificationClient notificationClient;

    private OrganizationApprovalService service;

    @BeforeEach
    void setUp() {
        service = new OrganizationApprovalService(jdbc);
    }

    @Test
    @DisplayName("Duyệt tổ chức ghi audit kèm actor từ JWT")
    void approveRecordsActor() {
        when(jdbc.queryForList(contains("SELECT status"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("pending"));

        service.approve("org-1", "admin-1");

        Object[] audit = captureAudit();
        assertThat(audit[2]).isEqualTo("admin-1");
        assertThat(audit[3]).isEqualTo("ORG_APPROVED");
        assertThat(audit[6]).isNull();
    }

    @Test
    @DisplayName("Từ chối tổ chức ghi audit kèm actor và lý do")
    void rejectRecordsActorAndReason() {
        when(jdbc.queryForList(contains("SELECT status"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("pending"));

        service.reject("org-1", "admin-1", "Thiếu hồ sơ pháp lý");

        Object[] audit = captureAudit();
        assertThat(audit[2]).isEqualTo("admin-1");
        assertThat(audit[3]).isEqualTo("ORG_REJECTED");
        assertThat(audit[6].toString()).contains("Thiếu hồ sơ pháp lý");
    }

    @Test
    @DisplayName("Duyệt tổ chức gửi thông báo cho OWNER và fail-soft khi lỗi")
    void approveNotifiesOwnersFailSoft() {
        OrganizationApprovalService withNotify = new OrganizationApprovalService(jdbc, notificationClient);
        when(jdbc.queryForList(contains("SELECT status"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("pending"));
        when(jdbc.queryForList(contains("FROM account a"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("owner-1"));
        org.mockito.Mockito.doThrow(new RuntimeException("boom"))
            .when(notificationClient).notify(anyString(), anyString(), anyString(), anyString(), anyString(), anyString(), anyString());

        withNotify.approve("org-1", "admin-1");

        verify(notificationClient).notify(eq("org-1"), eq("owner-1"), eq("ORG_APPROVED"),
            anyString(), anyString(), eq("ORGANIZATION"), eq("org-1"));
    }

    @Test
    @DisplayName("Từ chối tổ chức gửi thông báo cho OWNER")
    void rejectNotifiesOwners() {
        OrganizationApprovalService withNotify = new OrganizationApprovalService(jdbc, notificationClient);
        when(jdbc.queryForList(contains("SELECT status"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("pending"));
        when(jdbc.queryForList(contains("FROM account a"), eq(String.class), eq("org-1")))
            .thenReturn(List.of("owner-1", "owner-2"));

        withNotify.reject("org-1", "admin-1", "Thiếu hồ sơ");

        verify(notificationClient).notify(eq("org-1"), eq("owner-1"), eq("ORG_REJECTED"),
            anyString(), contains("Thiếu hồ sơ"), eq("ORGANIZATION"), eq("org-1"));
        verify(notificationClient).notify(eq("org-1"), eq("owner-2"), eq("ORG_REJECTED"),
            anyString(), contains("Thiếu hồ sơ"), eq("ORGANIZATION"), eq("org-1"));
    }

    private Object[] captureAudit() {
        ArgumentCaptor<Object[]> args = ArgumentCaptor.forClass(Object[].class);
        verify(jdbc).update(startsWith("INSERT INTO audit_log"), args.capture());
        return args.getValue();
    }
}
