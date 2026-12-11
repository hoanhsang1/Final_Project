package com.mems.dto;

import java.time.Instant;

/** Một dòng lịch sử trạng thái thiết bị, kèm tên người đổi để hiển thị cho người dùng. */
public record EquipmentHistoryResponse(String id, String changedBy, String changedByName,
                                       String oldStatus, String newStatus, String reason,
                                       Instant changedAt) {}
