package com.mems.dto;

public record StockItemResponse(String id, String itemCode, String name, String category,
                                String brand, String model, String unit, int quantityOnHand,
                                int minimumQuantity, boolean active) {}
