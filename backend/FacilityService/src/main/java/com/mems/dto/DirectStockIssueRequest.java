package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DirectStockIssueRequest(String componentId, String stockItemId, Integer quantity,
                                      @NotBlank @Size(max = 200) String recipient,
                                      @NotBlank @Size(max = 300) String purpose,
                                      String repairId) {}
