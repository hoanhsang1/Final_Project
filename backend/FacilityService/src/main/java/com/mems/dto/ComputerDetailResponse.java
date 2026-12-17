package com.mems.dto;

import java.time.LocalDate;
import java.util.List;

public record ComputerDetailResponse(ComputerResponse computer, LocalDate purchaseDate,
                                     List<ComponentResponse> components,
                                     List<ComputerRepairHistoryResponse> repairHistory) {
    public ComputerDetailResponse(ComputerResponse computer, LocalDate purchaseDate,
                                  List<ComponentResponse> components) {
        this(computer, purchaseDate, components, List.of());
    }
}
