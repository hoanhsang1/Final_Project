package com.mems.dto;

import java.time.Instant;

/**
 * Sự cố thiết bị. Các trường `*ByName` lấy từ PeopleService để hiển thị tên thay
 * vì mã người dùng; null nghĩa là chưa xác định được tên.
 */
public record IssueResponse(String id, String equipmentId, String equipmentName,
                            String reportedBy, String reportedByName,
                            String assignedTo, String assignedByName, Instant assignedAt,
                            String description, String photoUrl, String status,
                            Instant resolvedAt, String resolvedBy, String resolvedByName,
                            Instant createdAt) {}
