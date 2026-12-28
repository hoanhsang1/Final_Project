package com.mems.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.dto.LicensePayload;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Ed25519 digital signature verification, activation, and enforcement for On-Premise Licenses.
 *
 * <p>Format: {@code MEMS1.<base64url(payloadJson)>.<base64url(ed25519Signature)>}</p>
 * <p>Only the Ed25519 public key is held by the backend; private keys never exist here.</p>
 */
@Service
public class LicenseService {

    public static final String TOKEN_PREFIX = "MEMS1";
    public static final String STATUS_ENABLED = "ENABLED";
    public static final String STATUS_DISABLED = "DISABLED";
    public static final String STATUS_INVALID = "INVALID";

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final Environment env;
    private final Clock clock;

    @Autowired
    public LicenseService(JdbcTemplate jdbc, ObjectMapper json, Environment env) {
        this(jdbc, json, env, Clock.systemUTC());
    }

    public LicenseService(JdbcTemplate jdbc, ObjectMapper json, Environment env, Clock clock) {
        this.jdbc = jdbc;
        this.json = json;
        this.env = env;
        this.clock = clock;
    }

    /**
     * Verifies signature, expiry, organization binding, and module catalog validity.
     */
    public LicensePayload verifyToken(String rawToken, String expectedOrgId) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "License key is required");
        }
        String[] parts = rawToken.trim().split("\\.");
        if (parts.length != 3 || !TOKEN_PREFIX.equals(parts[0])) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "Malformed license key format");
        }

        PublicKey publicKey = loadPublicKey();
        byte[] signedContent = (parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8);
        byte[] sigBytes;
        byte[] payloadBytes;
        try {
            payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            sigBytes = Base64.getUrlDecoder().decode(parts[2]);
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "Invalid base64 encoding in license key");
        }

        boolean verified;
        try {
            Signature verifier = Signature.getInstance("Ed25519");
            verifier.initVerify(publicKey);
            verifier.update(signedContent);
            verified = verifier.verify(sigBytes);
        } catch (Exception ex) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "License signature verification failed");
        }
        if (!verified) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "Invalid license signature");
        }

        LicensePayload payload;
        try {
            payload = json.readValue(payloadBytes, LicensePayload.class);
        } catch (Exception ex) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "Invalid license payload");
        }

        validatePayloadFields(payload, expectedOrgId);
        return payload;
    }

    private void validatePayloadFields(LicensePayload payload, String expectedOrgId) {
        if (payload == null
                || isBlank(payload.licenseId())
                || isBlank(payload.organizationId())
                || isBlank(payload.orgName())
                || payload.issuedAt() == null
                || payload.licenseVersion() == null || payload.licenseVersion() < 1
                || payload.allowedModules() == null || payload.allowedModules().isEmpty()) {
            throw new AppException(ErrorCode.LICENSE_INVALID, "Incomplete license payload");
        }

        if (expectedOrgId != null && !expectedOrgId.equals(payload.organizationId())) {
            throw new AppException(ErrorCode.LICENSE_ORG_MISMATCH,
                "License organizationId does not match this deployment");
        }

        // Bản quyền không thời hạn & không giới hạn số lượng tài khoản:
        // vẫn giữ expiresAt/maxUsers dạng optional trong LicensePayload để tương thích chữ ký của các license cũ.
        Set<String> validModules = new LinkedHashSet<>(jdbc.queryForList(
            "SELECT code FROM module WHERE is_active = TRUE", String.class));
        for (String mod : payload.allowedModules()) {
            if (isBlank(mod) || !validModules.contains(mod)) {
                throw new AppException(ErrorCode.INVALID_MODULE,
                    "License contains unknown or inactive module: " + mod);
            }
        }
    }

    /**
     * Activates a signed License Key for the organization (Company Engineer provisioning).
     */
    @Transactional
    public Map<String, Object> activateLicense(String orgId, String rawToken, String activatedBy) {
        if (isBlank(orgId)) {
            orgId = resolveSingleOrgId();
        }
        LicensePayload payload = verifyToken(rawToken, orgId);

        String modulesJson;
        try {
            modulesJson = json.writeValueAsString(payload.allowedModules());
        } catch (Exception ex) {
            throw new IllegalStateException("Cannot serialize allowedModules", ex);
        }

        jdbc.update("""
            UPDATE organization_license
            SET status = 'superseded'
            WHERE org_id = ? AND status = 'active'
            """, orgId);

        String rowId = UUID.randomUUID().toString();
        Instant storedExpiresAt = payload.expiresAt() != null
            ? payload.expiresAt()
            : Instant.parse("2099-12-31T23:59:59Z");
        int storedMaxUsers = payload.maxUsers() != null ? payload.maxUsers() : 0;
        jdbc.update("""
            INSERT INTO organization_license
                (id, org_id, license_id, org_name, allowed_modules, issued_at, expires_at,
                 max_users, license_version, raw_license_token, status, activated_at, activated_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
            """,
            rowId, orgId, payload.licenseId(), payload.orgName().trim(), modulesJson,
            Timestamp.from(payload.issuedAt()), Timestamp.from(storedExpiresAt),
            storedMaxUsers, payload.licenseVersion(), rawToken.trim(),
            Timestamp.from(Instant.now(clock)), activatedBy);

        // Bind organization name & mark deployment setup completed
        jdbc.update("""
            UPDATE organization
            SET name = ?, setup_completed = TRUE,
                setup_completed_at = COALESCE(setup_completed_at, ?)
            WHERE id = ?
            """, payload.orgName().trim(), Timestamp.from(Instant.now(clock)), orgId);

        // Sync organization_module rows without deleting any existing module data
        Set<String> allowed = new LinkedHashSet<>(payload.allowedModules());
        List<String> allActiveCatalog = jdbc.queryForList(
            "SELECT code FROM module WHERE is_active = TRUE", String.class);
        for (String code : allActiveCatalog) {
            String targetStatus = allowed.contains(code) ? "active" : "disabled";
            Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM organization_module WHERE org_id = ? AND module_code = ?",
                Integer.class, orgId, code);
            if (exists != null && exists > 0) {
                jdbc.update("""
                    UPDATE organization_module
                    SET status = ?, disabled_at = ?
                    WHERE org_id = ? AND module_code = ?
                    """, targetStatus, allowed.contains(code) ? null : Timestamp.from(Instant.now(clock)), orgId, code);
            } else {
                jdbc.update("""
                    INSERT INTO organization_module (org_id, module_code, status, disabled_at)
                    VALUES (?, ?, ?, ?)
                    """, orgId, code, targetStatus, allowed.contains(code) ? null : Timestamp.from(Instant.now(clock)));
            }
        }

        jdbc.update("""
            INSERT INTO audit_log (id, org_id, actor_account_id, action, entity_type, entity_id, created_at)
            VALUES (?, ?, NULL, 'LICENSE_ACTIVATED', 'ORGANIZATION_LICENSE', ?, ?)
            """, UUID.randomUUID().toString(), orgId, rowId, Timestamp.from(Instant.now(clock)));

        return getLicenseStatus(orgId);
    }

    /**
     * Evaluates current license status by re-verifying the stored raw token signature and module list.
     * Perpetual & unlimited accounts: no expiration or maxUsers enforcement.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getLicenseStatus(String orgId) {
        if (isBlank(orgId)) {
            orgId = resolveSingleOrgId();
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
            SELECT id, org_id, license_id, org_name, allowed_modules, issued_at,
                   license_version, raw_license_token, activated_at
            FROM organization_license
            WHERE org_id = ? AND status = 'active'
            ORDER BY activated_at DESC
            LIMIT 1
            """, orgId);

        if (rows.isEmpty()) {
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("status", STATUS_INVALID);
            res.put("organizationId", orgId);
            res.put("allowedModules", List.of());
            res.put("reason", "No active license installed");
            return res;
        }

        Map<String, Object> row = rows.get(0);
        String rawToken = (String) row.get("raw_license_token");
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("organizationId", orgId);

        try {
            LicensePayload payload = verifyToken(rawToken, orgId);
            res.put("status", STATUS_ENABLED);
            res.put("licenseId", payload.licenseId());
            res.put("orgName", payload.orgName());
            res.put("allowedModules", payload.allowedModules());
            res.put("issuedAt", payload.issuedAt().toString());
            res.put("licenseVersion", payload.licenseVersion());
            res.put("perpetual", true);
            res.put("unlimitedUsers", true);
        } catch (AppException ex) {
            res.put("status", STATUS_INVALID);
            res.put("allowedModules", List.of());
            res.put("reason", ex.getMessage());
        }
        return res;
    }

    /**
     * Returns module codes that are currently ENABLED under a valid, non-expired License.
     */
    @Transactional(readOnly = true)
    public List<String> getEnabledModuleCodes(String orgId) {
        Map<String, Object> status = getLicenseStatus(orgId);
        if (!STATUS_ENABLED.equals(status.get("status"))) {
            return List.of();
        }
        @SuppressWarnings("unchecked")
        List<String> allowed = (List<String>) status.get("allowedModules");
        return allowed == null ? List.of() : allowed;
    }

    /**
     * Returns all active catalog modules with License-derived status:
     * ENABLED, DISABLED, EXPIRED, or INVALID.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> resolveModuleStatuses(String orgId) {
        Map<String, Object> license = getLicenseStatus(orgId);
        String licenseStatus = (String) license.get("status");
        @SuppressWarnings("unchecked")
        List<String> allowed = (List<String>) license.getOrDefault("allowedModules", List.of());
        Set<String> allowedSet = new LinkedHashSet<>(allowed);

        List<Map<String, Object>> catalog = jdbc.queryForList("""
            SELECT code, name
            FROM module
            WHERE is_active = TRUE
            ORDER BY code
            """);

        return catalog.stream().map(mod -> {
            String code = (String) mod.get("code");
            String modStatus;
            if (STATUS_INVALID.equals(licenseStatus)) {
                modStatus = STATUS_INVALID;
            } else {
                modStatus = allowedSet.contains(code) ? STATUS_ENABLED : STATUS_DISABLED;
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("code", code);
            item.put("name", mod.get("name"));
            item.put("is_core", false);
            item.put("status", modStatus);
            return item;
        }).toList();
    }

    /**
     * Enforces that a valid signed License is installed before creating any new account.
     * Account quantity is no longer limited (maxUsers removed).
     */
    @Transactional(readOnly = true)
    public void requireUserQuotaAvailable(String orgId) {
        Map<String, Object> license = getLicenseStatus(orgId);
        String licenseStatus = (String) license.get("status");
        if (!STATUS_ENABLED.equals(licenseStatus)) {
            throw new AppException(ErrorCode.LICENSE_INVALID,
                "Cannot create user: no valid license installed");
        }
    }

    public String resolveSingleOrgId() {
        List<String> orgIds = jdbc.queryForList(
            "SELECT id FROM organization WHERE status = 'active' ORDER BY created_at ASC LIMIT 1",
            String.class);
        if (orgIds.isEmpty()) {
            throw new AppException(ErrorCode.ORGANIZATION_NOT_FOUND);
        }
        return orgIds.get(0);
    }

    private PublicKey loadPublicKey() {
        String rawKey = env.getProperty("LICENSE_PUBLIC_KEY", "").trim();
        if (rawKey.isBlank()) {
            throw new AppException(ErrorCode.LICENSE_NOT_CONFIGURED,
                "LICENSE_PUBLIC_KEY is not configured");
        }
        String cleaned = rawKey
            .replace("-----BEGIN PUBLIC KEY-----", "")
            .replace("-----END PUBLIC KEY-----", "")
            .replaceAll("\\s+", "");
        try {
            byte[] der = Base64.getDecoder().decode(cleaned);
            return KeyFactory.getInstance("Ed25519").generatePublic(new X509EncodedKeySpec(der));
        } catch (Exception ex) {
            throw new AppException(ErrorCode.LICENSE_NOT_CONFIGURED,
                "Invalid LICENSE_PUBLIC_KEY format");
        }
    }

    private String toIso(Object ts) {
        if (ts instanceof Timestamp t) return t.toInstant().toString();
        return ts == null ? null : ts.toString();
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
