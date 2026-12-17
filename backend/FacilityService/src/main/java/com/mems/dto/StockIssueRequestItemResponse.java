package com.mems.dto;

public record StockIssueRequestItemResponse(String id, String componentId, String componentType,
                                            String componentSerial, String componentBrand,
                                            String componentModel, String stockItemId,
                                            String itemCode, String itemName, String unit,
                                            int quantity) {}
