package com.mems.dto;

import jakarta.validation.constraints.Size;

public record DecisionNoteRequest(@Size(max = 500) String note) {}
