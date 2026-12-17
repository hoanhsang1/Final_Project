package com.mems.dto;

import java.util.List;
import java.util.Map;

public record StockSummaryResponse(Map<String, Long> componentsByStatus,
                                   List<StockItemResponse> itemsBelowMinimum) {}
