package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Single-organization setup and configuration service.
 */
@Service
public class SetupService {

    private final JdbcTemplate jdbc;

    public SetupService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSetupStatus() {
        List<Map<String, Object>> orgs = jdbc.queryForList("""
            SELECT id, name, org_type, address, contact_email, contact_phone,
                   status, COALESCE(setup_completed, FALSE) AS setup_completed, setup_completed_at
            FROM organization
            WHERE status = 'active'
            ORDER BY created_at ASC
            LIMIT 1
            """);
        if (orgs.isEmpty()) {
            return Map.of(
                "setupCompleted", false,
                "organizationConfigured", false,
                "modulesConfigured", false,
                "activeModulesCount", 0,
                "accountsCount", 0
            );
        }
        Map<String, Object> org = orgs.get(0);
        String orgId = (String) org.get("id");
        boolean setupCompleted = Boolean.TRUE.equals(org.get("setup_completed"))
            || Integer.valueOf(1).equals(org.get("setup_completed"));
        String name = (String) org.get("name");
        String address = (String) org.get("address");
        String email = (String) org.get("contact_email");
        String phone = (String) org.get("contact_phone");

        boolean orgConfigured = name != null && !name.isBlank()
            && !"Default Organization".equals(name.trim())
            && address != null && !address.isBlank()
            && ((email != null && !email.isBlank()) || (phone != null && !phone.isBlank()));

        Integer activeModules = jdbc.queryForObject("""
            SELECT COUNT(*) FROM organization_module om
            JOIN module m ON m.code = om.module_code
            WHERE om.org_id = ? AND om.status = 'active' AND m.is_active = TRUE
            """, Integer.class, orgId);
        int activeModulesCount = activeModules == null ? 0 : activeModules;

        Integer accounts = jdbc.queryForObject("""
            SELECT COUNT(DISTINCT a.id) FROM account a
            JOIN account_role ar ON ar.account_id = a.id
            JOIN role r ON r.id = ar.role_id
            WHERE a.org_id = ? AND r.code NOT IN ('OWNER', 'ORG_OWNER')
            """, Integer.class, orgId);
        int accountsCount = accounts == null ? 0 : accounts;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("setupCompleted", setupCompleted);
        result.put("organizationId", orgId);
        result.put("organizationName", name);
        result.put("organizationConfigured", orgConfigured);
        result.put("modulesConfigured", activeModulesCount > 0);
        result.put("activeModulesCount", activeModulesCount);
        result.put("accountsCount", accountsCount);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getOrganization(String orgId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
            SELECT id, name, org_type AS orgType, address,
                   contact_email AS contactEmail, contact_phone AS contactPhone,
                   status, COALESCE(setup_completed, FALSE) AS setupCompleted,
                   setup_completed_at AS setupCompletedAt,
                   created_at AS createdAt, updated_at AS updatedAt
            FROM organization
            WHERE id = ?
            """, orgId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.ORGANIZATION_NOT_FOUND);
        }
        Map<String, Object> row = new LinkedHashMap<>(rows.get(0));
        Object sc = row.get("setupCompleted");
        row.put("setupCompleted", Boolean.TRUE.equals(sc) || Integer.valueOf(1).equals(sc));
        return row;
    }

    @Transactional
    public Map<String, Object> updateOrganization(String orgId, Map<String, Object> payload, String actorId) {
        String name = str(payload.get("name"));
        String orgType = str(payload.get("orgType"));
        if (orgType == null) orgType = str(payload.get("org_type"));
        String address = str(payload.get("address"));
        String contactEmail = str(payload.get("contactEmail"));
        if (contactEmail == null) contactEmail = str(payload.get("contact_email"));
        String contactPhone = str(payload.get("contactPhone"));
        if (contactPhone == null) contactPhone = str(payload.get("contact_phone"));

        if (name == null || name.isBlank()) {
            throw new AppException(ErrorCode.ORGANIZATION_NAME_REQUIRED);
        }
        if (name.length() > 200) {
            throw new AppException(ErrorCode.ORGANIZATION_NAME_TOO_LONG);
        }
        String normalizedType = (orgType == null || orgType.isBlank())
            ? "school"
            : orgType.trim().toLowerCase(Locale.ROOT);
        if (!"school".equals(normalizedType) && !"center".equals(normalizedType)) {
            throw new AppException(ErrorCode.ORGANIZATION_TYPE_REQUIRED,
                "orgType must be school or center");
        }
        if (address != null && address.length() > 500) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Address must not exceed 500 characters");
        }
        if (contactEmail != null && !contactEmail.isBlank()
            && !contactEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new AppException(ErrorCode.EMAIL_INVALID);
        }
        if (contactPhone != null && contactPhone.length() > 30) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Contact phone must not exceed 30 characters");
        }

        int updated = jdbc.update("""
            UPDATE organization
            SET name = ?, org_type = ?, address = ?, contact_email = ?, contact_phone = ?
            WHERE id = ?
            """, name, normalizedType, address, contactEmail, contactPhone, orgId);
        if (updated == 0) {
            throw new AppException(ErrorCode.ORGANIZATION_NOT_FOUND);
        }

        jdbc.update("""
            INSERT INTO audit_log (id, org_id, actor_account_id, action, entity_type, entity_id, created_at)
            VALUES (?, ?, ?, 'ORGANIZATION_UPDATED', 'ORGANIZATION', ?, CURRENT_TIMESTAMP(3))
            """, UUID.randomUUID().toString(), orgId, actorId, orgId);

        return getOrganization(orgId);
    }

    @Transactional
    public Map<String, Object> completeSetup(String orgId, String actorId) {
        Map<String, Object> org = getOrganization(orgId);
        String name = (String) org.get("name");
        if (name == null || name.isBlank()) {
            throw new AppException(ErrorCode.SETUP_REQUIREMENTS_NOT_MET,
                "Organization name is required before completing setup");
        }
        Integer activeModules = jdbc.queryForObject("""
            SELECT COUNT(*) FROM organization_module om
            JOIN module m ON m.code = om.module_code
            WHERE om.org_id = ? AND om.status = 'active' AND m.is_active = TRUE
            """, Integer.class, orgId);
        if (activeModules == null || activeModules == 0) {
            throw new AppException(ErrorCode.SETUP_REQUIREMENTS_NOT_MET,
                "At least one module must be enabled before completing setup");
        }

        jdbc.update("""
            UPDATE organization
            SET setup_completed = TRUE, setup_completed_at = CURRENT_TIMESTAMP(3)
            WHERE id = ?
            """, orgId);

        jdbc.update("""
            INSERT INTO audit_log (id, org_id, actor_account_id, action, entity_type, entity_id, created_at)
            VALUES (?, ?, ?, 'SETUP_COMPLETED', 'ORGANIZATION', ?, CURRENT_TIMESTAMP(3))
            """, UUID.randomUUID().toString(), orgId, actorId, orgId);

        return getSetupStatus();
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
