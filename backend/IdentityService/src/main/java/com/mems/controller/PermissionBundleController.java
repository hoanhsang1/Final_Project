package com.mems.controller;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.PermissionBundleService;
import com.mems.service.PermissionCatalog.BundleDefinition;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/permission-packages")
@PreAuthorize("isAuthenticated()")
public class PermissionBundleController {

    public record PackageRequest(String code, String name, String description,
                                 String scopeType, Set<String> permissions) {}
    public record CloneRequest(String name) {}
    public record StatusRequest(boolean active) {}

    private final PermissionBundleService service;

    public PermissionBundleController(PermissionBundleService service) {
        this.service = service;
    }

    @GetMapping
    public List<BundleDefinition> list(Authentication auth,
                                       @RequestParam(required = false) String q,
                                       @RequestParam(required = false) String scopeType,
                                       @RequestParam(defaultValue = "false") boolean activeOnly) {
        Jwt jwt = requireJwt(auth);
        requireReadAuthority(jwt);
        return service.list(jwt.getClaimAsString("orgId"), q, scopeType, activeOnly);
    }

    @PostMapping
    public ResponseEntity<BundleDefinition> create(Authentication auth, @RequestBody PackageRequest req) {
        Jwt jwt = requireJwt(auth);
        requireManageAuthority(jwt);
        BundleDefinition created = service.create(
            jwt.getClaimAsString("orgId"),
            jwt.getSubject(),
            isOwner(jwt),
            permissionsOf(jwt),
            scopesOf(jwt),
            req.code(), req.name(), req.description(), req.scopeType(), req.permissions());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public BundleDefinition update(Authentication auth, @PathVariable String id, @RequestBody PackageRequest req) {
        Jwt jwt = requireJwt(auth);
        requireManageAuthority(jwt);
        return service.update(
            jwt.getClaimAsString("orgId"),
            id,
            jwt.getSubject(),
            isOwner(jwt),
            permissionsOf(jwt),
            scopesOf(jwt),
            req.name(), req.description(), req.scopeType(), req.permissions());
    }

    @PostMapping("/{id}/clone")
    public ResponseEntity<BundleDefinition> clonePackage(Authentication auth, @PathVariable String id,
                                                         @RequestBody(required = false) CloneRequest req) {
        Jwt jwt = requireJwt(auth);
        requireManageAuthority(jwt);
        BundleDefinition cloned = service.cloneBundle(
            jwt.getClaimAsString("orgId"),
            id,
            jwt.getSubject(),
            isOwner(jwt),
            permissionsOf(jwt),
            scopesOf(jwt),
            req == null ? null : req.name());
        return ResponseEntity.status(HttpStatus.CREATED).body(cloned);
    }

    @PatchMapping("/{id}/status")
    public BundleDefinition setStatus(Authentication auth, @PathVariable String id, @RequestBody StatusRequest req) {
        Jwt jwt = requireJwt(auth);
        requireManageAuthority(jwt);
        return service.setActive(jwt.getClaimAsString("orgId"), id, req.active(), jwt.getSubject(), isOwner(jwt));
    }

    private Jwt requireJwt(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return jwt;
    }

    private boolean isOwner(Jwt jwt) {
        String role = jwt.getClaimAsString("role");
        if ("OWNER".equals(role)) return true;
        List<String> roles = jwt.getClaimAsStringList("roles");
        return roles != null && roles.contains("OWNER");
    }

    private Set<String> permissionsOf(Jwt jwt) {
        List<String> list = jwt.getClaimAsStringList("permissions");
        return list == null ? Set.of() : new HashSet<>(list);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Set<String>> scopesOf(Jwt jwt) {
        Object raw = jwt.getClaim("permissionScopes");
        if (!(raw instanceof Map<?, ?> map)) return Map.of();
        Map<String, Set<String>> result = new HashMap<>();
        for (var entry : map.entrySet()) {
            if (entry.getKey() != null && entry.getValue() instanceof Collection<?> col) {
                Set<String> s = new HashSet<>();
                for (Object item : col) {
                    if (item != null) s.add(item.toString());
                }
                result.put(entry.getKey().toString(), s);
            }
        }
        return result;
    }

    private void requireReadAuthority(Jwt jwt) {
        if (isOwner(jwt)) return;
        Set<String> perms = permissionsOf(jwt);
        if (perms.contains("permission_package.manage") || perms.contains("position.view")
            || perms.contains("position.manage")) {
            return;
        }
        throw new AppException(ErrorCode.FORBIDDEN, "Không có quyền xem danh sách gói quyền");
    }

    private void requireManageAuthority(Jwt jwt) {
        if (isOwner(jwt)) return;
        Set<String> perms = permissionsOf(jwt);
        if (perms.contains("permission_package.manage") || perms.contains("position.manage")) {
            return;
        }
        throw new AppException(ErrorCode.FORBIDDEN, "Không có quyền quản lý gói quyền");
    }
}
