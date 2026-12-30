package com.mems.controller;

import com.mems.service.SemesterProgressService;
import com.mems.service.SemesterProgressService.SemesterProgressSummary;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class SemesterController {

    public record ReviewRequest(String note) {}
    public record ConfirmCompletionRequest(Boolean requestScheduling, String reason, String note) {}
    public record SubjectProgressUpdateRequest(Integer executedSessions, String evaluationStatus) {}
    public record CurriculumSemesterRequest(String name, String description) {}

    private final SemesterProgressService service;

    public SemesterController(SemesterProgressService service) {
        this.service = service;
    }

    @GetMapping("/classes/{classId}/semesters/progress")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('class.view','semester.confirm_completion')")
    public SemesterProgressSummary progress(@PathVariable String classId,
                                            @RequestParam(required = false) Integer semesterNo) {
        return service.evaluateProgress(classId, semesterNo);
    }

    @GetMapping("/classes/{classId}/semesters/logs")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('class.view','semester.confirm_completion')")
    public List<Map<String, Object>> logs(@PathVariable String classId) {
        return service.listLogs(classId);
    }

    @PostMapping("/classes/{classId}/semesters/{semesterNo}/review")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('semester.confirm_completion','class.edit')")
    public SemesterProgressSummary review(@PathVariable String classId,
                                          @PathVariable int semesterNo,
                                          @RequestBody(required = false) ReviewRequest request) {
        return service.openCompletionReview(classId, semesterNo, request == null ? null : request.note());
    }

    @PostMapping("/classes/{classId}/semesters/{semesterNo}/confirm-completion")
    @PreAuthorize("hasRole('OWNER') or hasAuthority('semester.confirm_completion')")
    public SemesterProgressSummary confirmCompletion(@PathVariable String classId,
                                                     @PathVariable int semesterNo,
                                                     @RequestBody(required = false) ConfirmCompletionRequest request) {
        boolean requestScheduling = request == null || request.requestScheduling() == null
            || request.requestScheduling();
        return service.confirmCompletionAndRequestNextSemester(
            classId, semesterNo, requestScheduling,
            request == null ? null : request.reason(),
            request == null ? null : request.note());
    }

    @PatchMapping("/classes/{classId}/subjects/{subjectId}/progress")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('class.edit','semester.confirm_completion')")
    public void updateSubjectProgress(@PathVariable String classId,
                                      @PathVariable String subjectId,
                                      @RequestBody SubjectProgressUpdateRequest request) {
        service.updateSubjectProgress(classId, subjectId,
            request.executedSessions(), request.evaluationStatus());
    }

    @GetMapping("/semesters/scheduling-requests")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('class.view','schedule.create','schedule.view')")
    public List<Map<String, Object>> schedulingRequests(
        @RequestParam(required = false) String facultyDepartmentId
    ) {
        return service.listSchedulingRequests(facultyDepartmentId);
    }

    @GetMapping("/curricula/{curriculumId}/semesters")
    @PreAuthorize("hasRole('OWNER') or hasAnyAuthority('curriculum.view','curriculum.manage')")
    public List<Map<String, Object>> listCurriculumSemesters(@PathVariable String curriculumId) {
        return service.listCurriculumSemesters(curriculumId);
    }

    @PutMapping("/curricula/{curriculumId}/semesters/{semesterNo}")
    @PreAuthorize("hasRole('OWNER') or hasAuthority('curriculum.manage')")
    public List<Map<String, Object>> upsertCurriculumSemester(
        @PathVariable String curriculumId,
        @PathVariable int semesterNo,
        @RequestBody CurriculumSemesterRequest request
    ) {
        return service.upsertCurriculumSemester(curriculumId, semesterNo, request.name(), request.description());
    }
}
