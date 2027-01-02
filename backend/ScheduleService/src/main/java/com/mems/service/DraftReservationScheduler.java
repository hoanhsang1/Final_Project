package com.mems.service;

import com.mems.repository.ScheduleDraftRepository;
import com.mems.repository.ScheduleResourceReservationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Theo dõi thời hạn giữ chỗ của bản nháp đang chờ Khoa duyệt (mặc định 72 giờ):
 * - Nhắc duyệt khi còn dưới 24 giờ.
 * - Khi quá hạn, đánh dấu EXPIRED và giải phóng tài nguyên giữ chỗ theo chính sách rõ ràng.
 */
@Component
public class DraftReservationScheduler {
    private static final Logger log = LoggerFactory.getLogger(DraftReservationScheduler.class);

    private final ScheduleDraftRepository drafts;
    private final ScheduleResourceReservationRepository reservations;

    public DraftReservationScheduler(ScheduleDraftRepository drafts,
                                     ScheduleResourceReservationRepository reservations) {
        this.drafts = drafts;
        this.reservations = reservations;
    }

    @Scheduled(fixedDelayString = "${mems.schedule.reservation-check-ms:300000}")
    @Transactional
    public void processPendingDraftDeadlines() {
        Instant now = Instant.now();
        Instant reminderThreshold = now.plus(24, ChronoUnit.HOURS);

        for (var row : drafts.findPendingNeedingReminder(reminderThreshold)) {
            drafts.markReminderSent(row.orgId(), row.id(), now);
            drafts.insertHistory(row.orgId(), row.id(), row.status(), row.status(),
                "SYSTEM", "Hệ thống", "REMINDER",
                "Sắp hết hạn duyệt bản nháp lịch",
                "Bản nháp sắp hết hạn giữ chỗ trong vòng 24 giờ, vui lòng Khoa kiểm tra duyệt.");
            log.info("Sent review reminder for draft {} (org={})", row.id(), row.orgId());
        }

        for (var row : drafts.findOverduePending(now)) {
            reservations.releaseForDraft(row.orgId(), row.id());
            drafts.markExpired(row.orgId(), row.id(), now);
            drafts.insertHistory(row.orgId(), row.id(), row.status(), "EXPIRED",
                "SYSTEM", "Hệ thống", "EXPIRE",
                "Quá thời hạn giữ chỗ 72 giờ",
                "Tài nguyên giáo viên và phòng học đã được giải phóng tự động do quá hạn duyệt.");
            log.info("Expired draft {} and released reservations (org={})", row.id(), row.orgId());
        }
    }
}
