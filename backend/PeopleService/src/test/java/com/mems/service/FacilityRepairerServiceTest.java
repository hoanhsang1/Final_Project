package com.mems.service;

import com.mems.client.IdentityClient;
import com.mems.dto.PermissionBundleResponse;
import com.mems.dto.PermissionResponse;
import com.mems.dto.RepairerCandidateResponse;
import com.mems.repository.AssignmentRepository;
import com.mems.repository.PositionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@JdbcTest
class FacilityRepairerServiceTest {
    private static final String ORG = "org-1";
    private static final Instant NOW = Instant.now();

    @Autowired
    private JdbcTemplate jdbc;

    private FacilityRepairerService service;

    @BeforeEach
    void setUp() {
        IdentityClient identityClient = mock(IdentityClient.class);
        when(identityClient.permissions()).thenReturn(List.of(
            new PermissionResponse("facility.computer.repair", "Sửa máy tính", "FACILITY_MANAGEMENT",
                Set.of("ORGANIZATION", "DEPARTMENT"))
        ));
        when(identityClient.permissionBundles()).thenReturn(List.of(
            new PermissionBundleResponse("FACILITY_MANAGEMENT", "CSVC", "FACILITY",
                Set.of("facility.computer.repair"), Set.of("ORGANIZATION", "DEPARTMENT"))
        ));
        when(identityClient.activeModules(ORG)).thenReturn(List.of("FACILITY_MANAGEMENT"));

        EffectivePermissionsService effective = new EffectivePermissionsService(
            jdbc, identityClient, new AssignmentRepository(jdbc), new PositionRepository(jdbc));
        service = new FacilityRepairerService(jdbc, effective);

        Timestamp ts = Timestamp.from(NOW);
        jdbc.update("INSERT INTO department(id, org_id, name, created_at) VALUES ('d1', ?, 'Phòng CSVC', ?)", ORG, ts);
        jdbc.update("INSERT INTO department(id, org_id, name, created_at) VALUES ('d2', ?, 'Phòng Đào tạo', ?)", ORG, ts);
        jdbc.update("INSERT INTO department_module(department_id, org_id, module_code) VALUES ('d1', ?, 'FACILITY_MANAGEMENT')", ORG);

        jdbc.update("""
            INSERT INTO `position`(id, org_id, name, scope, created_at)
            VALUES ('pos-dept-tech', ?, 'Kỹ thuật phòng', 'DEPARTMENT', ?)
            """, ORG, ts);
        jdbc.update("INSERT INTO position_bundle(position_id, bundle_code) VALUES ('pos-dept-tech', 'FACILITY_MANAGEMENT')");

        jdbc.update("""
            INSERT INTO `position`(id, org_id, name, scope, created_at)
            VALUES ('pos-org-tech', ?, 'Kỹ thuật toàn tổ chức', 'ORGANIZATION', ?)
            """, ORG, ts);
        jdbc.update("INSERT INTO position_permission(position_id, permission_code) VALUES ('pos-org-tech', 'facility.computer.repair')");
    }

    private void addMember(String userId, String deptId, String role, String status, String fullName, boolean teacher) {
        Timestamp ts = Timestamp.from(NOW);
        jdbc.update("""
            INSERT INTO department_member(user_id, org_id, department_id, role, appointed_by, appointed_at, username, status)
            VALUES (?, ?, ?, ?, 'owner-1', ?, ?, ?)
            """, userId, ORG, deptId, role, ts, userId, status);
        jdbc.update("""
            INSERT INTO staff_profile(user_id, org_id, staff_code, full_name, full_name_unaccented, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """, userId, ORG, "SC-" + userId, fullName, fullName, ts);
        if (teacher) {
            jdbc.update("""
                INSERT INTO teacher_profile(user_id, org_id, contract_type, teaching_status, created_at)
                VALUES (?, ?, 'FULL_TIME', 'ACTIVE', ?)
                """, userId, ORG, ts);
        }
    }

