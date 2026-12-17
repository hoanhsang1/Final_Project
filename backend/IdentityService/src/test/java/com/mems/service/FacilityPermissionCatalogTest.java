package com.mems.service;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class FacilityPermissionCatalogTest {
    private static Map<String, PermissionCatalog.PermissionDefinition> byCode() {
        return PermissionCatalog.ENTRIES.stream()
            .collect(Collectors.toMap(PermissionCatalog.PermissionDefinition::code, d -> d));
    }

    @Test
    void catalogContainsRepairAndStockPermissions() {
        Map<String, PermissionCatalog.PermissionDefinition> codes = byCode();
        assertThat(codes).containsKeys(
            "facility.computer.manage", "facility.computer.repair",
            "facility.stock.view", "facility.stock.manage",
            "facility.repair.assign", "facility.repair.approve_cost",
            "facility.repair.settings", "facility.report.view");
        assertThat(codes.get("facility.stock.manage").moduleCode()).isEqualTo("FACILITY_MANAGEMENT");
    }

    @Test
    void bundleGrantsOperationalPermissionsButNotHeadOnlyOnes() {
        var bundle = PermissionCatalog.BUNDLES.stream()
            .filter(b -> b.code().equals("FACILITY_MANAGEMENT")).findFirst().orElseThrow();
        assertThat(bundle.permissions()).contains(
            "facility.computer.manage", "facility.computer.repair",
            "facility.stock.view", "facility.report.view");
        assertThat(bundle.permissions()).doesNotContain(
            "facility.stock.manage", "facility.repair.assign",
            "facility.repair.approve_cost", "facility.repair.settings");
    }

    @Test
    void newCodesAllowOrganizationAndDepartmentScopes() {
        Map<String, PermissionCatalog.PermissionDefinition> codes = byCode();
        for (String code : List.of(
                "facility.computer.manage", "facility.computer.repair",
                "facility.stock.view", "facility.stock.manage",
                "facility.repair.assign", "facility.repair.approve_cost",
                "facility.repair.settings", "facility.report.view")) {
            assertThat(codes.get(code).allowedScopes())
                .as(code)
                .containsExactlyInAnyOrder("ORGANIZATION", "DEPARTMENT");
        }
    }
}
