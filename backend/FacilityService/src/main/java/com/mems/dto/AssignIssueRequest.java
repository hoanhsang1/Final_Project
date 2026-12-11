package com.mems.dto;

import jakarta.validation.constraints.NotBlank;

/** Chọn người xử lý sự cố; server kiểm người đó có quyền xử lý trong phòng ban. */
public record AssignIssueRequest(@NotBlank String userId) {}
