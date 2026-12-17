package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ComponentImportRequest(@NotEmpty List<@Valid ImportComponentItem> items) {}
