package com.mems.controller;

import com.mems.service.ScheduleService;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/** Endpoint nội bộ cho FacilityService kiểm tra giáo viên đang có tiết dạy khi tự giao việc sửa máy. */
@RestController
@RequestMapping("/internal/schedules")
public class InternalFacilityScheduleController {
    public record BusyTeachersRequest(String orgId, Instant at, List<String> teacherIds) {}

    private final ScheduleService schedules;

    public InternalFacilityScheduleController(ScheduleService schedules) {
        this.schedules = schedules;
    }

    @PostMapping("/busy-teachers")
    public Map<String, List<String>> busyTeachers(@RequestBody BusyTeachersRequest request) {
        if (request == null) return Map.of("busyTeacherIds", List.of());
        Instant at = request.at() != null ? request.at() : Instant.now();
        return Map.of("busyTeacherIds",
            schedules.busyTeacherIds(request.orgId(), at, request.teacherIds()));
    }

    @GetMapping("/class-semester-summary")
    public Map<String, ScheduleService.SubjectSessionSummary> classSemesterSummary(
        @RequestParam String orgId,
        @RequestParam String classId
    ) {
        return schedules.classSemesterSummary(orgId, classId);
    }
}
