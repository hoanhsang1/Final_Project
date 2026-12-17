package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateStockIssueRequest(@NotBlank String incidentId,
                                      @Size(max = 500) String note,
                                      @NotEmpty List<@Valid StockIssueItemInput> items) {}
