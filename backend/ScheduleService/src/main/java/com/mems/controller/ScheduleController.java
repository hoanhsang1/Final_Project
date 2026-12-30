package com.mems.controller;

import com.mems.dto.AvailableRoomResponse;
import com.mems.dto.ScheduleDraftSummaryResponse;
import com.mems.dto.ScheduleResponse;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.ScheduleDraftService;
import com.mems.service.ScheduleService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

/**
 * Lịch của chính mình: giáo viên xem buổi mình dạy, học sinh xem buổi của lớp
 * mình. Không nhận tham số người dùng — chỉ dùng subject của JWT.
 */
@RestController
@RequestMapping("/schedules")
@PreAuthorize("isAuthenticated()")
public class ScheduleController {
    private static final Set<String> SELF_VIEW = Set.of("schedule.self_view", "schedule.view");

    private final ScheduleService schedules;
    private final ScheduleDraftService drafts;
    private final Actor actor;
    private final OrganizationModuleGuard modules;

    public ScheduleController(ScheduleService schedules, ScheduleDraftService drafts,
                              Actor actor, OrganizationModuleGuard modules) {
        this.schedules = schedules;
        this.drafts = drafts;
        this.actor = actor;
        this.modules = modules;
    }

    @GetMapping("/faculty-drafts")
    public List<ScheduleDraftSummaryResponse> facultyDrafts(
        @RequestParam(required = false) String facultyDepartmentId,
        @RequestParam(required = false) String status
    ) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, "SCHEDULE_MANAGEMENT");
        actor.requireAnyPermission(Set.of("schedule.faculty_review", "schedule.view", "schedule.create"));
        String effectiveFaculty = facultyDepartmentId;
        if (!actor.owner() && (effectiveFaculty == null || effectiveFaculty.isBlank())) {
            effectiveFaculty = actor.departmentId();
        }
        return drafts.listFacultyDrafts(orgId, effectiveFaculty, status);
    }

    @GetMapping("/me")
    public List<ScheduleResponse> mine(@RequestParam(required = false) Instant from,
                                       @RequestParam(required = false) Instant to) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, "SCHEDULE_MANAGEMENT");
        actor.requireAnyPermission(SELF_VIEW);
        return schedules.mine(orgId, actor.userId(), actor.role(), from, to);
    }

    /** Lịch chính thức theo phòng học trên toàn tổ chức (không trả draft). */
    @GetMapping("/rooms/{roomId}")
    public List<ScheduleResponse> byRoom(@PathVariable String roomId,
                                         @RequestParam(required = false) Instant from,
                                         @RequestParam(required = false) Instant to) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, "SCHEDULE_MANAGEMENT");
        actor.requirePermissionIn("schedule.view", null);
        return schedules.listByRoom(orgId, roomId, from, to);
    }

    /** Phòng học còn ít nhất 1 khung giờ trống trong khoảng [dateFrom, dateTo]. */
    @GetMapping("/available-rooms")
    public List<AvailableRoomResponse> availableRooms(
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo,
            @RequestParam(required = false) List<Integer> sessionDays) {
        String orgId = actor.orgId();
        modules.requireModuleReadable(orgId, "SCHEDULE_MANAGEMENT");
        actor.requireAnyPermission(Set.of("schedule.view", "schedule.create"));
        return drafts.listAvailableRooms(orgId, dateFrom, dateTo, sessionDays);
    }
}
