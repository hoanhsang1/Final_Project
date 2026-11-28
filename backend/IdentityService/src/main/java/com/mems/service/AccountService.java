package com.mems.service;

import com.mems.client.PeopleNotificationClient;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final PeopleNotificationClient notificationClient;
    private final SecureRandom random = new SecureRandom();

    public AccountService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this(jdbc, passwordEncoder, null);
    }

    @Autowired
    public AccountService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder,
                          @Autowired(required = false) PeopleNotificationClient notificationClient) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.notificationClient = notificationClient;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAccounts(
            int page, int size, String organizationId, String role, String status, String keyword, String sort
    ) {
        if (page < 1) page = 1;
        if (size < 1) size = 20;

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (organizationId != null && !organizationId.isBlank()) {
            where.append(" AND a.org_id = ?");
            params.add(organizationId.trim());
        }

        if (role != null && !role.isBlank()) {
            where.append(" AND r.code = ?");
            params.add(role.trim());
        }

        if (status != null && !status.isBlank()) {
            String[] statuses = status.split(",");
            where.append(" AND a.status IN (");
            for (int i = 0; i < statuses.length; i++) {
                if (i > 0) where.append(", ");
                where.append("?");
                params.add(statuses[i].trim().toLowerCase());
            }
            where.append(")");
        }

        if (keyword != null && !keyword.isBlank()) {
            where.append(" AND (LOWER(a.username) LIKE ? OR LOWER(a.email) LIKE ? OR LOWER(o.name) LIKE ?)");
            String k = "%" + keyword.trim().toLowerCase() + "%";
            params.add(k);
            params.add(k);
            params.add(k);
        }

        String countSql = "SELECT COUNT(DISTINCT a.id) FROM account a " +
                          "LEFT JOIN organization o ON o.id = a.org_id " +
                          "LEFT JOIN account_role ar ON ar.account_id = a.id " +
                          "LEFT JOIN role r ON r.id = ar.role_id " +
                          where;
        Long total = jdbc.queryForObject(countSql, Long.class, params.toArray());
        if (total == null) total = 0L;

        String orderBy = " ORDER BY a.username ASC ";
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            String field = parts[0].trim();
            String dir = parts.length > 1 && parts[1].trim().equalsIgnoreCase("desc") ? "DESC" : "ASC";
            if ("username".equalsIgnoreCase(field)) {
                orderBy = " ORDER BY a.username " + dir;
            } else if ("created_at".equalsIgnoreCase(field)) {
                orderBy = " ORDER BY a.created_at " + dir;
            } else if ("status".equalsIgnoreCase(field)) {
                orderBy = " ORDER BY a.status " + dir;
            } else if ("email".equalsIgnoreCase(field)) {
                orderBy = " ORDER BY a.email " + dir;
            }
        }

        int offset = (page - 1) * size;
        String querySql = "SELECT a.id, a.username, a.email, a.username AS full_name, " +
                          "a.org_id AS organization_id, o.name AS organization_name, " +
                          "COALESCE(r.code, 'STAFF') AS role, a.status, a.created_at, a.last_login_at " +
                          "FROM account a " +
                          "LEFT JOIN organization o ON o.id = a.org_id " +
                          "LEFT JOIN account_role ar ON ar.account_id = a.id " +
                          "LEFT JOIN role r ON r.id = ar.role_id " +
                          where +
                          orderBy + " LIMIT ? OFFSET ?";

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(size);
        queryParams.add(offset);

        List<Map<String, Object>> items = jdbc.queryForList(querySql, queryParams.toArray());

        return Map.of(
            "items", items,
            "total", total,
            "page", page,
            "size", size
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAccount(String accountId) {
        List<Map<String, Object>> items = jdbc.queryForList(
            """
            SELECT a.id, a.username, a.email, a.username AS full_name,
                   a.org_id AS organization_id, o.name AS organization_name,
                   COALESCE(r.code, 'STAFF') AS role, a.status, a.created_at, a.last_login_at
            FROM account a
            LEFT JOIN organization o ON o.id = a.org_id
            LEFT JOIN account_role ar ON ar.account_id = a.id
            LEFT JOIN role r ON r.id = ar.role_id
            WHERE a.id = ?
            """,
            accountId
        );

        if (items.isEmpty()) {
            throw new AppException(ErrorCode.ACCOUNT_NOT_FOUND);
        }

        return items.get(0);
    }

    @Transactional
    public Map<String, Object> createAccount(Map<String, Object> payload) {
        String email = payload.get("email") != null ? payload.get("email").toString().trim() : null;
        String role = payload.get("role") != null ? payload.get("role").toString().trim() : null;
        String orgId = payload.get("organization_id") != null ? payload.get("organization_id").toString().trim() : null;

        if (email == null || email.isBlank()) {
            throw new AppException(ErrorCode.EMAIL_REQUIRED);
        }
        if (role == null || role.isBlank()) {
            throw new AppException(ErrorCode.ROLE_REQUIRED);
        }
        // Owner và role legacy do tổ chức/People quản lý, không cấp từ console nền tảng.
        String normalizedRole = RoleCatalog.normalize(role);
        if (!RoleCatalog.PLATFORM_CREATABLE.contains(normalizedRole)) {
            throw new AppException(ErrorCode.ROLE_NOT_ASSIGNABLE,
                "Role " + normalizedRole + " is not assignable from the platform console");
        }
        role = normalizedRole;

        Integer existingEmail = jdbc.queryForObject(
            "SELECT COUNT(*) FROM account WHERE email = ?", Integer.class, email
        );
        if (existingEmail != null && existingEmail > 0) {
            throw new AppException(ErrorCode.EMAIL_EXISTS);
        }

        // Generate username
        String baseUsername = email.contains("@") ? email.substring(0, email.indexOf('@')).replaceAll("[^a-zA-Z0-9_.-]", "") : email;
        if (baseUsername.isBlank()) baseUsername = "user";
        String username = baseUsername;
        int attempt = 1;
        while (Boolean.TRUE.equals(jdbc.queryForObject("SELECT COUNT(*) > 0 FROM account WHERE username = ?", Boolean.class, username))) {
            username = baseUsername + attempt;
            attempt++;
        }

        // Find role
        List<Long> roleIds = jdbc.queryForList("SELECT id FROM role WHERE code = ?", Long.class, role);
        if (roleIds.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_ROLE, "Invalid role: " + role);
        }
        Long roleId = roleIds.get(0);

        String accountId = UUID.randomUUID().toString();
        String tempPassword = generateTemporaryPassword();

        jdbc.update(
            """
            INSERT INTO account (id, org_id, username, email, password_hash, status, must_change_password)
            VALUES (?, ?, ?, ?, ?, 'active', TRUE)
            """,
            accountId, orgId, username, email, passwordEncoder.encode(tempPassword)
        );

        jdbc.update("INSERT INTO account_role (account_id, role_id) VALUES (?, ?)", accountId, roleId);

        Map<String, Object> created = new LinkedHashMap<>(getAccount(accountId));
        created.put("temporaryPassword", tempPassword);
        return created;
    }

    @Transactional
    public void updateStatus(String accountId, String status, String reason) {
        if (status == null || (!status.equalsIgnoreCase("active") && !status.equalsIgnoreCase("locked") && !status.equalsIgnoreCase("disabled"))) {
            throw new AppException(ErrorCode.ACCOUNT_STATUS_INVALID);
        }
        int rows = jdbc.update("UPDATE account SET status = ? WHERE id = ?", status.toLowerCase(), accountId);
        if (rows == 0) {
            throw new AppException(ErrorCode.ACCOUNT_NOT_FOUND);
        }
        // Khoá/vô hiệu hoá phải cắt mọi phiên refresh đang mở.
        if (!"active".equalsIgnoreCase(status)) {
            revokeSessions(accountId);
        }
    }

    @Transactional
    public void updateRole(String accountId, String role) {
        if (role == null || role.isBlank()) {
            throw new AppException(ErrorCode.ROLE_REQUIRED);
        }
        String target = RoleCatalog.normalize(role);
        if (!RoleCatalog.PLATFORM_CREATABLE.contains(target)) {
            throw new AppException(ErrorCode.ROLE_NOT_ASSIGNABLE,
                "Role " + target + " is managed by the organization (PeopleService)");
        }

        List<Long> roleIds = jdbc.queryForList("SELECT id FROM role WHERE code = ?", Long.class, target);
        if (roleIds.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_ROLE, "Invalid role: " + target);
        }
        Long roleId = roleIds.get(0);

        Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM account WHERE id = ?", Integer.class, accountId);
        if (exists == null || exists == 0) {
            throw new AppException(ErrorCode.ACCOUNT_NOT_FOUND);
        }

        // Employee và self-service có nguồn quyền khác nhau; đổi chéo lớp do People quyết định.
        List<String> current = jdbc.queryForList("""
            SELECT r.code FROM account_role ar JOIN role r ON r.id = ar.role_id
            WHERE ar.account_id = ? ORDER BY r.code
            """, String.class, accountId);
        if (!current.isEmpty() && !RoleCatalog.sameAccessClass(current.get(0), target)) {
            throw new AppException(ErrorCode.ROLE_NOT_ASSIGNABLE,
                "Role changes between employee and self-service accounts are managed by the organization");
        }

        jdbc.update("DELETE FROM account_role WHERE account_id = ?", accountId);
        jdbc.update("INSERT INTO account_role (account_id, role_id) VALUES (?, ?)", accountId, roleId);
        // Quyền trong token cũ phụ thuộc role; thu hồi phiên để buộc đăng nhập lại.
        revokeSessions(accountId);
    }

    @Transactional
    public Map<String, String> resetPassword(String accountId, String newPassword) {
        Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM account WHERE id = ?", Integer.class, accountId);
        if (exists == null || exists == 0) {
            throw new AppException(ErrorCode.ACCOUNT_NOT_FOUND);
        }

        if (newPassword != null && !newPassword.isBlank()) {
            PasswordPolicy.validate(newPassword);
            jdbc.update("UPDATE account SET password_hash = ?, must_change_password = TRUE WHERE id = ?",
                passwordEncoder.encode(newPassword), accountId);
            revokeSessions(accountId);
            notifyPasswordReset(accountId);
            return Map.of();
        }

        String tempPassword = generateTemporaryPassword();
        jdbc.update("UPDATE account SET password_hash = ?, must_change_password = TRUE WHERE id = ?",
            passwordEncoder.encode(tempPassword), accountId);
        revokeSessions(accountId);
        notifyPasswordReset(accountId);
        return Map.of("temporaryPassword", tempPassword);
    }

    private void notifyPasswordReset(String accountId) {
        if (notificationClient == null) return;
        try {
            String orgId = jdbc.queryForObject("SELECT org_id FROM account WHERE id = ?", String.class, accountId);
            if (orgId == null || orgId.isBlank()) return;
            notificationClient.notify(orgId, accountId, "PASSWORD_RESET",
                "Mật khẩu đã được đặt lại",
                "Mật khẩu tài khoản của bạn đã được đặt lại. Vui lòng đăng nhập và đổi mật khẩu.",
                "ACCOUNT", accountId);
        } catch (RuntimeException ex) {
            log.warn("Failed to send password reset notification accountId={}: {}", accountId, ex.toString());
        }
    }

    /** Đặt lại mật khẩu phải thu hồi mọi phiên đăng nhập cũ. */
    private void revokeSessions(String accountId) {
        jdbc.update("UPDATE refresh_token SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL",
            Timestamp.from(Instant.now()), accountId);
    }

    /** HR-02: 144 bit ngẫu nhiên, đủ dài cho chính sách mật khẩu (12 ký tự) và không đoán được. */
    private String generateTemporaryPassword() {
        byte[] bytes = new byte[18];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}

