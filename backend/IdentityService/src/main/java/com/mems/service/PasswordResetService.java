package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * Luồng quên / đặt lại mật khẩu tự phục vụ ({@code D-32}, {@code D-33}).
 *
 * <ul>
 *   <li>{@link #request(String)} luôn kết thúc bình thường, kể cả khi email
 *       không tồn tại, để người ngoài không dò được tài khoản.</li>
 *   <li>Token thô chỉ tồn tại trong liên kết gửi cho người dùng; database chỉ
 *       lưu SHA-256 ({@code token_hash}) nên đọc DB cũng không dùng lại được.</li>
 *   <li>Mỗi token dùng một lần: đổi mật khẩu xong đánh dấu {@code used_at} cho
 *       mọi token còn sống của tài khoản và thu hồi refresh token.</li>
 *   <li>Token sai/hết hạn/đã dùng đều trả cùng một lỗi 400 để không lộ lý do;
 *       riêng "mật khẩu mới trùng mật khẩu cũ" trả {@code PASSWORD_UNCHANGED}
 *       để người dùng sửa đúng ô thay vì tưởng liên kết hỏng.</li>
 * </ul>
 */
@Service
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final PasswordResetNotifier notifier;
    private final PasswordResetRateLimitService rateLimit;
    private final Duration ttl;

    public PasswordResetService(
            JdbcTemplate jdbc,
            PasswordEncoder encoder,
            PasswordResetNotifier notifier,
            PasswordResetRateLimitService rateLimit,
            @Value("${app.password-reset.ttl-minutes:30}") long ttlMinutes) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.notifier = notifier;
        this.rateLimit = rateLimit;
        this.ttl = Duration.ofMinutes(ttlMinutes);
    }

    /**
     * Tạo token cho mọi tài khoản đang hoạt động dùng email này (mỗi tổ chức có
     * thể có một tài khoản cùng email).
     *
     * @return token thô khi bật {@code app.password-reset.expose-token}, ngược lại {@code null}
     */
    @Transactional
    public String request(String email, String clientIp) {
        String normalized = email == null ? "" : email.trim();
        rateLimit.assertAllowed(normalized, clientIp);
        rateLimit.record(normalized, clientIp);

        List<String> accountIds = jdbc.queryForList("""
            SELECT id FROM account
            WHERE LOWER(email)=LOWER(?) AND status='active'
            ORDER BY id
            """, String.class, normalized);

        String exposed = null;
        Instant now = Instant.now();
        for (String accountId : accountIds) {
            // Vô hiệu token cũ để mỗi lần yêu cầu chỉ còn một liên kết sống.
            jdbc.update(
                "UPDATE password_reset_token SET used_at=? WHERE account_id=? AND used_at IS NULL",
                Timestamp.from(now), accountId);

            String rawToken = newToken();
            jdbc.update("""
                INSERT INTO password_reset_token(account_id, token_hash, created_at, expires_at)
                VALUES (?, ?, ?, ?)
                """, accountId, sha256(rawToken), Timestamp.from(now), Timestamp.from(now.plus(ttl)));

            String delivered = notifier.deliver(normalized, rawToken, now.plus(ttl));
            if (delivered != null) {
                exposed = delivered;
            }
        }
        // Không có tài khoản: vẫn trả 202 trung tính ở controller.
        return exposed;
    }

    @Transactional
    public void reset(String token, String newPassword) {
        if (token == null || token.isBlank()) {
            throw new AppException(ErrorCode.RESET_TOKEN_INVALID);
        }
        PasswordPolicy.validate(newPassword);

        String hash = sha256(token.trim());
        // So hạn ngay trong câu SELECT để cột DATETIME không phải đọc về Java (driver có thể
        // trả LocalDateTime hoặc Timestamp), nhưng mốc so sánh lấy từ app: NOW() là giờ phiên
        // MySQL, còn expires_at được driver ghi theo múi giờ JDBC — hai bên lệch 7 giờ khi DB
        // chạy UTC mà app chạy +07.
        Instant now = Instant.now();
        List<Map<String, Object>> rows = jdbc.queryForList("""
            SELECT account_id,
                   (used_at IS NOT NULL) AS used,
                   (expires_at <= ?) AS expired
            FROM password_reset_token WHERE token_hash=? FOR UPDATE
            """, Timestamp.from(now), hash);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.RESET_TOKEN_INVALID);
        }

        Map<String, Object> row = rows.get(0);
        if (flag(row.get("used")) || flag(row.get("expired"))) {
            throw new AppException(ErrorCode.RESET_TOKEN_INVALID);
        }

        String accountId = (String) row.get("account_id");
        List<String> hashes = jdbc.queryForList(
            "SELECT password_hash FROM account WHERE id=? AND status='active' FOR UPDATE",
            String.class, accountId);
        if (hashes.isEmpty()) {
            throw new AppException(ErrorCode.RESET_TOKEN_INVALID);
        }
        if (encoder.matches(newPassword, hashes.get(0))) {
            // Dùng lại đúng mật khẩu cũ: báo đúng lý do để người dùng không tưởng
            // liên kết hỏng. Người có token đã chứng minh quyền với hộp thư, nên
            // câu này không mở thêm đường dò mật khẩu.
            throw new AppException(ErrorCode.PASSWORD_UNCHANGED);
        }

        int updated = jdbc.update(
            "UPDATE account SET password_hash=?, must_change_password=FALSE WHERE id=?",
            encoder.encode(newPassword), accountId);
        if (updated != 1) {
            throw new AppException(ErrorCode.RESET_TOKEN_INVALID);
        }

        // Token một lần: dùng xong vô hiệu mọi token còn lại của tài khoản.
        jdbc.update(
            "UPDATE password_reset_token SET used_at=? WHERE account_id=? AND used_at IS NULL",
            Timestamp.from(now), accountId);
        jdbc.update(
            "UPDATE refresh_token SET revoked_at=? WHERE account_id=? AND revoked_at IS NULL",
            Timestamp.from(now), accountId);
    }

    private static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** MySQL trả biểu thức boolean dưới dạng 0/1 (Long) hoặc Boolean tuỳ driver. */
    private static boolean flag(Object value) {
        if (value instanceof Boolean b) {
            return b;
        }
        if (value instanceof Number n) {
            return n.longValue() != 0;
        }
        return false;
    }

    static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hashed.length * 2);
            for (byte b : hashed) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}
