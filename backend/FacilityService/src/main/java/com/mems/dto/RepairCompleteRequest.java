package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record RepairCompleteRequest(@NotBlank @Size(max = 2000) String workDescription,
                                    List<@Valid RepairReplacementInput> replacements,
                                    List<@Valid RepairStockUsageInput> usedItems) {}
