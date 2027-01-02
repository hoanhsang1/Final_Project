package com.mems.dto;

import java.time.LocalDate;
import java.util.List;

/** Hồ sơ cá nhân thực tế của người dùng đang đăng nhập. */
public record UserProfileResponse(
    String userId,
    String fullName,
    String staffCode,
    String studentCode,
    String email,
    String phone,
    LocalDate dateOfBirth,
    String departmentName,
    List<String> positionNames,
    String className,
    String status
) {}
