package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Đặt lại mật khẩu bằng token trong liên kết gửi qua email.
 *
 * <p>Tên trường theo contract FE ({@code D-33}): {@code token} và
 * {@code new_password}. Token dùng một lần, bị từ chối khi sai/hết hạn/đã dùng.</p>
 */
public record ResetPasswordRequest(
    @NotBlank(message = "RESET_TOKEN_REQUIRED") String token,
    @NotBlank(message = "NEW_PASSWORD_REQUIRED")
    @Size(min = 12, max = 72, message = "NEW_PASSWORD_INVALID") String new_password) {}
