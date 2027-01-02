package com.mems.controller;

import com.mems.dto.*;
import com.mems.service.TeacherConstraintService;
import com.mems.service.TeacherService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Map;

@RestController
@RequestMapping("/teachers")
public class TeacherController {
    private final TeacherService service;
    private final TeacherConstraintService constraintService;

    public TeacherController(TeacherService service, TeacherConstraintService constraintService) {
        this.service = service;
        this.constraintService = constraintService;
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.create','teacher.manage')")
    public ResponseEntity<CreatedTeacherResponse> create(@Valid @RequestBody TeacherCreateRequest request) {
        var created = service.create(request);
        // HR-02: mật khẩu tạm trong body ⇒ cấm cache.
        return ResponseEntity.created(URI.create("/teachers/" + created.userId()))
            .headers(noStore()).body(created);
    }

    @GetMapping
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.view','employee.edit','teacher.view','teacher.manage')")
    public Map<String, Object> list(@RequestParam(defaultValue = "1") int page,
                                    @RequestParam(defaultValue = "20") int size,
                                    @RequestParam(required = false) String q,
                                    @RequestParam(required = false) String specialtyId,
                                    @RequestParam(required = false) String teachingStatus) {
        return service.list(page, size, q, specialtyId, teachingStatus);
    }

    @GetMapping("/assignable")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('class.assign_teacher','schedule.create','schedule.update','schedule.edit')")
    public Map<String, Object> assignable(@RequestParam(defaultValue = "1") int page,
                                          @RequestParam(defaultValue = "20") int size,
                                          @RequestParam(required = false) String q) {
        return service.assignable(q, page, size);
    }

    /** Self contract: hồ sơ + lớp của chính giáo viên đang đăng nhập. */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public TeacherDetailResponse me() {
        return service.me();
    }

    @GetMapping("/me/classes")
    @PreAuthorize("isAuthenticated()")
    public java.util.List<TeacherClassResponse> myClasses() {
        return service.myClasses();
    }

    @GetMapping("/{staffId}")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.view','employee.edit','teacher.view','teacher.manage')")
    public TeacherDetailResponse get(@PathVariable String staffId) {
        return service.get(staffId);
    }

    @PutMapping("/{staffId}")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.edit','teacher.manage')")
    public TeacherDetailResponse update(@PathVariable String staffId,
                                        @Valid @RequestBody TeacherUpdateRequest request) {
        return service.update(staffId, request);
    }

    /** Môn giáo viên đủ điều kiện dạy (quy tắc D1) kèm lý do CATEGORY/EXCEPTION. */
    @GetMapping("/{staffId}/subjects")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.view','employee.edit','teacher.view','teacher.manage')")
    public java.util.List<TeacherSubjectResponse> teachableSubjects(@PathVariable String staffId) {
        return service.teachableSubjects(staffId);
    }

    /** Ghi đè tập ngoại lệ môn học (APPROVED/MANUAL). */
    @PutMapping("/{staffId}/subjects")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('employee.edit','teacher.manage')")
    public java.util.List<TeacherSubjectResponse> updateSubjectExceptions(
        @PathVariable String staffId,
        @Valid @RequestBody TeacherSubjectUpdateRequest request) {
        return service.updateSubjectExceptions(staffId, request);
    }

    /** Định mức mặc định theo loại hợp đồng (CO_HUU / THINH_GIANG). */
    @GetMapping("/workload-defaults")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('teacher.constraint.manage','employee.view','schedule.config')")
    public java.util.List<TeacherWorkloadDefaultDto> listWorkloadDefaults() {
        return constraintService.listDefaults();
    }

    @PutMapping("/workload-defaults")
    @PreAuthorize("hasRole('OWNER') or hasAuthority('teacher.constraint.manage')")
    public java.util.List<TeacherWorkloadDefaultDto> updateWorkloadDefaults(
        @Valid @RequestBody TeacherWorkloadDefaultsRequest request) {
        return constraintService.updateDefaults(request);
    }

    /** Định mức riêng của từng giáo viên (null = kế thừa từ mặc định hợp đồng). */
    @GetMapping("/{staffId}/constraints")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('teacher.constraint.manage','employee.view','employee.edit')")
    public TeacherConstraintDto getConstraints(@PathVariable String staffId) {
        return constraintService.getConstraint(staffId);
    }

    @PutMapping("/{staffId}/constraints")
    @PreAuthorize("hasRole('OWNER') or hasAuthority('teacher.constraint.manage')")
    public TeacherConstraintDto updateConstraints(
        @PathVariable String staffId,
        @Valid @RequestBody TeacherConstraintUpdateRequest request) {
        return constraintService.updateConstraint(staffId, request);
    }

    /** Đổi trạng thái giảng dạy — quyền riêng, không dùng employee.edit. */
    @PutMapping("/{staffId}/teaching-status")
    @PreAuthorize("hasRole('OWNER') or hasAuthority('teacher.change_status')")
    public TeacherDetailResponse changeTeachingStatus(@PathVariable String staffId,
                                                      @Valid @RequestBody TeacherStatusRequest request) {
        return service.changeTeachingStatus(staffId, request);
    }

    private HttpHeaders noStore() {
        HttpHeaders headers = new HttpHeaders();
        headers.setCacheControl("no-store");
        headers.setPragma("no-cache");
        return headers;
    }
}
