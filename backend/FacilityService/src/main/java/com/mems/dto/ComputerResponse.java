package com.mems.dto;

public record ComputerResponse(String id, String assetCode, String name, String serialNumber,
                               String roomId, String status, long componentCount) {}
