package com.mems.controller;
import com.mems.service.PermissionBundleService;
import com.mems.service.PermissionCatalog;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/internal/permissions")
public class InternalPermissionController {
    private final PermissionBundleService bundleService;

    public InternalPermissionController(PermissionBundleService bundleService) {
        this.bundleService = bundleService;
    }

    @GetMapping
    public List<PermissionCatalog.PermissionDefinition> permissions() { return PermissionCatalog.ENTRIES; }

    /** Bundle để PeopleService mở rộng quyền của chức vụ (đọc từ DB để hỗ trợ gói động). */
    @GetMapping("/bundles")
    public List<PermissionCatalog.BundleDefinition> bundles(@RequestParam(required = false) String orgId) {
        return bundleService.list(orgId, null, null, true);
    }
}
