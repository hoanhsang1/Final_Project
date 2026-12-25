package com.mems.controller;

import com.mems.service.LicenseService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/internal/orgs")
public class InternalOrganizationController {

    private final LicenseService licenseService;

    public InternalOrganizationController(LicenseService licenseService) {
        this.licenseService = licenseService;
    }

    /**
     * Returns module codes that are currently ENABLED under a valid, non-expired License.
     */
    @GetMapping("/{orgId}/modules")
    public List<String> getActiveModules(@PathVariable String orgId) {
        return licenseService.getEnabledModuleCodes(orgId);
    }

    /**
     * Returns all active catalog modules with License-derived status (ENABLED/DISABLED/EXPIRED/INVALID).
     */
    @GetMapping("/{orgId}/modules/status")
    public List<Map<String, Object>> getModuleStatus(@PathVariable String orgId) {
        return licenseService.resolveModuleStatuses(orgId);
    }
}


