package com.mems.dto;

/** Ứng viên sửa chữa máy tính trả về cho FacilityService tự giao việc / giao tay. */
public record RepairerCandidateResponse(String userId, String fullName, String departmentId, boolean isTeacher) {}
