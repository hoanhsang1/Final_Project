package com.mems.controller;

import com.mems.dto.InternalNotificationRequest;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.NotificationService;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/** Tiếp nhận thông báo nội bộ (X-Internal-Api-Key) từ các service khác như FacilityService. */
@RestController
@RequestMapping("/internal/notifications")
public class InternalNotificationController {
    private final NotificationService notifications;

    public InternalNotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @PostMapping
    @Transactional
    public Map<String, Integer> send(@RequestBody InternalNotificationRequest request) {
        if (request == null || blank(request.orgId()) || blank(request.type()) || blank(request.title())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "orgId, type and title are required");
        }
        Set<String> targets = new LinkedHashSet<>();
        if (!blank(request.userId())) targets.add(request.userId().trim());
        if (request.userIds() != null) {
            for (String id : request.userIds()) {
                if (!blank(id)) targets.add(id.trim());
            }
        }
        notifications.notifyAll(request.orgId().trim(), targets, request.type().trim(),
            request.title().trim(), request.body(), request.entityType(), request.entityId());
        return Map.of("sent", targets.size());
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
