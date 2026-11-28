package com.mems.controller;

import com.mems.service.NotificationService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/notifications")
public class InternalNotificationController {

    private final NotificationService notifications;

    public InternalNotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @PostMapping
    public void create(@RequestBody InternalNotificationRequest request) {
        notifications.notify(
            request.orgId(),
            request.userId(),
            request.type(),
            request.title(),
            request.body(),
            request.entityType(),
            request.entityId()
        );
    }

    public record InternalNotificationRequest(
        String orgId,
        String userId,
        String type,
        String title,
        String body,
        String entityType,
        String entityId
    ) {}
}
