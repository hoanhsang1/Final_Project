package com.mems.controller;

import com.mems.dto.DepartmentResponse;
import com.mems.dto.ResignationCreateRequest;
import com.mems.dto.ResignationResponse;
import com.mems.dto.TransferCreateRequest;
import com.mems.dto.TransferResponse;
import com.mems.dto.UserProfileResponse;
import com.mems.security.Actor;
import com.mems.service.DepartmentService;
import com.mems.service.ResignationService;
import com.mems.service.TransferService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Tự phục vụ: hồ sơ cá nhân & nhân sự gửi yêu cầu nghỉ việc/chuyển phòng cho chính mình. */
@RestController
@RequestMapping("/users/me")
public class SelfServiceController {
    private final ResignationService resignations;
    private final TransferService transfers;
    private final DepartmentService departments;
    private final Actor actor;
    private final JdbcTemplate jdbc;

    public SelfServiceController(ResignationService resignations, TransferService transfers,
                                 DepartmentService departments, Actor actor, JdbcTemplate jdbc) {
        this.resignations = resignations;
        this.transfers = transfers;
        this.departments = departments;
        this.actor = actor;
        this.jdbc = jdbc;
    }

    @GetMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public UserProfileResponse profile() {
        String userId = actor.userId();
        String orgId = actor.orgId();

        List<Map<String, Object>> staffRows = jdbc.queryForList("""
            SELECT sp.staff_code, sp.full_name, sp.email, sp.phone, d.name AS department_name
            FROM staff_profile sp
            LEFT JOIN department_member dm ON dm.user_id = sp.user_id AND dm.org_id = sp.org_id
            LEFT JOIN department d ON d.id = dm.department_id
            WHERE sp.user_id = ? AND sp.org_id = ?
            LIMIT 1
            """, userId, orgId);

        if (!staffRows.isEmpty()) {
            Map<String, Object> row = staffRows.get(0);
            List<String> posNames = jdbc.queryForList("""
                SELECT DISTINCT p.name
                FROM member_position mp
                JOIN position p ON p.id = mp.position_id
                WHERE mp.user_id = ? AND mp.org_id = ?
                ORDER BY p.name
                """, String.class, userId, orgId);
            return new UserProfileResponse(
                userId,
                (String) row.get("full_name"),
                (String) row.get("staff_code"),
                null,
                (String) row.get("email"),
                (String) row.get("phone"),
                null,
                (String) row.get("department_name"),
                posNames,
                null,
                "active"
            );
        }

        List<Map<String, Object>> studentRows = jdbc.queryForList("""
            SELECT s.student_code, s.full_name, s.email, s.phone, s.date_of_birth, s.status,
                   sc.class_code, sc.name AS class_name
            FROM student s
            LEFT JOIN school_class sc ON sc.id = s.class_id
            WHERE s.id = ? AND s.org_id = ? AND s.deleted_at IS NULL
            LIMIT 1
            """, userId, orgId);

        if (!studentRows.isEmpty()) {
            Map<String, Object> row = studentRows.get(0);
            Object dobObj = row.get("date_of_birth");
            LocalDate dob = dobObj instanceof Date d ? d.toLocalDate()
                : (dobObj instanceof LocalDate ld ? ld : null);
            String cCode = (String) row.get("class_code");
            String cName = (String) row.get("class_name");
            String classLabel = cCode != null && cName != null ? cCode + " · " + cName : cName;
            return new UserProfileResponse(
                userId,
                (String) row.get("full_name"),
                null,
                (String) row.get("student_code"),
                (String) row.get("email"),
                (String) row.get("phone"),
                dob,
                null,
                List.of(),
                classLabel,
                (String) row.get("status")
            );
        }

        return new UserProfileResponse(
            userId, null, null, null, null, null, null, null, List.of(), null, "active"
        );
    }

    @GetMapping("/transfer-departments")
    @PreAuthorize("hasAnyRole('OWNER','MANAGER','STAFF')")
    public List<DepartmentResponse> transferDepartments() {
        return departments.transferTargets();
    }

    @GetMapping("/resignation-requests")
    @PreAuthorize("hasAnyRole('OWNER','MANAGER','STAFF')")
    public List<ResignationResponse> myResignations(
        @RequestParam(required = false) String status) {
        return resignations.mine(status);
    }

    @PostMapping("/resignation-requests")
    @PreAuthorize("hasAnyRole('OWNER','MANAGER','STAFF')")
    public ResponseEntity<ResignationResponse> resign(
        @Valid @RequestBody ResignationCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(resignations.createSelf(request));
    }

    @PostMapping("/transfer-requests")
    @PreAuthorize("hasAnyRole('OWNER','MANAGER','STAFF')")
    public ResponseEntity<TransferResponse> transfer(
        @Valid @RequestBody TransferCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transfers.createSelf(request));
    }
}
