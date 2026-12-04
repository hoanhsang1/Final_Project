package com.mems.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Xác định IP của client để giới hạn tần suất đăng nhập / quên mật khẩu.
 *
 * <p>{@code X-Forwarded-For} do client tự đặt được, nên chỉ đọc header này khi
 * ứng dụng thật sự chạy sau proxy/gateway tin cậy
 * ({@code app.http.trust-forwarded-headers=true}). Nếu bật vô điều kiện, người
 * gửi request chỉ cần đổi header là né được giới hạn tần suất.</p>
 */
@Component
public class ClientIpResolver {

    private final boolean trustForwardedHeaders;

    public ClientIpResolver(
            @Value("${app.http.trust-forwarded-headers:false}") boolean trustForwardedHeaders) {
        this.trustForwardedHeaders = trustForwardedHeaders;
    }

    /** IP dùng làm khoá giới hạn tần suất; không bao giờ {@code null}. */
    public String resolve(HttpServletRequest request) {
        if (trustForwardedHeaders) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                // Chuỗi dạng "client, proxy1, proxy2" — phần tử đầu là client gốc.
                String first = forwarded.split(",")[0].trim();
                if (!first.isEmpty()) return first;
            }
        }
        String remote = request.getRemoteAddr();
        return remote == null || remote.isBlank() ? "unknown" : remote;
    }
}
