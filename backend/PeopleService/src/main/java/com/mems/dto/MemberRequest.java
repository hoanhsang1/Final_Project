package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.Set;

public record MemberRequest(
    @Size(max = 100, message = "USERNAME_TOO_LONG") String username,
    @Email(message = "EMAIL_INVALID")
    @Size(max = 255, message = "EMAIL_TOO_LONG") String email,
    @NotBlank(message = "ROLE_REQUIRED")
    @Pattern(regexp = "MANAGER|STAFF", message = "ROLE_INVALID") String role,
    @Size(max = 50, message = "POSITION_IDS_TOO_MANY")
    Set<@NotBlank(message = "POSITION_ID_REQUIRED") String> positionIds,
    @Size(max = 50, message = "CODE_TOO_LONG") String staffCode,
    @Size(max = 200, message = "NAME_TOO_LONG") String fullName,
    @Size(max = 30, message = "PHONE_TOO_LONG")
    @Pattern(regexp = "^$|^[0-9+()\\-\\s.]{6,30}$", message = "PHONE_INVALID") String phone,
    @Valid TeacherProfileRequest teacherProfile,
    Boolean createAccount
) {
    public MemberRequest(String username, String email, String role, Set<String> positionIds,
                         String staffCode, String fullName, String phone, TeacherProfileRequest teacherProfile) {
        this(username, email, role, positionIds, staffCode, fullName, phone, teacherProfile, Boolean.TRUE);
    }

    public boolean accountRequested() {
        return !Boolean.FALSE.equals(createAccount);
    }
}
