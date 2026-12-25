package com.mems.controller;

import com.mems.dto.AvailabilityRejectRequest;
import com.mems.dto.PendingAvailabilityResponse;
import com.mems.dto.TeacherAvailabilityCreateRequest;
import com.mems.dto.TeacherAvailabilityEntryResponse;
import com.mems.dto.TeacherUnavailableTimeRequest;
import com.mems.dto.TeacherUnavailableTimeResponse;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.TeacherAvailabilityApprovalService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Quy trình tự đăng ký và duyệt lịch bận cố định / đột xuất của giáo viên.
 */
@RestController
@RequestMapping("/schedules")
@PreAuthorize("isAuthenticated()")
public class TeacherAvailabilityController {
    private static final String MODULE = "SCHEDULE_MANAGEMENT";
    private static final String PERM_SELF = "schedule.availability.self";
    private static final String PERM_APPROVE = "schedule.availability.approve";

    private final TeacherAvailabilityApprovalService service;
    private final Actor actor;
    private final OrganizationModuleGuard modules;

    public TeacherAvailabilityController(TeacherAvailabilityApprovalService service,
                                         Actor actor,
                                         OrganizationModuleGuard modules) {
        this.service = service;
        this.actor = actor;
        this.modules = modules;
    }

    // ---- Self-service cho Giáo viên ----

    @GetMapping("/teachers/me/availability")
    public List<TeacherAvailabilityEntryResponse> myAvailability() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        requireSelfOrApprove();
        return service.listWeeklyForTeacher(actor.orgId(), actor.userId());
    }

    @PostMapping("/teachers/me/availability")
    public TeacherAvailabilityEntryResponse requestMyAvailability(
        @Valid @RequestBody TeacherAvailabilityCreateRequest request
    ) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        requireSelfOrApprove();
        return service.createWeeklyRequest(actor.orgId(), actor.userId(), actor.userId(), false, request);
    }

    @GetMapping("/teachers/me/unavailable-times")
    public List<TeacherUnavailableTimeResponse> myUnavailableTimes() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        requireSelfOrApprove();
        return service.listAdHocForTeacher(actor.orgId(), actor.userId());
    }

    @PostMapping("/teachers/me/unavailable-times")
    public TeacherUnavailableTimeResponse requestMyUnavailableTime(
        @Valid @RequestBody TeacherUnavailableTimeRequest request
    ) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        requireSelfOrApprove();
        return service.createAdHoc(actor.orgId(), actor.userId(), actor.userId(), false, request);
    }

    @DeleteMapping("/teachers/me/unavailable-times/{id}")
    public Map<String, String> cancelMyUnavailableTime(@PathVariable String id) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        requireSelfOrApprove();
        service.cancelOwnAdHoc(actor.orgId(), actor.userId(), id);
        return Map.of("status", "CANCELLED");
    }

    // ---- Phòng Giáo vụ duyệt / quản lý trực tiếp ----

    @GetMapping("/availability-requests")
    public PendingAvailabilityResponse listRequests(@RequestParam(defaultValue = "PENDING") String status) {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        return service.listByStatus(actor.orgId(), status);
    }

    @GetMapping("/teachers/{teacherId}/availability")
    public List<TeacherAvailabilityEntryResponse> listWeeklyForTeacher(@PathVariable String teacherId) {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        return service.listWeeklyForTeacher(actor.orgId(), teacherId);
    }

    @PatchMapping("/teachers/{teacherId}/availability/{id}/approve")
    public Map<String, String> approveWeekly(@PathVariable String teacherId, @PathVariable String id) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        service.approveWeekly(actor.orgId(), teacherId, id, actor.userId());
        return Map.of("status", "APPROVED");
    }

    @PatchMapping("/teachers/{teacherId}/availability/{id}/reject")
    public Map<String, String> rejectWeekly(
        @PathVariable String teacherId,
        @PathVariable String id,
        @RequestBody(required = false) @Valid AvailabilityRejectRequest body
    ) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        service.rejectWeekly(actor.orgId(), teacherId, id, actor.userId(),
            body == null ? null : body.rejectReason());
        return Map.of("status", "REJECTED");
    }

    @GetMapping("/teachers/{teacherId}/unavailable-times")
    public List<TeacherUnavailableTimeResponse> listAdHocForTeacher(@PathVariable String teacherId) {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        return service.listAdHocForTeacher(actor.orgId(), teacherId);
    }

    @PostMapping("/teachers/{teacherId}/unavailable-times")
    public TeacherUnavailableTimeResponse createAdHocApproved(
        @PathVariable String teacherId,
        @Valid @RequestBody TeacherUnavailableTimeRequest request
    ) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        return service.createAdHoc(actor.orgId(), teacherId, actor.userId(), true, request);
    }

    @PatchMapping("/teachers/{teacherId}/unavailable-times/{id}/approve")
    public Map<String, String> approveAdHoc(@PathVariable String teacherId, @PathVariable String id) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        service.approveAdHoc(actor.orgId(), teacherId, id, actor.userId());
        return Map.of("status", "APPROVED");
    }

    @PatchMapping("/teachers/{teacherId}/unavailable-times/{id}/reject")
    public Map<String, String> rejectAdHoc(
        @PathVariable String teacherId,
        @PathVariable String id,
        @RequestBody(required = false) @Valid AvailabilityRejectRequest body
    ) {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn(PERM_APPROVE, null);
        service.rejectAdHoc(actor.orgId(), teacherId, id, actor.userId(),
            body == null ? null : body.rejectReason());
        return Map.of("status", "REJECTED");
    }

    private void requireSelfOrApprove() {
        if (!actor.owner() && !actor.hasPermission(PERM_SELF)
            && !actor.hasPermissionIn(PERM_APPROVE, null)) {
            throw actor.forbidden("Missing permission: " + PERM_SELF);
        }
    }
}
