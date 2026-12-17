package com.mems.dto;

public record ReportableComputerResponse(String id, String assetCode, String serialNumber, String name,
                                         String roomId, String roomName, String status) {}
