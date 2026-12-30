package com.mems.repository;

import com.mems.service.PermissionCatalog.BundleDefinition;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

@Repository
public class PermissionBundleRepository {
    private final JdbcTemplate jdbc;

    public PermissionBundleRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BundleDefinition> listBundles(String orgId, String q, String scopeType, boolean activeOnly) {
        StringBuilder sql = new StringBuilder("""
            SELECT id, org_id, code, name, description, allowed_scopes, scope_type, is_active, is_system
            FROM permission_bundle
            WHERE (org_id IS NULL OR org_id = ?)
            """);
        List<Object> args = new java.util.ArrayList<>();
        args.add(orgId == null ? "" : orgId);

        if (activeOnly) {
            sql.append(" AND is_active = TRUE ");
        }
        if (scopeType != null && !scopeType.isBlank()) {
            sql.append(" AND scope_type = ? ");
            args.add(scopeType.trim().toUpperCase());
        }
        if (q != null && !q.isBlank()) {
            sql.append(" AND (LOWER(name) LIKE ? OR LOWER(code) LIKE ? OR LOWER(COALESCE(description,'')) LIKE ?) ");
            String term = "%" + q.trim().toLowerCase() + "%";
            args.add(term);
            args.add(term);
            args.add(term);
        }
        sql.append(" ORDER BY is_system DESC, is_active DESC, name ASC ");

        return jdbc.query(sql.toString(), (rs, n) -> mapBundle(rs), args.toArray());
    }

    public BundleDefinition findById(String id) {
        List<BundleDefinition> rows = jdbc.query("""
            SELECT id, org_id, code, name, description, allowed_scopes, scope_type, is_active, is_system
            FROM permission_bundle WHERE id = ?
            """, (rs, n) -> mapBundle(rs), id);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public BundleDefinition findByCode(String code) {
        List<BundleDefinition> rows = jdbc.query("""
            SELECT id, org_id, code, name, description, allowed_scopes, scope_type, is_active, is_system
            FROM permission_bundle WHERE code = ?
            """, (rs, n) -> mapBundle(rs), code);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public BundleDefinition create(String orgId, String code, String name, String description,
                                   String scopeType, Set<String> permissions, String actorId) {
        String id = UUID.randomUUID().toString();
        String allowedScopes = "ORGANIZATION".equals(scopeType)
            ? "ORGANIZATION" : "DEPARTMENT,ORGANIZATION";
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO permission_bundle
                (id, org_id, code, name, description, allowed_scopes, scope_type, is_active, is_system, created_by, created_at)
            VALUES (?,?,?,?,?,?,?,TRUE,FALSE,?,?)
            """, id, orgId, code, name, description, allowedScopes, scopeType, actorId, now);
        replaceItems(id, permissions);
        return findById(id);
    }

    public BundleDefinition update(String id, String name, String description, String scopeType,
                                   Set<String> permissions, String actorId) {
        String allowedScopes = "ORGANIZATION".equals(scopeType)
            ? "ORGANIZATION" : "DEPARTMENT,ORGANIZATION";
        jdbc.update("""
            UPDATE permission_bundle
            SET name = ?, description = ?, allowed_scopes = ?, scope_type = ?, updated_by = ?, updated_at = ?
            WHERE id = ?
            """, name, description, allowedScopes, scopeType, actorId, Timestamp.from(Instant.now()), id);
        replaceItems(id, permissions);
        return findById(id);
    }

    public BundleDefinition setActive(String id, boolean active, String actorId) {
        jdbc.update("""
            UPDATE permission_bundle SET is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?
            """, active, actorId, Timestamp.from(Instant.now()), id);
        return findById(id);
    }

    private void replaceItems(String bundleId, Set<String> permissions) {
        jdbc.update("DELETE FROM permission_bundle_item WHERE bundle_id = ?", bundleId);
        if (permissions == null) return;
        for (String perm : new TreeSet<>(permissions)) {
            jdbc.update("INSERT INTO permission_bundle_item(bundle_id, permission_code) VALUES (?, ?)",
                bundleId, perm);
        }
    }

    private BundleDefinition mapBundle(java.sql.ResultSet rs) throws java.sql.SQLException {
        String id = rs.getString("id");
        List<String> perms = jdbc.queryForList(
            "SELECT permission_code FROM permission_bundle_item WHERE bundle_id = ? ORDER BY permission_code",
            String.class, id);
        String rawScopes = rs.getString("allowed_scopes");
        Set<String> scopes = rawScopes == null || rawScopes.isBlank()
            ? Set.of("DEPARTMENT", "ORGANIZATION")
            : new LinkedHashSet<>(Arrays.stream(rawScopes.split(","))
                .map(String::trim).filter(s -> !s.isEmpty()).toList());
        return new BundleDefinition(
            id,
            rs.getString("org_id"),
            rs.getString("code"),
            rs.getString("name"),
            rs.getString("description"),
            new LinkedHashSet<>(perms),
            scopes,
            rs.getString("scope_type"),
            rs.getBoolean("is_active"),
            rs.getBoolean("is_system")
        );
    }
}
