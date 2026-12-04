package com.mems.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Yêu cầu gửi liên kết đặt lại mật khẩu.
 *
 * <p>Endpoint luôn trả 202 kể cả khi email không tồn tại để tránh dò tài khoản
 * ({@code D-32}); vì vậy DTO chỉ kiểm tra định dạng, không tiết lộ tài khoản có
 * trong hệ thống hay không.</p>
 */
public record ForgotPasswordRequest(
    @NotBlank(message = "EMAIL_REQUIRED")
    @Email(message = "EMAIL_INVALID")
    @Size(max = 255, message = "EMAIL_TOO_LONG") String email) {}
