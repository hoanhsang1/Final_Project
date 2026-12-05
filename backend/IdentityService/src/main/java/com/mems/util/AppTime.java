package com.mems.util;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Mốc thời gian nghiệp vụ cho các cột {@code DATETIME} do app ghi.
 *
 * <p>MySQL lưu {@code DATETIME} dưới dạng giờ tường, không kèm múi giờ. Cột do app ghi phải cùng
 * khung với cột {@code DEFAULT CURRENT_TIMESTAMP}: phiên MySQL được đặt về +07 qua
 * {@code connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true} trong {@code DB_URL},
 * nên app cũng ghi theo +07 <b>cố định</b> thay vì theo múi giờ JVM (container thường chạy UTC).
 * Nhờ vậy kết quả không phụ thuộc {@code -Duser.timezone} của từng máy.</p>
 *
 * <p>Trước 05/12/2026 các cột này ghi {@code LocalDateTime.now(ZoneOffset.UTC)} nên lệch 7 giờ so
 * với {@code DEFAULT CURRENT_TIMESTAMP} (xem {@code docs/phase-1/e2e-report.md}).</p>
 */
public final class AppTime {

    /** Múi giờ nghiệp vụ của MEMS — trùng với frontend và phiên MySQL. */
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private AppTime() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(ZONE);
    }
}
