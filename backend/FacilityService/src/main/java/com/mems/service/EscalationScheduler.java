package com.mems.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;

/** Chạy mỗi phút để kiểm tra sự cố `assigned` quá hạn chưa bắt đầu sửa. */
@Component
@ConditionalOnProperty(value = "facility.escalation.enabled", havingValue = "true", matchIfMissing = true)
public class EscalationScheduler {
    private static final Logger log = LoggerFactory.getLogger(EscalationScheduler.class);
    private final EscalationService escalation;

    public EscalationScheduler(EscalationService escalation) {
        this.escalation = escalation;
    }

    @Scheduled(fixedDelay = 60_000)
    public void run() {
        try {
            escalation.processDueEscalations(Instant.now());
        } catch (RuntimeException ex) {
            log.error("Escalation check failed", ex);
        }
    }
}
