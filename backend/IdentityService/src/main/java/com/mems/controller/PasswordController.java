package com.mems.controller;

import com.mems.dto.ChangePasswordRequest;
import com.mems.dto.ForgotPasswordRequest;
import com.mems.dto.ResetPasswordRequest;
import com.mems.service.PasswordChangeService;
import com.mems.service.PasswordResetService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class PasswordController {
    private final PasswordChangeService changeService;
    private final PasswordResetService resetService;

    public PasswordController(PasswordChangeService changeService, PasswordResetService resetService) {
        this.changeService = changeService;
        this.resetService = resetService;
    }

    @PostMapping("/change-password") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void change(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest request) {
        changeService.change(jwt.getSubject(), request);
    }

    /**
     * Gửi liên kết đặt lại mật khẩu. Luôn trả **202** kể cả khi email không có
     * trong hệ thống ({@code D-32}) để không dò được tài khoản.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest http) {
        String resetToken = resetService.request(request.email(), clientIp(http));
        // Chỉ có token khi bật app.password-reset.expose-token (môi trường phát triển).
        Map<String, Object> body = resetToken == null
            ? Map.of()
            : Map.of("resetToken", resetToken);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(body);
    }

    /** Đặt mật khẩu mới bằng token một lần. Token sai/hết hạn/đã dùng → 400. */
    @PostMapping("/reset-password") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        resetService.reset(request.token(), request.new_password());
    }

    private static String clientIp(HttpServletRequest http) {
        String forwarded = http.getHeader("X-Forwarded-For");
        return forwarded != null && !forwarded.isBlank()
            ? forwarded.split(",")[0].trim()
            : http.getRemoteAddr();
    }
}
