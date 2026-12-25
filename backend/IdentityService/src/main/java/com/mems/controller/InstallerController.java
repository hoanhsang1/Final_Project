package com.mems.controller;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.LicenseService;
import com.mems.service.SetupService;
import org.springframework.core.env.Environment;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

/**
 * Provisioning endpoints exclusively for the Company Engineer / System Installer.
 * Authenticated via {@code X-Installer-Key} matching {@code INSTALLER_API_KEY};
 * never accessible via customer OWNER/MANAGER/STAFF JWTs.
 */
@RestController
@RequestMapping("/api/v1/installer")
public class InstallerController {

    private final LicenseService licenseService;
    private final SetupService setupService;
    private final Environment env;

    public InstallerController(LicenseService licenseService, SetupService setupService, Environment env) {
        this.licenseService = licenseService;
        this.setupService = setupService;
        this.env = env;
    }

    @GetMapping("/license/status")
    public ResponseEntity<Map<String, Object>> licenseStatus(
            @RequestHeader(value = "X-Installer-Key", required = false) String installerKey) {
        requireInstallerKey(installerKey);
        return ResponseEntity.ok(licenseService.getLicenseStatus(null));
    }

    @PostMapping("/license/activate")
    public ResponseEntity<Map<String, Object>> activateLicense(
            @RequestHeader(value = "X-Installer-Key", required = false) String installerKey,
            @RequestBody Map<String, Object> payload) {
        requireInstallerKey(installerKey);
        String licenseKey = payload != null && payload.get("licenseKey") != null
            ? payload.get("licenseKey").toString()
            : null;
        return ResponseEntity.ok(licenseService.activateLicense(null, licenseKey, "company-engineer"));
    }

    @PutMapping("/organization")
    public ResponseEntity<Map<String, Object>> configureOrganization(
            @RequestHeader(value = "X-Installer-Key", required = false) String installerKey,
            @RequestBody Map<String, Object> payload) {
        requireInstallerKey(installerKey);
        String orgId = licenseService.resolveSingleOrgId();
        return ResponseEntity.ok(setupService.updateOrganization(orgId, payload, null));
    }

    private void requireInstallerKey(String provided) {
        String expected = env.getProperty("INSTALLER_API_KEY", "").trim();
        if (expected.isBlank()) {
            throw new AppException(ErrorCode.LICENSE_NOT_CONFIGURED,
                "INSTALLER_API_KEY is not configured");
        }
        if (provided == null || provided.isBlank()
                || !MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    provided.trim().getBytes(StandardCharsets.UTF_8))) {
            throw new AppException(ErrorCode.INSTALLER_UNAUTHORIZED);
        }
    }
}
