package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.PermissionBundleRepository;
import com.mems.service.PermissionCatalog.BundleDefinition;
import com.mems.service.PermissionCatalog.PermissionDefinition;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PermissionBundleService {
    private final PermissionBundleRepository repo;

    public PermissionBundleService(PermissionBundleRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<BundleDefinition> list(String orgId, String q, String scopeType, boolean activeOnly) {
        List<BundleDefinition> fromDb = repo.listBundles(orgId, q, scopeType, activeOnly);
        if (!fromDb.isEmpty() || q != null || scopeType != null) {
            return fromDb;
        }
        return PermissionCatalog.BUNDLES;
    }

    @Transactional
    public BundleDefinition create(String orgId, String actorId, boolean isOwner,
                                   Set<String> actorPermissions, Map<String, Set<String>> actorScopes,
                                   String code, String name, String description,
                                   String scopeType, Set<String> permissions) {
        if (name == null || name.isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Tên gói quyền không được để trống");
        }
        String normalizedScope = normalizeScope(scopeType);
        Set<String> validatedPerms = validatePermissionsForScope(
            normalizedScope, permissions, isOwner, actorPermissions, actorScopes);

        String finalCode = (code == null || code.isBlank())
            ? "PKG_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()
            : code.trim().toUpperCase().replaceAll("[^A-Z0-9_]", "_");
        if (repo.findByCode(finalCode) != null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Mã gói quyền đã tồn tại: " + finalCode);
        }
        return repo.create(orgId, finalCode, name.trim(),
            description == null ? null : description.trim(), normalizedScope, validatedPerms, actorId);
    }

    @Transactional
    public BundleDefinition update(String orgId, String id, String actorId, boolean isOwner,
                                   Set<String> actorPermissions, Map<String, Set<String>> actorScopes,
                                   String name, String description, String scopeType, Set<String> permissions) {
        BundleDefinition existing = requireOwnedOrEditable(orgId, id);
        if (name == null || name.isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Tên gói quyền không được để trống");
        }
        String normalizedScope = scopeType == null ? existing.scopeType() : normalizeScope(scopeType);
        Set<String> validatedPerms = validatePermissionsForScope(
            normalizedScope, permissions, isOwner, actorPermissions, actorScopes);
        return repo.update(id, name.trim(), description == null ? null : description.trim(),
            normalizedScope, validatedPerms, actorId);
    }

    @Transactional
    public BundleDefinition cloneBundle(String orgId, String id, String actorId, boolean isOwner,
                                        Set<String> actorPermissions, Map<String, Set<String>> actorScopes,
                                        String newName) {
        BundleDefinition source = repo.findById(id);
        if (source == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Không tìm thấy gói quyền nguồn");
        }
        if (source.orgId() != null && !source.orgId().equals(orgId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Không có quyền nhân bản gói của tổ chức khác");
        }
        String targetName = (newName == null || newName.isBlank())
            ? source.name() + " (Bản sao)" : newName.trim();
        Set<String> validated = validatePermissionsForScope(
            source.scopeType(), source.permissions(), isOwner, actorPermissions, actorScopes);
        String code = "PKG_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return repo.create(orgId, code, targetName, source.description(), source.scopeType(), validated, actorId);
    }

    @Transactional
    public BundleDefinition setActive(String orgId, String id, boolean active, String actorId, boolean isOwner) {
        BundleDefinition existing = requireOwnedOrEditable(orgId, id);
        if ("ORGANIZATION".equals(existing.scopeType()) && !isOwner) {
            throw new AppException(ErrorCode.FORBIDDEN, "Chỉ chủ tổ chức mới được thay đổi gói toàn tổ chức");
        }
        return repo.setActive(id, active, actorId);
    }

    private BundleDefinition requireOwnedOrEditable(String orgId, String id) {
        BundleDefinition existing = repo.findById(id);
        if (existing == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Không tìm thấy gói quyền");
        }
        if (existing.orgId() != null && !existing.orgId().equals(orgId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Không có quyền thao tác gói của tổ chức khác");
        }
        return existing;
    }

    private String normalizeScope(String scopeType) {
        if (scopeType == null || scopeType.isBlank()) return PermissionCatalog.SCOPE_DEPARTMENT;
        String upper = scopeType.trim().toUpperCase();
        if (!PermissionCatalog.SCOPE_DEPARTMENT.equals(upper)
            && !PermissionCatalog.SCOPE_ORGANIZATION.equals(upper)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Phạm vi gói quyền phải là DEPARTMENT hoặc ORGANIZATION");
        }
        return upper;
    }

    private Set<String> validatePermissionsForScope(String scopeType, Set<String> permissions,
                                                    boolean isOwner, Set<String> actorPermissions,
                                                    Map<String, Set<String>> actorScopes) {
        if ("ORGANIZATION".equals(scopeType) && !isOwner) {
            // Người tạo gói toàn tổ chức phải có quyền phạm vi ORGANIZATION
            boolean hasOrgManageScope = actorScopes != null
                && actorScopes.getOrDefault("permission_package.manage", Set.of()).contains("ORGANIZATION");
            if (!hasOrgManageScope) {
                throw new AppException(ErrorCode.FORBIDDEN,
                    "Chỉ người có thẩm quyền toàn tổ chức mới được tạo hoặc gán gói quyền toàn tổ chức");
            }
        }

        if (permissions == null || permissions.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Gói quyền phải chứa ít nhất 1 quyền");
        }

        Map<String, PermissionDefinition> catalog = PermissionCatalog.ENTRIES.stream()
            .collect(Collectors.toMap(PermissionDefinition::code, p -> p));

        Set<String> result = new LinkedHashSet<>();
        for (String code : permissions) {
            if (code == null || code.isBlank()) continue;
            PermissionDefinition def = catalog.get(code.trim());
            if (def == null) {
                throw new AppException(ErrorCode.VALIDATION_ERROR, "Mã quyền không tồn tại: " + code);
            }
            if (PermissionCatalog.SCOPE_DEPARTMENT.equals(scopeType)
                && !def.allowedScopes().contains(PermissionCatalog.SCOPE_DEPARTMENT)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Quyền '" + def.nameVi() + "' chỉ thuộc phạm vi toàn tổ chức, không thể đưa vào gói phòng ban");
            }
            if (!isOwner && (actorPermissions == null || !actorPermissions.contains(def.code()))) {
                throw new AppException(ErrorCode.FORBIDDEN,
                    "Không thể thêm quyền '" + def.nameVi() + "' vượt quá quyền bạn đang nắm giữ");
            }
            result.add(def.code());
        }
        return result;
    }
}
