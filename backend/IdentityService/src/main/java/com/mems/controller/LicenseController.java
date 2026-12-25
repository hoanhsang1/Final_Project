package com.mems.controller;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.LicenseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/license")
public class LicenseController {

    private final LicenseService licenseService;

    public LicenseController(LicenseService licenseService) {
        this.licenseService = licenseService;
    }

    /** Read-only license status for authenticated users (OWNER / staff). */
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status(@AuthenticationPrincipal Jwt jwt) {
        String orgId = jwt.getClaimAsString("orgId");
        if (orgId == null || orgId.isBlank()) {
            throw new AppException(ErrorCode.ORGANIZATION_REQUIRED);
        }
        return ResponseEntity.ok(licenseService.getLicenseStatus(orgId));
    }
}
