package com.mems.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

/**
 * Kênh gửi liên kết đặt lại mật khẩu.
 *
 * <p>Backend chưa có cấu hình SMTP ({@code spring-boot-starter-mail} chưa được
 * thêm), nên mặc định liên kết được ghi vào log để quản trị viên/người phát
 * triển lấy được trong môi trường nội bộ. Khi triển khai thật cần thay bằng
 * email thật — xem {@code docs/yeu-cau-be-con-thieu.md} mục B2.</p>
 *
 * <p>Đặt {@code app.password-reset.expose-token=true} chỉ ở môi trường phát
 * triển để API trả token ngay trong phản hồi (tiện kiểm thử tự động). Mặc định
 * tắt để không lộ token qua HTTP.</p>
 */
@Component
public class PasswordResetNotifier {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetNotifier.class);

    private final boolean exposeToken;
    private final boolean logLink;
    private final String resetUrl;

    public PasswordResetNotifier(
            @Value("${app.password-reset.expose-token:false}") boolean exposeToken,
            @Value("${app.password-reset.log-link:true}") boolean logLink,
            @Value("${app.password-reset.reset-url:http://localhost:5173/dat-lai-mat-khau}") String resetUrl) {
        this.exposeToken = exposeToken;
        this.logLink = logLink;
        this.resetUrl = resetUrl;
    }

    /**
     * Gửi (hoặc ghi log) liên kết chứa {@code token}.
     *
     * @return token thô khi bật chế độ phát triển, ngược lại {@code null}
     */
    public String deliver(String email, String token, Instant expiresAt) {
        if (exposeToken) {
            return token;
        }
        if (logLink) {
            log.warn("Yêu cầu đặt lại mật khẩu cho {} (hết hạn {}). Chưa cấu hình email; liên kết: {}",
                email, expiresAt, link(token));
        } else {
            log.info("Yêu cầu đặt lại mật khẩu cho {} (hết hạn {}). Chưa cấu hình email.", email, expiresAt);
        }
        return null;
    }

    private String link(String token) {
        String separator = resetUrl.contains("?") ? "&" : "?";
        return resetUrl + separator + "token=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
    }
}
