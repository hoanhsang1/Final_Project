package com.mems.controller;

import com.mems.service.LicenseService;
import com.mems.service.SetupService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Read-only organization profile & licensed module status for the organization's OWNER.
 * OWNER cannot modify organization identity, toggle modules, or alter license limits.
 */
@RestController
@RequestMapping("/api/v1/organizations/my")
public class OwnerModuleController {

    private final LicenseService licenseService;
    private final SetupService setupService;

    public OwnerModuleController(LicenseService licenseService, SetupService setupService) {
        this.licenseService = licenseService;
        this.setupService = setupService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getOrganization(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(setupService.getOrganization(extractOrgId(jwt)));
    }

    @GetMapping("/modules")
    public ResponseEntity<List<Map<String, Object>>> listModules(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(licenseService.resolveModuleStatuses(extractOrgId(jwt)));
    }

    private String extractOrgId(Jwt jwt) {
        String orgId = jwt.getClaimAsString("orgId");
        if (orgId == null || orgId.isBlank()) {
            throw new com.mems.exception.AppException(
                com.mems.exception.ErrorCode.ORGANIZATION_REQUIRED,
                "No organization associated with this account");
        }
        return orgId;
    }
}