    private void assign(String id, String userId, String positionId, String scopeType, String deptId) {
        Timestamp from = Timestamp.from(NOW.minusSeconds(60));
        jdbc.update("""
            INSERT INTO assignment(id, org_id, user_id, position_id, scope_type, department_id, effective_from, status, assigned_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'owner-1', ?)
            """, id, ORG, userId, positionId, scopeType, deptId, from, from);
    }

    @Test
    @DisplayName("Trả đúng người sửa ACTIVE theo phạm vi phòng ban, kèm cờ giáo viên, loại Owner và người nghỉ việc")
    void findsEligibleRepairersExcludingOwnerAndResigned() {
        addMember("owner-1", "d1", "OWNER", "ACTIVE", "Chủ tổ chức", false);
        addMember("tech-dept", "d1", "STAFF", "ACTIVE", "Kỹ thuật A", false);
        addMember("tech-teacher", "d1", "STAFF", "ACTIVE", "Giáo viên B", true);
        addMember("tech-resigned", "d1", "STAFF", "RESIGNED", "Đã nghỉ", false);
        addMember("tech-org", "d2", "STAFF", "ACTIVE", "Kỹ thuật Org", false);
        addMember("tech-other-dept", "d2", "STAFF", "ACTIVE", "Kỹ thuật D2", false);

        assign("a1", "owner-1", "pos-org-tech", "ORGANIZATION", null);
        assign("a2", "tech-dept", "pos-dept-tech", "DEPARTMENT", "d1");
        assign("a3", "tech-teacher", "pos-dept-tech", "DEPARTMENT", "d1");
        assign("a4", "tech-resigned", "pos-dept-tech", "DEPARTMENT", "d1");
        assign("a5", "tech-org", "pos-org-tech", "ORGANIZATION", null);
        assign("a6", "tech-other-dept", "pos-dept-tech", "DEPARTMENT", "d2");

        List<RepairerCandidateResponse> forD1 = service.findRepairers(ORG, "d1");
        assertThat(forD1).extracting(RepairerCandidateResponse::userId)
            .containsExactlyInAnyOrder("tech-dept", "tech-teacher", "tech-org");
        assertThat(forD1).filteredOn(r -> r.userId().equals("tech-teacher"))
            .singleElement().extracting(RepairerCandidateResponse::isTeacher).isEqualTo(true);
        assertThat(forD1).filteredOn(r -> r.userId().equals("tech-dept"))
            .singleElement().extracting(RepairerCandidateResponse::isTeacher).isEqualTo(false);

        List<RepairerCandidateResponse> forD2 = service.findRepairers(ORG, "d2");
        assertThat(forD2).extracting(RepairerCandidateResponse::userId)
            .containsExactly("tech-org");
    }

    @Test
    @DisplayName("Tra cứu tên nhân sự và sinh viên trong cùng tổ chức, không rò tổ chức khác")
    void resolvesStaffAndStudentNamesScopedByOrg() {
        addMember("tech-dept", "d1", "STAFF", "ACTIVE", "Kỹ thuật A", false);
        Timestamp ts = Timestamp.from(NOW);
        jdbc.update("""
            INSERT INTO student(id, org_id, student_code, full_name, created_by, created_at)
            VALUES ('stu-1', ?, 'SV01', 'Nguyễn Sinh Viên', 'owner-1', ?)
            """, ORG, ts);
        jdbc.update("""
            INSERT INTO student(id, org_id, student_code, full_name, created_by, created_at)
            VALUES ('stu-other', 'org-2', 'SV02', 'Ngoài Tổ Chức', 'owner-2', ?)
            """, ts);

        var names = service.resolveUserNames(ORG, List.of("tech-dept", "stu-1", "stu-other", "tech-dept"));
        assertThat(names).containsEntry("tech-dept", "Kỹ thuật A")
            .containsEntry("stu-1", "Nguyễn Sinh Viên")
            .doesNotContainKey("stu-other");
    }
}
