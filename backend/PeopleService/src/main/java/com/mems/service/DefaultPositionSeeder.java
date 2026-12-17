package com.mems.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

/**
 * Seeds the Sprint 4 default positions once per organization.
 *
 * <p>The permission codes mirror IdentityService's {@code PermissionCatalog}; PeopleService must not
 * call IdentityService during startup because it may not be up yet.</p>
 */
@Service
public class DefaultPositionSeeder {
    private static final Logger log = LoggerFactory.getLogger(DefaultPositionSeeder.class);

    /**
     * Quản trị viên tổ chức: 4 operational bundles + explicit HR permissions.
     * Excludes: class.approve_close (DEC-02, kế hoạch v2 §0.3),
     *           delegation.*, general_manager.*, org.module.toggle, org.audit.view (DEC-05).
     * Keep in sync with PermissionCatalog.ENTRIES.
     */
    private static final Set<String> ORG_ADMIN_PERMISSIONS = Set.of(
        // HR
        "employee.view", "employee.create", "employee.edit", "employee.delete",
        "employee.reset_password", "employee.assign_position", "employee.view_detail",
        "employee.resign", "employee.approve_resignation", "employee.transfer",
        "employee.approve_transfer", "teacher.change_status",
        "position.view", "position.manage",
        "department.view", "department.manage",
        // Academic (class.approve_close intentionally absent per DEC-02)
        "student.view", "student.create", "student.edit", "student.delete",
        "student.create_account",
        "subject.view", "subject.manage", "curriculum.view", "curriculum.manage",
        "class.view", "class.create", "class.edit", "class.delete",
        "class.assign_teacher", "class.teacher.reassign",
        "class.cancel", "class.request_close", "class.reopen",
        // Schedule
        "schedule.view", "schedule.create", "schedule.edit", "schedule.update",
        "schedule.cancel_session", "schedule.delete",
        // Facility
        "facility.view", "facility.manage",
        "facility.room.view", "facility.room.create", "facility.room.update", "facility.room.delete",
        "facility.equipment.view", "facility.equipment.create", "facility.equipment.update",
        "facility.equipment.delete", "facility.issue.report", "facility.issue.resolve",
        // Facility — quản trị CSVC (chỉ trưởng phòng CSVC và quản trị viên tổ chức)
        "facility.stock.manage", "facility.repair.assign",
        "facility.repair.approve_cost", "facility.repair.settings"
    );

    /** 4 mã quản trị CSVC chỉ cấp cho chức danh Trưởng phòng (và Quản trị viên tổ chức). */
    private static final Set<String> FACILITY_HEAD_PERMISSIONS = Set.of(
        "facility.stock.manage", "facility.repair.assign",
        "facility.repair.approve_cost", "facility.repair.settings");

    private record DefaultPosition(String name, String systemCode, String description, String profileType,
                                   String scope, Set<String> permissions, Set<String> bundles) {}

