package com.mems.dto;

/** Kết quả tra tên người dùng từ PeopleService (nhân viên hoặc học sinh). */
public record DirectoryUserResponse(String userId, String fullName) {}
