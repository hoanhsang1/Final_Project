package com.mems.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Canonical role catalog rules shared by Identity and the platform console (AUTH-06). */
class RoleCatalogTest {

    @Test
    @DisplayName("normalize trims and upper-cases, null stays null")
    void normalizeTrimsAndUpperCases() {
        assertThat(RoleCatalog.normalize("  manager ")).isEqualTo("MANAGER");
        assertThat(RoleCatalog.normalize(null)).isNull();
    }

    @Test
    @DisplayName("OWNER is recognized and legacy roles are removed")
    void ownerClassAndRemovedLegacyRoles() {
        assertThat(RoleCatalog.isOwner("owner")).isTrue();
        assertThat(RoleCatalog.isOwner("ORG_OWNER")).isFalse();
        assertThat(RoleCatalog.isOwner("MANAGER")).isFalse();
    }

    @Test
    @DisplayName("legacy roles are no longer present in catalog")
    void legacyRolesAreRemoved() {
        assertThat(RoleCatalog.LEGACY_ROLES).isEmpty();
        assertThat(RoleCatalog.PLATFORM_CREATABLE)
            .doesNotContain("ACADEMIC_STAFF", "FACILITY_STAFF", "ORG_ADMIN", "ORG_OWNER", "SUPER_ADMIN");
    }

    @Test
    @DisplayName("sameAccessClass only matches employee↔employee and self↔self")
    void sameAccessClassGroups() {
        assertThat(RoleCatalog.sameAccessClass("STAFF", "MANAGER")).isTrue();
        assertThat(RoleCatalog.sameAccessClass("STUDENT", "TEACHER")).isTrue();
        assertThat(RoleCatalog.sameAccessClass("STAFF", "STUDENT")).isFalse();
        assertThat(RoleCatalog.sameAccessClass("MANAGER", "OWNER")).isFalse();
    }

    @Test
    @DisplayName("required organization roles cover exactly the 5 active MEMS roles")
    void requiredRolesCoverRuntimeSet() {
        assertThat(RoleCatalog.REQUIRED_ORGANIZATION_ROLES)
            .containsExactlyInAnyOrder("OWNER", "MANAGER", "STAFF", "STUDENT", "TEACHER");
        assertThat(RoleCatalog.PLATFORM_CREATABLE)
            .containsExactlyInAnyOrder("MANAGER", "STAFF", "STUDENT", "TEACHER");
    }
}
