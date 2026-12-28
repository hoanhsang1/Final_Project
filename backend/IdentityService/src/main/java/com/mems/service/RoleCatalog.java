package com.mems.service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Canonical role catalog (Single-Organization MEMS).
 *
 * <p>Chỉ duy trì 5 role đang sử dụng: OWNER, MANAGER, STAFF, TEACHER, STUDENT.
 * Các role legacy không còn sử dụng (ORG_OWNER, ORG_ADMIN, ACADEMIC_STAFF,
 * FACILITY_STAFF, SUPER_ADMIN) đã được loại bỏ.</p>
 */
public final class RoleCatalog {
    public static final String OWNER = "OWNER";
    public static final String MANAGER = "MANAGER";
    public static final String STAFF = "STAFF";
    public static final String STUDENT = "STUDENT";
    public static final String TEACHER = "TEACHER";

    public static final List<String> REQUIRED_ORGANIZATION_ROLES =
        List.of(OWNER, MANAGER, STAFF, STUDENT, TEACHER);

    public static final Set<String> OWNER_ROLES = Set.of(OWNER);
    public static final Set<String> EMPLOYEE_ROLES = Set.of(MANAGER, STAFF);
    public static final Set<String> SELF_ROLES = Set.of(STUDENT, TEACHER);
    public static final Set<String> LEGACY_ROLES = Set.of();

    /** Role được phép cấp cho nhân sự / học viên của tổ chức. */
    public static final Set<String> PLATFORM_CREATABLE =
        Set.of(MANAGER, STAFF, STUDENT, TEACHER);

    private RoleCatalog() {}

    public static String normalize(String role) {
        return role == null ? null : role.trim().toUpperCase(Locale.ROOT);
    }

    public static boolean isOwner(String role) {
        String value = normalize(role);
        return value != null && OWNER_ROLES.contains(value);
    }

    public static boolean isLegacy(String role) {
        String value = normalize(role);
        return value != null && LEGACY_ROLES.contains(value);
    }

    /** Hai role cùng nguồn quyền (employee ↔ employee, self ↔ self). */
    public static boolean sameAccessClass(String left, String right) {
        String a = normalize(left);
        String b = normalize(right);
        if (a == null || b == null) return false;
        return EMPLOYEE_ROLES.contains(a) && EMPLOYEE_ROLES.contains(b)
            || SELF_ROLES.contains(a) && SELF_ROLES.contains(b);
    }
}
