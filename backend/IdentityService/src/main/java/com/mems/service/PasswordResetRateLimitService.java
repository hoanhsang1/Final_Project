package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Giới hạn tần suất yêu cầu đặt lại mật khẩu theo cặp email + IP.
 *
 * <p>Bộ đếm nằm trong bộ nhớ như {@link LoginAttemptService}: chỉ chặn tạm thời,
 * dùng chung một thông báo 429 cho email có thật lẫn không có thật nên không
 * giúp dò tài khoản. Không giới hạn theo IP đơn thuần vì nhiều người dùng có thể
 * dùng chung một địa chỉ IP sau gateway.</p>
 */
@Service
public class PasswordResetRateLimitService {

    static final int MAX_REQUESTS = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int MAX_ENTRIES = 10_000;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public void assertAllowed(String email, String clientIp) {
        Instant now = Instant.now();
        String key = key(email, clientIp);
        Window window = windows.get(key);
        if (window != null && now.isBefore(window.start.plus(WINDOW)) && window.count >= MAX_REQUESTS) {
            throw new AppException(ErrorCode.PASSWORD_RESET_RATE_LIMITED);
        }
        purgeIfLarge(now);
    }

    public void record(String email, String clientIp) {
        Instant now = Instant.now();
        windows.compute(key(email, clientIp), (k, current) -> {
            if (current == null || now.isAfter(current.start.plus(WINDOW))) {
                return new Window(now, 1);
            }
            current.count++;
            return current;
        });
    }

    private static String key(String email, String clientIp) {
        String normalizedEmail = email == null ? "" : email.trim().toLowerCase(java.util.Locale.ROOT);
        return normalizedEmail + "|" + (clientIp == null || clientIp.isBlank() ? "-" : clientIp);
    }

    private void purgeIfLarge(Instant now) {
        if (windows.size() <= MAX_ENTRIES) return;
        Iterator<Map.Entry<String, Window>> it = windows.entrySet().iterator();
        while (it.hasNext()) {
            Window window = it.next().getValue();
            if (now.isAfter(window.start.plus(WINDOW))) {
                it.remove();
            }
        }
    }

    private static final class Window {
        private final Instant start;
        private int count;

        private Window(Instant start, int count) {
            this.start = start;
            this.count = count;
        }
    }
}