    private static final List<DefaultPosition> DEFAULTS = List.of(
        new DefaultPosition("Quản trị viên tổ chức", null, "Quản trị toàn bộ tổ chức", "GENERAL",
            "ORGANIZATION", ORG_ADMIN_PERMISSIONS,
            Set.of("HR_MANAGEMENT", "ACADEMIC_MANAGEMENT", "SCHEDULE_MANAGEMENT", "FACILITY_MANAGEMENT")),
        new DefaultPosition("Giáo vụ", null, "Quản lý lớp học và sinh viên", "GENERAL",
            "ORGANIZATION", Set.of(
                "class.view", "class.create", "class.edit", "class.assign_teacher", "class.cancel",
                "class.request_close", "student.view", "student.create", "student.edit", "student.delete",
                "subject.view", "subject.manage", "curriculum.view", "curriculum.manage",
                "schedule.view", "schedule.create"),
            Set.of("ACADEMIC_MANAGEMENT", "SCHEDULE_MANAGEMENT")),
        new DefaultPosition("Giáo viên", null, "Giáo viên giảng dạy", "TEACHER",
            "DEPARTMENT", Set.of("class.self_view", "schedule.self_view"), Set.of()),
        new DefaultPosition("Trưởng phòng ban", PositionSystemCodes.DEPT_HEAD,
            "Phê duyệt đóng lớp và điều phối cơ sở vật chất trong phòng ban", "GENERAL",
            "DEPARTMENT", union(Set.of("employee.view", "department.view",
                "class.view", "class.approve_close", "class.reopen",
                "class.self_view", "schedule.view", "schedule.self_view"),
                FACILITY_HEAD_PERMISSIONS), Set.of()),
        // Must contain the teacher position's permissions so a holder of
        // employee.assign_position can assign it (permission subset check).
        new DefaultPosition("Nhân sự phòng ban", null, "Quản lý nhân sự trong phòng ban", "GENERAL",
            "DEPARTMENT", Set.of(
                "employee.view", "employee.create", "employee.edit", "employee.delete",
                "employee.reset_password", "employee.assign_position", "position.view", "position.manage",
                "teacher.change_status",
                "department.view", "class.view", "class.self_view",
                "schedule.view", "schedule.self_view"),
            Set.of("HR_MANAGEMENT")),
        new DefaultPosition("Nhân viên cơ sở vật chất", null, "Quản lý cơ sở vật chất", "GENERAL",
            "DEPARTMENT", Set.of("facility.view", "facility.manage",
                "facility.room.view", "facility.room.create", "facility.room.update", "facility.room.delete",
                "facility.equipment.view", "facility.equipment.create", "facility.equipment.update",
                "facility.equipment.delete", "facility.issue.report", "facility.issue.resolve"),
            Set.of("FACILITY_MANAGEMENT")),
        new DefaultPosition("Nhân viên", null, "Nhân viên chung", "GENERAL",
            "DEPARTMENT", Set.of(), Set.of())
    );

    private final JdbcTemplate jdbc;

    public DefaultPositionSeeder(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static Set<String> union(Set<String> base, Set<String> extra) {
        Set<String> result = new TreeSet<>(base);
        result.addAll(extra);
        return result;
    }

    /**
     * Seeds defaults for one organization. The marker row makes this a one-time operation:
     * positions deleted or edited afterwards are never recreated or overwritten.
     */
    @Transactional
    public void ensureForOrg(String orgId) {
        if (orgId == null || orgId.isBlank()) return;
        Integer seeded = jdbc.queryForObject(
            "SELECT COUNT(*) FROM position_seed WHERE org_id=?", Integer.class, orgId);
        if (seeded != null && seeded > 0) return;
        try {
            jdbc.update("INSERT INTO position_seed(org_id, seeded_at) VALUES (?, ?)",
                orgId, Timestamp.from(Instant.now()));
        } catch (DuplicateKeyException alreadySeeded) {
            return;
        }
        for (DefaultPosition definition : DEFAULTS) {
            seedPosition(orgId, definition);
        }
        log.info("Seeded {} default position(s) for organization {}", DEFAULTS.size(), orgId);
    }

    /** Seeds every organization already known to PeopleService. */
    @Transactional
    public void ensureForAllOrganizations() {
        Set<String> orgIds = new TreeSet<>();
        orgIds.addAll(jdbc.queryForList("SELECT DISTINCT org_id FROM department", String.class));
        orgIds.addAll(jdbc.queryForList("SELECT DISTINCT org_id FROM `position`", String.class));
        orgIds.forEach(this::ensureForOrg);
    }

    private void seedPosition(String orgId, DefaultPosition definition) {
        Integer existing = jdbc.queryForObject(
            "SELECT COUNT(*) FROM `position` WHERE org_id=? AND name=?",
            Integer.class, orgId, definition.name());
        if (existing != null && existing > 0) return;

        String id = UUID.randomUUID().toString();
        jdbc.update(
            "INSERT INTO `position`(id, org_id, name, system_code, description, created_at, profile_type, scope)"
                + " VALUES (?,?,?,?,?,?,?,?)",
            id, orgId, definition.name(), definition.systemCode(), definition.description(),
            Timestamp.from(Instant.now()), definition.profileType(), definition.scope());
        new TreeSet<>(definition.permissions()).forEach(code -> jdbc.update(
            "INSERT INTO position_permission(position_id, permission_code) VALUES (?, ?)", id, code));
        new TreeSet<>(definition.bundles()).forEach(code -> jdbc.update(
            "INSERT INTO position_bundle(position_id, bundle_code) VALUES (?, ?)", id, code));
    }
}
