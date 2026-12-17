package com.mems.dto;

public record ComponentRegistrationRequest(String componentId, String componentType,
                                           String brand, String model, String serialNumber) {}
