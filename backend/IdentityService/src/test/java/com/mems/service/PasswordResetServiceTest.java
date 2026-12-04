package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private JdbcTemplate jdbc;

    @Mock
    private PasswordEncoder encoder;

    @Mock
    private PasswordResetNotifier notifier;

    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        service = new PasswordResetService(
            jdbc, encoder, notifier, new PasswordResetRateLimitService(), 30);
    }

    @Test
    @DisplayName("D-32: email không tồn tại vẫn kết thúc bình thường, không tạo token")
    void unknownEmailIsSilent() {
        when(jdbc.queryForList(contains("FROM account"), eq(String.class), anyString()))
            .thenReturn(List.of());

        assertThatCode(() -> service.request("nobody@example.com", "203.0.113.5"))
            .doesNotThrowAnyException();

        verify(jdbc, never()).update(startsWith("INSERT INTO password_reset_token"), any(), any(), any(), any());
        verifyNoInteractions(notifier);
    }

    @Test
    @DisplayName("D-32: tạo token một lần, chỉ lưu SHA-256 (64 ký tự hex)")
    void knownEmailCreatesHashedToken() {
        when(jdbc.queryForList(contains("FROM account"), eq(String.class), anyString()))
            .thenReturn(List.of("acc-1"));

        service.request("a@example.com", "203.0.113.5");

        verify(jdbc).update(startsWith("UPDATE password_reset_token SET used_at"), any(), eq("acc-1"));

        ArgumentCaptor<Object> hash = ArgumentCaptor.forClass(Object.class);
        verify(jdbc).update(startsWith("INSERT INTO password_reset_token"), any(), hash.capture(), any(), any());
        assertThat((String) hash.getValue()).hasSize(64).matches("[0-9a-f]{64}");

        verify(notifier).deliver(eq("a@example.com"), anyString(), any());
    }

    @Test
    @DisplayName("D-32: quá nhiều yêu cầu trong 15 phút → 429")
    void rateLimited() {
        when(jdbc.queryForList(contains("FROM account"), eq(String.class), anyString()))
            .thenReturn(List.of());

        for (int i = 0; i < PasswordResetRateLimitService.MAX_REQUESTS; i++) {
            service.request("a@example.com", "203.0.113.5");
        }

        assertThatThrownBy(() -> service.request("a@example.com", "203.0.113.5"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.PASSWORD_RESET_RATE_LIMITED));
    }

    @Test
    @DisplayName("D-33: token không tồn tại → 400")
    void unknownTokenRejected() {
        when(jdbc.queryForList(contains("FROM password_reset_token"), anyString()))
            .thenReturn(List.of());

        assertThatThrownBy(() -> service.reset("khong-co", "NewPassword123"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID));
    }

    @Test
    @DisplayName("D-33: token hết hạn hoặc đã dùng → 400")
    void expiredOrUsedTokenRejected() {
        when(jdbc.queryForList(contains("FROM password_reset_token"), anyString()))
            .thenReturn(List.of(row(Instant.now().minusSeconds(60), null)));

        assertThatThrownBy(() -> service.reset("het-han", "NewPassword123"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID));

        when(jdbc.queryForList(contains("FROM password_reset_token"), anyString()))
            .thenReturn(List.of(row(Instant.now().plusSeconds(60), Timestamp.from(Instant.now()))));

        assertThatThrownBy(() -> service.reset("da-dung", "NewPassword123"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID));
    }

    @Test
    @DisplayName("D-33: token hợp lệ → đổi mật khẩu, vô hiệu token và thu hồi phiên")
    void validTokenResetsPassword() {
        when(jdbc.queryForList(contains("FROM password_reset_token"), anyString()))
            .thenReturn(List.of(row(Instant.now().plusSeconds(60), null)));
        when(jdbc.queryForList(contains("FROM account WHERE id"), eq(String.class), eq("acc-1")))
            .thenReturn(List.of("old-hash"));
        when(encoder.matches("NewPassword123", "old-hash")).thenReturn(false);
        when(encoder.encode("NewPassword123")).thenReturn("new-hash");
        when(jdbc.update(startsWith("UPDATE account SET password_hash"), anyString(), anyString()))
            .thenReturn(1);

        service.reset("raw-token", "NewPassword123");

        verify(jdbc).update(
            "UPDATE account SET password_hash=?, must_change_password=FALSE WHERE id=?",
            "new-hash", "acc-1");
        verify(jdbc).update(startsWith("UPDATE password_reset_token SET used_at"), any(), eq("acc-1"));
        verify(jdbc).update(startsWith("UPDATE refresh_token SET revoked_at"), any(), eq("acc-1"));
    }

    @Test
    @DisplayName("D-33: không đặt lại về đúng mật khẩu cũ")
    void samePasswordRejected() {
        when(jdbc.queryForList(contains("FROM password_reset_token"), anyString()))
            .thenReturn(List.of(row(Instant.now().plusSeconds(60), null)));
        when(jdbc.queryForList(contains("FROM account WHERE id"), eq(String.class), eq("acc-1")))
            .thenReturn(List.of("old-hash"));
        when(encoder.matches("OldPassword123", "old-hash")).thenReturn(true);

        assertThatThrownBy(() -> service.reset("raw-token", "OldPassword123"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID));

        verify(jdbc, never()).update(startsWith("UPDATE account SET password_hash"), any(), any());
    }

    @Test
    @DisplayName("D-33: vẫn áp dụng chính sách mật khẩu 12 ký tự")
    void passwordPolicyStillApplies() {
        assertThatThrownBy(() -> service.reset("raw-token", "short"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.PASSWORD_TOO_SHORT));

        verify(jdbc, never()).queryForList(contains("FROM password_reset_token"), anyString());
    }

    @Test
    @DisplayName("D-32: mỗi tài khoản dùng cùng email đều nhận một liên kết")
    void eachAccountGetsToken() {
        when(jdbc.queryForList(contains("FROM account"), eq(String.class), anyString()))
            .thenReturn(List.of("acc-1", "acc-2"));

        service.request("shared@example.com", "203.0.113.5");

        verify(jdbc, times(2)).update(startsWith("INSERT INTO password_reset_token"), any(), any(), any(), any());
        verify(notifier, times(2)).deliver(eq("shared@example.com"), anyString(), any());
    }

    private static Map<String, Object> row(Instant expiresAt, Timestamp usedAt) {
        Map<String, Object> row = new HashMap<>();
        row.put("account_id", "acc-1");
        row.put("expires_at", Timestamp.from(expiresAt));
        row.put("used_at", usedAt);
        return row;
    }
}
