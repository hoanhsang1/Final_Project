package com.mems.dto;

public record ReportableRoomResponse(String id, String code, String name, String building,
                                     String floor, String roomType, String departmentId,
                                     long computerCount) {}
