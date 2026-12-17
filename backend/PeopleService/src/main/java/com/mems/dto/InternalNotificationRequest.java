package com.mems.dto;

import java.util.List;

/** Yêu cầu gửi thông báo nội bộ từ dịch vụ khác (ví dụ FacilityService). */
public record InternalNotificationRequest(
    String orgId,
    String userId,
    List<String> userIds,
    String type,
    String title,
    String body,
    String entityType,
    String entityId
) {}
