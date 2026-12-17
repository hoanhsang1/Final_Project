package com.mems.dto;

public record IssuedStockItemBalance(String stockItemId, String itemCode, String itemName,
                                     String unit, int issuedQuantity, int consumedQuantity,
                                     int returnedQuantity, int remainingQuantity) {}
