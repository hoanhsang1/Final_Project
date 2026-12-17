package com.mems.dto;

import java.util.List;
import java.util.Map;

public record ComponentStockReportResponse(
        List<ReplacedComponentStat> mostReplaced,
        Map<String, Long> serialStockByStatus,
        List<NonSerialStockStat> nonSerialStock) {
    public record ReplacedComponentStat(String componentType, String brand, String model, long replacementCount) {}
    public record NonSerialStockStat(String stockItemId, String itemCode, String name, String unit,
                                     int quantityOnHand, int minimumQuantity, boolean lowStock,
                                     long issuedQuantity, long consumedQuantity) {}
}
