package com.mems.dto;

/** Phòng kèm số thiết bị đang hỏng — ScheduleService dùng để gợi ý phòng trống. */
public record InternalRoomResponse(String id, String code, String name, int capacity,
                                   String status, String departmentId, int brokenEquipmentCount,
                                   String roomType, String building, String floor) {
    public InternalRoomResponse(String id, String code, String name, int capacity,
                                String status, String departmentId, int brokenEquipmentCount,
                                String roomType) {
        this(id, code, name, capacity, status, departmentId, brokenEquipmentCount, roomType, null, null);
    }
}
