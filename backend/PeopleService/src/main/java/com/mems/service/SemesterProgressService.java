package com.mems.service;

import com.mems.client.ScheduleClient;
import com.mems.dto.ClassSubjectResponse;
import com.mems.dto.SchoolClassResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.ClassSubjectRepository;
import com.mems.repository.CurriculumRepository;
import com.mems.repository.SchoolClassRepository;
import com.mems.repository.SemesterProgressRepository;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SemesterProgressService {

    public record SubjectProgressItem(
        String subjectId,
        String subjectCode,
        String subjectName,
        int semesterNo,
        int stageNo,
        int plannedSessions,
        int scheduledSessions,
        int executedSessions,
        int remainingScheduledSessions,
        String evaluationStatus,
        boolean scheduledComplete,
        boolean executionComplete,
        boolean evaluationPassed,
        boolean completed,
        String missingReason
    ) {}

    public record SemesterProgressSummary(
        String classId,
        String classCode,
        String className,
        String facultyDepartmentId,
        String facultyDepartmentName,
        int currentSemesterNo,
        int evaluatedSemesterNo,
        String status,
        boolean eligibleForNextSemester,
        int totalSubjects,
        int completedSubjects,
        List<SubjectProgressItem> subjects,
        String summaryReason
    ) {}

    private final SemesterProgressRepository repo;
    private final SchoolClassRepository classRepo;
    private final ClassSubjectRepository classSubjectRepo;
    private final CurriculumRepository curriculumRepo;
    private final ScheduleClient scheduleClient;
    private final Actor actor;
    private final OrganizationModuleGuard moduleGuard;

    public SemesterProgressService(SemesterProgressRepository repo,
                                   SchoolClassRepository classRepo,
                                   ClassSubjectRepository classSubjectRepo,
                                   CurriculumRepository curriculumRepo,
                                   ScheduleClient scheduleClient,
                                   Actor actor,
                                   OrganizationModuleGuard moduleGuard) {
        this.repo = repo;
        this.classRepo = classRepo;
        this.classSubjectRepo = classSubjectRepo;
        this.curriculumRepo = curriculumRepo;
        this.scheduleClient = scheduleClient;
        this.actor = actor;
        this.moduleGuard = moduleGuard;
    }

    @Transactional
    public SemesterProgressSummary evaluateProgress(String classId, Integer semesterNo) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, "STUDENT_MANAGEMENT");
        SchoolClassResponse sc = classRepo.require(classId, orgId, false);
        int targetSem = semesterNo != null && semesterNo > 0 ? semesterNo : sc.currentSemesterNo();

        Map<String, Object> progressRow = repo.findOrCreateProgress(orgId, classId, targetSem);
        String currentStatus = String.valueOf(progressRow.get("status"));

        List<ClassSubjectResponse> allSubjects = classSubjectRepo.list(classId).subjects();
        List<ClassSubjectResponse> semSubjects = allSubjects.stream()
            .filter(s -> (s.semesterNo() == null ? 1 : s.semesterNo()) == targetSem)
            .toList();

        Map<String, ScheduleClient.SubjectSessionSummary> sessionStats =
            scheduleClient.classSemesterSummary(orgId, classId);

        List<SubjectProgressItem> items = new ArrayList<>();
        int completedCount = 0;
        List<String> blockers = new ArrayList<>();

        for (ClassSubjectResponse cs : semSubjects) {
            boolean offCampus = "OFF_CAMPUS".equalsIgnoreCase(cs.roomRequirement())
                || (cs.plannedSessions() != null && cs.plannedSessions() == 0
                    && cs.enterpriseHours() != null && cs.enterpriseHours() > 0);
            int planned = offCampus ? 0 : (cs.plannedSessions() != null ? cs.plannedSessions()
                : (cs.requiredSessions() != null ? cs.requiredSessions() : 0));
            var stat = sessionStats.get(cs.subjectId());
            int scheduled = stat != null ? stat.scheduledSessions() : 0;
            int executedFromSchedule = stat != null ? stat.executedSessions() : 0;
            int executedFromDb = cs.executedSessions() != null ? cs.executedSessions() : 0;
            int executed = Math.max(executedFromSchedule, executedFromDb);
            int remaining = stat != null ? stat.remainingScheduledSessions() : Math.max(0, scheduled - executed);

            String evalStatus = cs.evaluationStatus() != null ? cs.evaluationStatus() : "NOT_REQUIRED";
            boolean scheduledComplete = offCampus || (planned > 0 && scheduled >= planned);
            boolean executionComplete = offCampus
                ? ("PASSED".equalsIgnoreCase(evalStatus) || "COMPLETED".equalsIgnoreCase(cs.status()))
                : (planned > 0 && executed >= planned && remaining == 0);
            boolean evaluationPassed = !"FAILED".equalsIgnoreCase(evalStatus) && !"PENDING".equalsIgnoreCase(evalStatus);
            boolean completed = executionComplete && evaluationPassed;

            String missingReason = null;
            if (!completed) {
                List<String> reasons = new ArrayList<>();
                if (offCampus) {
                    if (!executionComplete) {
                        reasons.add("Chưa xác nhận hoàn thành thực tập / học phần ngoài trường");
                    }
                } else if (planned <= 0) {
                    reasons.add("Chưa thiết lập số buổi");
                } else if (executed < planned) {
                    reasons.add("Thiếu " + (planned - executed) + " buổi thực hiện");
                }
                if (!offCampus && remaining > 0) {
                    reasons.add("Còn " + remaining + " buổi đã xếp chưa thực hiện");
                }
                if ("FAILED".equalsIgnoreCase(evalStatus)) {
                    reasons.add("Kết quả môn học chưa đạt");
                } else if ("PENDING".equalsIgnoreCase(evalStatus)) {
                    reasons.add("Chưa có kết quả đánh giá");
                }
                missingReason = String.join("; ", reasons);
                blockers.add(cs.subjectName() + ": " + missingReason);
            } else {
                completedCount++;
            }

            items.add(new SubjectProgressItem(
                cs.subjectId(), cs.subjectCode(), cs.subjectName(),
                targetSem, cs.stageNo() == null ? 1 : cs.stageNo(),
                planned, scheduled, executed, remaining,
                evalStatus, scheduledComplete, executionComplete, evaluationPassed, completed, missingReason
            ));
        }

        boolean eligible = !semSubjects.isEmpty() && completedCount == semSubjects.size();
        String summaryReason = semSubjects.isEmpty()
            ? "Học kỳ " + targetSem + " chưa có môn học nào."
            : (eligible ? "Tất cả môn học kỳ " + targetSem + " đã hoàn thành."
            : String.join(" | ", blockers));

        return new SemesterProgressSummary(
            sc.id(), sc.classCode(), sc.name(),
            sc.facultyDepartmentId(), sc.facultyDepartmentName(),
            sc.currentSemesterNo(), targetSem, currentStatus,
            eligible, semSubjects.size(), completedCount, items, summaryReason
        );
    }

    @Transactional
    public SemesterProgressSummary openCompletionReview(String classId, int semesterNo, String note) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, "STUDENT_MANAGEMENT");
        SemesterProgressSummary summary = evaluateProgress(classId, semesterNo);
        String fromStatus = summary.status();
        if (!"IN_PROGRESS".equals(fromStatus) && !"COMPLETION_REVIEW".equals(fromStatus)) {
            throw new AppException(ErrorCode.CONFLICT,
                "Không thể mở kiểm tra hoàn thành từ trạng thái " + fromStatus);
        }
        repo.updateProgressStatus(orgId, classId, semesterNo, "COMPLETION_REVIEW",
            note, null, null, null, null, null);
        if (!"COMPLETION_REVIEW".equals(fromStatus)) {
            repo.logTransition(orgId, classId, semesterNo, fromStatus, "COMPLETION_REVIEW",
                actor.userId(), repo.actorDisplayName(orgId, actor.userId()),
                "Khoa mở kiểm tra điều kiện hoàn thành học kỳ", note);
        }
        return evaluateProgress(classId, semesterNo);
    }

    @Transactional
    public SemesterProgressSummary confirmCompletionAndRequestNextSemester(
        String classId, int semesterNo, boolean requestScheduling, String reason, String note
    ) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, "STUDENT_MANAGEMENT");
        SemesterProgressSummary summary = evaluateProgress(classId, semesterNo);

        // Chặn chuyển học kỳ khi chưa đủ điều kiện
        if (!summary.eligibleForNextSemester()) {
            throw new AppException(ErrorCode.CONFLICT,
                "Lớp chưa đủ điều kiện hoàn thành học kỳ " + semesterNo + ": " + summary.summaryReason());
        }

        String fromStatus = summary.status();
        if ("COMPLETED".equals(fromStatus) || "PUBLISHED".equals(fromStatus)) {
            throw new AppException(ErrorCode.CONFLICT, "Học kỳ này đã hoàn tất trước đó");
        }

        String actorName = repo.actorDisplayName(orgId, actor.userId());
        Instant now = Instant.now();

        repo.updateProgressStatus(orgId, classId, semesterNo, "READY_FOR_NEXT_SEMESTER",
            note, actor.userId(), now, null, null, null);
        repo.logTransition(orgId, classId, semesterNo, fromStatus, "READY_FOR_NEXT_SEMESTER",
            actor.userId(), actorName,
            reason != null && !reason.isBlank() ? reason : "Khoa xác nhận đủ điều kiện hoàn thành học kỳ", note);

        if (requestScheduling) {
            repo.updateProgressStatus(orgId, classId, semesterNo, "SCHEDULING_REQUESTED",
                note, null, null, actor.userId(), now, null);
            repo.logTransition(orgId, classId, semesterNo, "READY_FOR_NEXT_SEMESTER", "SCHEDULING_REQUESTED",
                actor.userId(), actorName,
                "Tự động gửi yêu cầu xếp lịch học kỳ " + (semesterNo + 1) + " đến Phòng Giáo vụ", note);
        }

        return evaluateProgress(classId, semesterNo);
    }

    @Transactional
    public void updateSubjectProgress(String classId, String subjectId,
                                      Integer executedSessions, String evaluationStatus) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, "STUDENT_MANAGEMENT");
        classRepo.require(classId, orgId, false);
        classSubjectRepo.getSubject(classId, subjectId);

        String normalizedEval = evaluationStatus == null ? null : evaluationStatus.trim().toUpperCase();
        if (normalizedEval != null
            && !List.of("NOT_REQUIRED", "PENDING", "PASSED", "FAILED").contains(normalizedEval)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "evaluationStatus không hợp lệ");
        }
        repo.updateClassSubjectProgress(classId, subjectId, executedSessions, normalizedEval, null);
    }

    @Transactional
    public void syncSemesterScheduleStatus(String orgId, String classId, int semesterNo,
                                           String targetStatus, String actorId, String note) {
        // Nếu ScheduleService công bố lịch cho HK kế tiếp (ví dụ semesterNo = 2),
        // cập nhật progress của HK trước (semesterNo - 1) sang PUBLISHED -> COMPLETED và nâng current_semester_no.
        int progressSemester = semesterNo > 1 ? semesterNo - 1 : 1;
        Map<String, Object> row = repo.findOrCreateProgress(orgId, classId, progressSemester);
        String fromStatus = String.valueOf(row.get("status"));
        if (fromStatus.equals(targetStatus)) return;

        String actorName = actorId == null ? "SYSTEM" : repo.actorDisplayName(orgId, actorId);
        Instant now = Instant.now();

        if ("PUBLISHED".equals(targetStatus)) {
            repo.updateProgressStatus(orgId, classId, progressSemester, "PUBLISHED",
                note, null, null, null, null, now);
            repo.logTransition(orgId, classId, progressSemester, fromStatus, "PUBLISHED",
                actorId == null ? "SYSTEM" : actorId, actorName, "Lịch học kỳ tiếp theo đã công bố chính thức", note);
            if (semesterNo > 1) {
                repo.updateProgressStatus(orgId, classId, progressSemester, "COMPLETED",
                    note, null, null, null, null, now);
                repo.logTransition(orgId, classId, progressSemester, "PUBLISHED", "COMPLETED",
                    actorId == null ? "SYSTEM" : actorId, actorName, "Chuyển lớp sang học kỳ " + semesterNo, note);
                repo.advanceClassSemester(orgId, classId, semesterNo);
            }
        } else {
            repo.updateProgressStatus(orgId, classId, progressSemester, targetStatus,
                note, null, null, null, null, null);
            repo.logTransition(orgId, classId, progressSemester, fromStatus, targetStatus,
                actorId == null ? "SYSTEM" : actorId, actorName, "Cập nhật trạng thái xếp lịch", note);
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listLogs(String classId) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, "STUDENT_MANAGEMENT");
        classRepo.require(classId, orgId, false);
        return repo.listLogs(orgId, classId);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listSchedulingRequests(String facultyDepartmentId) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, "STUDENT_MANAGEMENT");
        return repo.listSchedulingRequests(orgId, facultyDepartmentId);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listCurriculumSemesters(String curriculumId) {
        String orgId = actor.orgId();
        moduleGuard.requireModuleReadable(orgId, "STUDENT_MANAGEMENT");
        curriculumRepo.require(curriculumId, orgId);
        return repo.listCurriculumSemesters(orgId, curriculumId);
    }

    @Transactional
    public List<Map<String, Object>> upsertCurriculumSemester(String curriculumId, int semesterNo,
                                                              String name, String description) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, "STUDENT_MANAGEMENT");
        curriculumRepo.require(curriculumId, orgId);
        repo.upsertCurriculumSemester(orgId, curriculumId, semesterNo, name, description);
        return repo.listCurriculumSemesters(orgId, curriculumId);
    }
}
