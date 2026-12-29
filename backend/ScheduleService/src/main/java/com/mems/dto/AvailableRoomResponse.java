package com.mems.dto;

/**
 * Phòng học khả dụng trong khoảng thời gian xếp lịch (ẩn phòng đã kín 100%).
 */
public record AvailableRoomResponse(
    String id,
    String code,
    String name,
    int capacity,
    String roomType,
    int totalSlots,
    int freeSlots,
    String availabilityStatus
) {}
