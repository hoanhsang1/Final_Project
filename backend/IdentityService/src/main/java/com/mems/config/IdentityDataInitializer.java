package com.mems.config;

import com.mems.service.LicenseService;
import com.mems.service.PermissionCatalog;
import com.mems.service.RoleCatalog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Component
@Order(0)
public class IdentityDataInitializer implements ApplicationRunner {
    private record ModuleSeed(String code, String name, boolean core) {}

    private static final List<ModuleSeed> STANDARD_MODULES = List.of(
        new ModuleSeed("STUDENT_MANAGEMENT", "Quản lý đào tạo", false),
        new ModuleSeed("SCHEDULE_MANAGEMENT", "Quản lý lịch học", false),
        new ModuleSeed("FACILITY_MANAGEMENT", "Quản lý cơ sở vật chất", false),
        new ModuleSeed("TEACHER_ASSIGNMENT", "Phân công giáo viên", false)
    );
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final Environment env;
    private final LicenseService licenseService;

    public IdentityDataInitializer(JdbcTemplate jdbc, PasswordEncoder encoder, Environment env) {
        this(jdbc, encoder, env, null);
    }

    @Autowired
    public IdentityDataInitializer(JdbcTemplate jdbc, PasswordEncoder encoder, Environment env,
                                   LicenseService licenseService) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.env = env;
        this.licenseService = licenseService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (String role : RoleCatalog.REQUIRED_ORGANIZATION_ROLES) {
            jdbc.update("""
                INSERT INTO role(code,name,scope,description) VALUES (?,?,'organization',?)
                ON DUPLICATE KEY UPDATE name=VALUES(name)
                """, role, role, "Department access: " + role);
        }
        for (var permission : PermissionCatalog.ENTRIES) {
            jdbc.update("""
                INSERT INTO permission(code,description,name_vi,module_code,allowed_scopes,is_active) VALUES (?,?,?,?,?,TRUE)
                ON DUPLICATE KEY UPDATE description=VALUES(description), name_vi=VALUES(name_vi),
                    module_code=VALUES(module_code), allowed_scopes=VALUES(allowed_scopes), is_active=TRUE
                """, permission.code(), permission.description(), permission.nameVi(), permission.moduleCode(),
                String.join(",", new java.util.TreeSet<>(permission.allowedScopes())));
            jdbc.update("""
                INSERT INTO role_permission(role_id,permission_id)
                SELECT r.id,p.id FROM role r JOIN permission p ON p.code=?
                WHERE r.code = 'OWNER'
                ON DUPLICATE KEY UPDATE permission_id=VALUES(permission_id)
                """, permission.code());
        }
        // Vai trò tự phục vụ (học sinh, giáo viên kiểu cũ) có quyền SELF cố định.
        // Tài khoản STUDENT không đi qua chức danh nên role_permission là nguồn duy nhất.
        for (String role : new String[]{"STUDENT", "TEACHER"}) {
            for (String permission : new String[]{"student.self_view", "class.self_view", "schedule.self_view"}) {
                jdbc.update("""
                    INSERT INTO role_permission(role_id,permission_id)
                    SELECT r.id,p.id FROM role r JOIN permission p ON p.code=?
                    WHERE r.code=?
                    ON DUPLICATE KEY UPDATE permission_id=VALUES(permission_id)
                    """, permission, role);
            }
        }
        jdbc.update("""
            INSERT INTO role_permission(role_id,permission_id)
            SELECT r.id,p.id FROM role r JOIN permission p ON p.code='schedule.availability.self'
            WHERE r.code='TEACHER'
            ON DUPLICATE KEY UPDATE permission_id=VALUES(permission_id)
            """);
        for (var module : STANDARD_MODULES) {
            jdbc.update("""
                INSERT INTO module(code,name,is_active,is_core) VALUES (?,?,1,?)
                ON DUPLICATE KEY UPDATE name=VALUES(name), is_active=1, is_core=VALUES(is_core)
                """, module.code(), module.name(), module.core());
        }
        jdbc.update("""
            UPDATE module SET is_active=0
            WHERE code NOT IN ('STUDENT_MANAGEMENT','SCHEDULE_MANAGEMENT','FACILITY_MANAGEMENT','TEACHER_ASSIGNMENT')
            """);
        for (var bundle : PermissionCatalog.BUNDLES) {
            jdbc.update("""
                INSERT INTO permission_bundle(id,org_id,code,name,description,allowed_scopes,scope_type,is_active,is_system)
                SELECT ?,NULL,?,?,?,?,?,TRUE,TRUE FROM DUAL
                WHERE NOT EXISTS (SELECT 1 FROM permission_bundle WHERE code=?)
                """, UUID.randomUUID().toString(), bundle.code(), bundle.name(), bundle.description(),
                String.join(",", new java.util.TreeSet<>(bundle.allowedScopes())), bundle.scopeType(), bundle.code());
            jdbc.update("DELETE FROM permission_bundle_item WHERE bundle_id=(SELECT id FROM permission_bundle WHERE code=?)",
                bundle.code());
            for (String permission : new java.util.TreeSet<>(bundle.permissions())) {
                jdbc.update("""
                    INSERT INTO permission_bundle_item(bundle_id,permission_code)
                    SELECT id,? FROM permission_bundle WHERE code=?
                    ON DUPLICATE KEY UPDATE permission_code=VALUES(permission_code)
                    """, permission, bundle.code());
            }
        }
        bootstrapSingleTenant();
        activateBootstrapLicenseIfConfigured();
    }

    /**
     * Khởi tạo sạch cho mô hình triển khai độc lập (single-tenant / self-hosted):
     * Tự động chạy khi DB chưa có tài khoản OWNER nào (trừ khi BOOTSTRAP_ENABLED=false):
     * 1) Tạo bản ghi Organization duy nhất (mặc định "Default Organization" từ BOOTSTRAP_ORG_NAME).
     * 2) Kích hoạt sẵn các module chính từ BOOTSTRAP_MODULES.
     * 3) Tạo tài khoản OWNER gốc (mặc định admin / admin từ BOOTSTRAP_ADMIN_USERNAME & BOOTSTRAP_ADMIN_PASSWORD),
     *    mã hóa bằng PasswordEncoder của dự án.
     * Đảm bảo idempotent: chạy lại nhiều lần không tạo trùng và không ghi đè.
     */
    void bootstrapSingleTenant() {
        if (!env.getProperty("BOOTSTRAP_ENABLED", Boolean.class, true)) return;

        Integer existingOwners = jdbc.queryForObject("""
            SELECT COUNT(DISTINCT a.id) FROM account a
            JOIN account_role ar ON ar.account_id=a.id
            JOIN role r ON r.id=ar.role_id
            WHERE r.code IN ('OWNER','ORG_OWNER')
            """, Integer.class);
        if (existingOwners != null && existingOwners > 0) return;

        String username = firstNonBlank(
            "BOOTSTRAP_OWNER_USERNAME", "OWNER_BOOTSTRAP_USERNAME", "BOOTSTRAP_ADMIN_USERNAME", "ADMIN_USERNAME");
        username = (username == null) ? "owner" : username.trim();
        String email = firstNonBlank(
            "BOOTSTRAP_OWNER_EMAIL", "OWNER_BOOTSTRAP_EMAIL", "BOOTSTRAP_ADMIN_EMAIL", "ADMIN_EMAIL");
        email = (email == null) ? "owner@local.mems" : email.trim();
        String password = firstNonBlank(
            "BOOTSTRAP_OWNER_PASSWORD", "OWNER_BOOTSTRAP_PASSWORD", "BOOTSTRAP_ADMIN_PASSWORD", "ADMIN_BOOTSTRAP_PASSWORD", "ADMIN_PASSWORD");
        if (password == null || password.isBlank()) {
            throw new IllegalStateException(
                "BOOTSTRAP_OWNER_PASSWORD (or OWNER_BOOTSTRAP_PASSWORD) environment variable is required to bootstrap the initial OWNER account");
        }

        if (username.isBlank() || username.length() > 100
                || email.length() > 255
                || password.isEmpty() || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException(
                "Invalid bootstrap admin username, email or password (1-72 UTF-8 bytes)");
        }

        // Idempotent guard: không ghi đè hoặc tạo trùng nếu username/email đã tồn tại.
        var existingAccount = jdbc.queryForList(
            "SELECT id FROM account WHERE username=? OR email=?", String.class, username, email);
        if (!existingAccount.isEmpty()) return;

        String orgId = resolveOrCreateOrganization();
        activateBootstrapModules(orgId);

        boolean forceChange = env.getProperty("BOOTSTRAP_FORCE_PASSWORD_CHANGE", Boolean.class, false);
        String accountId = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO account(id,org_id,username,email,password_hash,status,must_change_password)
            VALUES (?,?,?,?,?,'active',?)
            """, accountId, orgId, username, email, encoder.encode(password), forceChange);
        jdbc.update("""
            INSERT INTO account_role(account_id,role_id)
            SELECT ?,id FROM role WHERE code='OWNER'
            """, accountId);
    }

    private void activateBootstrapLicenseIfConfigured() {
        String bootstrapLicense = env.getProperty("BOOTSTRAP_LICENSE_KEY", "").trim();
        if (bootstrapLicense.isBlank() || licenseService == null) return;

        var orgs = jdbc.queryForList(
            "SELECT id FROM organization WHERE status='active' ORDER BY created_at ASC LIMIT 1",
            String.class);
        if (orgs.isEmpty()) return;
        String orgId = orgs.get(0);

        Integer activeLicenses = jdbc.queryForObject(
            "SELECT COUNT(*) FROM organization_license WHERE org_id=? AND status='active'",
            Integer.class, orgId);
        if (activeLicenses == null || activeLicenses == 0) {
            licenseService.activateLicense(orgId, bootstrapLicense, "bootstrap");
        }
    }

    private String resolveOrCreateOrganization() {
        String configuredOrgId = firstNonBlank("BOOTSTRAP_ORG_ID", "OWNER_BOOTSTRAP_ORG_ID");
        configuredOrgId = configuredOrgId == null ? "" : configuredOrgId.trim();
        if (!configuredOrgId.isBlank()) {
            var existingById = jdbc.queryForList(
                "SELECT id FROM organization WHERE id=? AND status='active' FOR UPDATE",
                String.class, configuredOrgId);
            if (!existingById.isEmpty()) return configuredOrgId;
        } else {
            var existingAny = jdbc.queryForList(
                "SELECT id FROM organization WHERE status='active' LIMIT 1",
                String.class);
            if (!existingAny.isEmpty()) return existingAny.get(0);
        }

        String orgName = firstNonBlank("BOOTSTRAP_ORG_NAME", "ORG_NAME");
        orgName = (orgName == null) ? "Default Organization" : orgName.trim();
        if (orgName.length() > 200) {
            throw new IllegalStateException("BOOTSTRAP_ORG_NAME must not exceed 200 characters");
        }
        String rawType = firstNonBlank("BOOTSTRAP_ORG_TYPE", "ORG_TYPE");
        rawType = (rawType == null) ? "SCHOOL" : rawType.trim().toUpperCase(Locale.ROOT);
        if (!"SCHOOL".equals(rawType) && !"CENTER".equals(rawType)) {
            throw new IllegalStateException("BOOTSTRAP_ORG_TYPE must be SCHOOL or CENTER");
        }
        String orgId = configuredOrgId.isBlank() ? UUID.randomUUID().toString() : configuredOrgId;
        boolean setupCompleted = env.getProperty("BOOTSTRAP_SETUP_COMPLETED", Boolean.class, false);
        jdbc.update("""
            INSERT INTO organization(id,name,org_type,status,setup_completed)
            VALUES (?,?,?,'active',?)
            """, orgId, orgName, rawType.toLowerCase(Locale.ROOT), setupCompleted);
        return orgId;
    }

    private void activateBootstrapModules(String orgId) {
        String rawModules = env.getProperty("BOOTSTRAP_MODULES", "");
        if (rawModules.isBlank()) return;
        List<String> modules = Arrays.stream(rawModules.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .toList();
        for (String moduleCode : modules) {
            Integer found = jdbc.queryForObject(
                "SELECT COUNT(*) FROM module WHERE code=? AND is_active=TRUE", Integer.class, moduleCode);
            if (found == null || found == 0) {
                throw new IllegalStateException("Invalid BOOTSTRAP_MODULES entry: " + moduleCode);
            }
            Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM organization_module WHERE org_id=? AND module_code=?",
                Integer.class, orgId, moduleCode);
            if (exists != null && exists > 0) {
                jdbc.update(
                    "UPDATE organization_module SET status='active' WHERE org_id=? AND module_code=?",
                    orgId, moduleCode);
            } else {
                jdbc.update(
                    "INSERT INTO organization_module(org_id,module_code,status) VALUES (?,?,'active')",
                    orgId, moduleCode);
            }
        }
    }

    private String firstNonBlank(String... keys) {
        for (String key : keys) {
            String value = env.getProperty(key);
            if (value != null && !value.isBlank()) return value;
        }
        return null;
    }
}
