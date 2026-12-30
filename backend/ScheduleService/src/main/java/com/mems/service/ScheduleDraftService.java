package com.mems.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.client.EligibleTeacherInfo;
import com.mems.client.FacilityClient;
import com.mems.client.PeopleClient;
import com.mems.client.RoomInfo;
import com.mems.dto.AvailableRoomResponse;
import com.mems.dto.ScheduleDraftConfirmResponse;
import com.mems.dto.ScheduleDraftDetailResponse;
import com.mems.dto.ScheduleDraftItemResponse;
import com.mems.dto.ScheduleDraftPatchRequest;
import com.mems.dto.ScheduleDraftRequest;
import com.mems.dto.ScheduleDraftSummaryResponse;
import com.mems.dto.ScheduleDraftUnscheduledResponse;
import com.mems.dto.ScheduleRequest;
import com.mems.dto.SchedulingRequirements;
import com.mems.dto.SessionRequirement;
import com.mems.dto.UnschedulableRequirement;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.ClassSlotRuleRepository;
import com.mems.repository.OrgScheduleSettingRepository;
import com.mems.repository.ScheduleDraftRepository;
import com.mems.repository.ScheduleDraftRepository.DraftRow;
import com.mems.repository.ScheduleDraftRepository.ItemRow;
import com.mems.repository.ScheduleDraftRepository.UnscheduledRow;
import com.mems.repository.ScheduleResourceReservationRepository;
import com.mems.repository.TeacherAvailabilityRepository;
import com.mems.repository.TeacherUnavailableTimeRepository;
import com.mems.repository.TimeSlotRepository;
import com.mems.schedule.OrgScheduleSetting;
import com.mems.schedule.ScheduleRules;
import com.mems.schedule.TeacherUnavailableTime;
import com.mems.schedule.TimeSlot;
import com.mems.scheduling.AutoScheduleSolver;
import com.mems.scheduling.EffectiveTeacherConstraint;
import com.mems.scheduling.SolverInput;
import com.mems.scheduling.SolverOptions;
import com.mems.scheduling.SolverPlacement;
import com.mems.scheduling.SolverResult;
import com.mems.scheduling.SolverRoom;
import com.mems.scheduling.SolverUnscheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/**
 * Lịch nháp: chạy bộ xếp lịch thuần rồi lưu kết quả, cho phép sửa tay từng buổi và
 * chỉ ghi `session` khi người dùng xác nhận (một transaction, all-or-nothing).
 */
@Service
public class ScheduleDraftService {
    private static final ZoneId ZONE = ScheduleRules.BUSINESS_ZONE;
    private static final int DRAFT_TTL_DAYS = 7;
    private static final int RESERVATION_TTL_HOURS = 72;
    private static final long SOLVER_MAX_MILLIS = SolverOptions.DEFAULT_MAX_MILLIS;
    private static final int SOLVER_MAX_STEPS = SolverOptions.DEFAULT_MAX_STEPS;
    private static final double SOLVER_MIN_COVERAGE = SolverOptions.DEFAULT_MIN_COVERAGE;

    private final ScheduleDraftRepository drafts;
    private final SchedulingRequirementBuilder builder;
    private final AutoScheduleSolver solver;
    private final TimeSlotRepository timeSlots;
    private final ClassSlotRuleRepository classRules;
    private final TeacherAvailabilityRepository availability;
    private final TeacherUnavailableTimeRepository unavailableTimes;
    private final OrgScheduleSettingRepository orgSettings;
    private final ScheduleService scheduleService;
    private final DraftItemValidator validator;
    private final PeopleClient people;
    private final FacilityClient facility;
    private final ObjectMapper mapper;
    private final TransactionTemplate transaction;
    private ScheduleResourceReservationRepository reservations;

    @org.springframework.beans.factory.annotation.Autowired
    public void setReservations(ScheduleResourceReservationRepository reservations) {
        this.reservations = reservations;
    }

    public ScheduleDraftService(ScheduleDraftRepository drafts, SchedulingRequirementBuilder builder,
                                AutoScheduleSolver solver, TimeSlotRepository timeSlots,
                                ClassSlotRuleRepository classRules,
                                TeacherAvailabilityRepository availability,
                                TeacherUnavailableTimeRepository unavailableTimes,
                                OrgScheduleSettingRepository orgSettings,
                                ScheduleService scheduleService, DraftItemValidator validator,
                                PeopleClient people, FacilityClient facility, ObjectMapper mapper,
                                PlatformTransactionManager transactionManager) {
        this.drafts = drafts;
        this.builder = builder;
        this.solver = solver;
        this.timeSlots = timeSlots;
        this.classRules = classRules;
        this.availability = availability;
        this.unavailableTimes = unavailableTimes;
        this.orgSettings = orgSettings;
        this.scheduleService = scheduleService;
        this.validator = validator;
        this.people = people;
        this.facility = facility;
        this.mapper = mapper;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    // ---------------------------------------------------------------- create

    @Transactional
    public ScheduleDraftDetailResponse create(String orgId, String departmentId, String userId,
                                              ScheduleDraftRequest request) {
        if (request.dateTo().isBefore(request.dateFrom())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Khoảng ngày không hợp lệ");
        }
        // Backend tự xác thực quan hệ lớp - Khoa (không tin dữ liệu Frontend)
        if (request.facultyDepartmentId() != null && !request.facultyDepartmentId().isBlank()) {
            String expectedFaculty = request.facultyDepartmentId().trim();
            for (String cid : request.classIds()) {
                var cInfo = people.classInfo(orgId, cid);
                if (cInfo == null) {
                    throw new AppException(ErrorCode.CLASS_NOT_FOUND, "Không tìm thấy lớp " + cid);
                }
                if (cInfo.facultyDepartmentId() != null && !expectedFaculty.equals(cInfo.facultyDepartmentId())) {
                    throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "Lớp " + cInfo.classCode() + " không thuộc Khoa đã chọn");
                }
            }
        }
        List<TimeSlot> slots = timeSlots.listByOrg(orgId);
        if (slots.isEmpty()) throw new AppException(ErrorCode.SCHEDULE_CONFIG_MISSING);

        Integer requestedSemester = (request.semesterNo() != null && request.semesterNo() > 0)
            ? request.semesterNo() : null;
        SchedulingRequirements requirements = builder.build(orgId, request.classIds(),
            requestedSemester, request.dateFrom(), request.dateTo());
        List<SessionRequirement> items = requirements.requirements();
        if (items.isEmpty()) {
            // Không lớp nào có môn cần xếp phòng trong học kỳ đã chọn: báo lỗi rõ ràng thay vì lưu lịch nháp rỗng.
            String reason = requirements.unschedulable().stream()
                .map(UnschedulableRequirement::reason)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(requestedSemester != null
                    ? "Các lớp đã chọn chưa có môn học cần xếp phòng trong Học kỳ " + requestedSemester
                    : "Không lớp nào có môn học trong chương trình để xếp lịch");
            throw new AppException(ErrorCode.VALIDATION_ERROR, reason);
        }

        List<SolverRoom> rooms;
        try {
            Set<String> allowedRoomIds = request.roomIds() == null || request.roomIds().isEmpty()
                ? null : new HashSet<>(request.roomIds());
            rooms = facility.roomsOfOrg(orgId).stream()
                .filter(room -> "ACTIVE".equalsIgnoreCase(room.status()) && room.brokenEquipmentCount() == 0)
                .filter(room -> allowedRoomIds == null || allowedRoomIds.contains(room.id()))
                .map(room -> new SolverRoom(room.id(), room.code(), room.capacity(), room.roomType()))
                .toList();
        } catch (AppException ex) {
            if (ex.getErrorCode() != ErrorCode.FACILITY_UNAVAILABLE) throw ex;
            // Facility chưa sẵn sàng: vẫn xếp giờ, buổi học để trống phòng (tính năng phòng tạm hoãn).
            rooms = syntheticRooms(items);
        }

        Set<String> teacherIds = new LinkedHashSet<>();
        Set<String> classIds = new LinkedHashSet<>();
        for (SessionRequirement item : items) {
            classIds.add(item.classId());
            if (item.teacherId() != null) teacherIds.add(item.teacherId());
            item.candidateTeachers().stream().map(EligibleTeacherInfo::userId)
                .filter(Objects::nonNull).forEach(teacherIds::add);
        }
        Map<String, List<com.mems.schedule.TeacherAvailability>> teacherAvailability =
            availability.listByTeachers(orgId, teacherIds);
        Map<String, List<com.mems.schedule.ClassSlotRule>> slotRules =
            classRules.listByClasses(orgId, classIds);

        LocalDate windowFrom = items.stream().map(SessionRequirement::windowFrom)
            .min(LocalDate::compareTo).orElse(request.dateFrom());
        LocalDate windowTo = items.stream().map(SessionRequirement::windowTo)
            .max(LocalDate::compareTo).orElse(request.dateTo());
        Instant rangeStart = windowFrom.atStartOfDay(ZONE).toInstant();
        Instant rangeEnd = windowTo.plusDays(1).atStartOfDay(ZONE).toInstant();
        List<com.mems.scheduling.ExistingSession> existing = new ArrayList<>(
            scheduleService.listExistingSessions(orgId, rangeStart, rangeEnd));
        if (reservations != null) {
            existing.addAll(reservations.listActiveAsExistingSessions(orgId, rangeStart, rangeEnd, null));
        }

        OrgScheduleSetting orgSetting = orgSettings.getOrDefault(orgId);
        Map<String, EffectiveTeacherConstraint> constraintsMap = new HashMap<>();
        for (String tId : teacherIds) {
            constraintsMap.put(tId, people.effectiveConstraints(orgId, tId));
        }
        Map<String, List<TeacherUnavailableTime>> adHocUnavailable =
            unavailableTimes.listApprovedOverlapping(orgId, teacherIds, rangeStart, rangeEnd);

        SolverOptions options = new SolverOptions(SOLVER_MAX_MILLIS, SOLVER_MAX_STEPS,
            SOLVER_MIN_COVERAGE, allowedWeekdays(request.sessionDays()));
        SolverResult result = solver.solve(new SolverInput(items, slots, rooms,
            teacherAvailability, slotRules, existing, options,
            orgSetting, constraintsMap, adHocUnavailable));

        LocalDate firstMonday = mondayOf(request.dateFrom());
        Map<String, String> teacherNames = teacherNames(items);
        Map<String, String> subjectNames = new HashMap<>();
        items.forEach(item -> subjectNames.put(subjectKey(item.classId(), item.subjectId()),
            item.subjectName()));
        Map<String, String> roomCodes = new HashMap<>();
        rooms.forEach(room -> roomCodes.put(room.id(), room.code()));

        String draftId = UUID.randomUUID().toString();
        List<ItemRow> itemRows = new ArrayList<>();
        for (SolverPlacement placement : result.placements()) {
            boolean noRoom = placement.roomId() != null
                && placement.roomId().startsWith(SolverRoom.NO_ROOM_PREFIX);
            itemRows.add(new ItemRow(UUID.randomUUID().toString(), draftId, placement.classId(),
                placement.subjectId(), placement.teacherId(),
                teacherNames.get(placement.teacherId()), noRoom ? null : placement.roomId(),
                noRoom ? null : roomCodes.get(placement.roomId()),
                subjectNames.get(subjectKey(placement.classId(), placement.subjectId())),
                placement.start(), placement.end(),
                weekOf(placement.date(), firstMonday), placement.isException(),
                placement.exceptionType(), placement.exceptionReason(), false));
        }
        List<UnscheduledRow> unscheduledRows = new ArrayList<>();
        for (UnschedulableRequirement blocked : requirements.unschedulable()) {
            unscheduledRows.add(new UnscheduledRow(UUID.randomUUID().toString(),
                blocked.classId(), blocked.subjectId(), null,
                nonBlank(blocked.reason(), "Không xếp được môn học")));
        }
        for (SolverUnscheduled failed : result.unscheduled()) {
            unscheduledRows.add(new UnscheduledRow(UUID.randomUUID().toString(),
                failed.classId(), failed.subjectId(), failed.sessionNo(),
                nonBlank(failed.reason(), "Không xếp được buổi học")));
        }

        DraftParams params = new DraftParams(List.copyOf(new LinkedHashSet<>(request.classIds())),
            request.dateFrom(), request.dateTo(), request.sessionDays());
        DraftSummary summary = new DraftSummary(itemRows.size(), unscheduledRows.size(),
            result.stats().exceptionCount(), result.stats().complete(), result.stats().steps(),
            result.stats().elapsedMillis(), totalWeeks(request.dateFrom(), request.dateTo()));

        int semesterNo = request.semesterNo() != null && request.semesterNo() > 0 ? request.semesterNo() : 1;
        String facultyDeptId = request.facultyDepartmentId() != null && !request.facultyDepartmentId().isBlank()
            ? request.facultyDepartmentId().trim() : null;
        drafts.insertDraft(draftId, orgId, departmentId, facultyDeptId, semesterNo,
            toJson(params), toJson(summary), userId, Instant.now());
        itemRows.forEach(drafts::insertItem);
        unscheduledRows.forEach(row -> drafts.insertUnscheduled(row.id(), draftId, row.classId(),
            row.subjectId(), row.sessionNo(), row.reason()));
        drafts.insertHistory(orgId, draftId, null, "DRAFT", userId, userId,
            "CREATE", "Tạo bản nháp lịch tự động", null);

        return detail(orgId, departmentId, draftId, 1);
    }

    // ------------------------------------------------------------------ read

    @Transactional(readOnly = true)
    public List<ScheduleDraftSummaryResponse> list(String orgId, String departmentId, String status) {
        return toSummaries(drafts.listDrafts(orgId, departmentId, status));
    }

    @Transactional(readOnly = true)
    public List<ScheduleDraftSummaryResponse> listFacultyDrafts(String orgId, String facultyDepartmentId, String status) {
        return toSummaries(drafts.listFacultyDrafts(orgId, facultyDepartmentId, status));
    }

    private List<ScheduleDraftSummaryResponse> toSummaries(List<DraftRow> rows) {
        List<ScheduleDraftSummaryResponse> result = new ArrayList<>();
        for (DraftRow row : rows) {
            DraftParams params = readParams(row.params());
            DraftSummary summary = readSummary(row.summary());
            result.add(new ScheduleDraftSummaryResponse(row.id(), row.status(),
                row.departmentId(), row.facultyDepartmentId(), row.semesterNo(),
                params.classIds(), params.dateFrom(), params.dateTo(),
                summary == null ? 0 : summary.itemCount(),
                summary == null ? 0 : summary.unscheduledCount(),
                summary == null ? 0 : summary.exceptionCount(),
                row.reviewNote(), row.expiresAt(),
                row.createdAt(), row.confirmedAt()));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public ScheduleDraftDetailResponse detail(String orgId, String departmentId, String draftId,
                                              int week) {
        DraftRow row = drafts.findDraft(orgId, departmentId, draftId);
        if (row == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        DraftParams params = readParams(row.params());
        DraftSummary summary = readSummary(row.summary());
        int totalWeeks = Math.max(1, summary == null
            ? totalWeeks(params.dateFrom(), params.dateTo()) : summary.totalWeeks());
        int currentWeek = Math.max(1, Math.min(week <= 0 ? 1 : week, totalWeeks));

        List<TimeSlot> slots = timeSlots.listByOrg(orgId);
        List<ItemRow> all = drafts.listItems(orgId, draftId);
        Map<String, com.mems.client.ClassInfo> classCache = new HashMap<>();
        Map<String, List<com.mems.client.ClassSubjectInfo>> classSubjectsCache = new HashMap<>();
        Map<String, String> subjectNameCache = new HashMap<>();
        for (ItemRow item : all) {
            if (item.subjectId() != null && item.subjectName() != null) {
                subjectNameCache.putIfAbsent(subjectKey(item.classId(), item.subjectId()), item.subjectName());
            }
        }
        List<ScheduleDraftItemResponse> items = new ArrayList<>();
        for (ItemRow item : all) {
            if (item.weekNo() != currentWeek) continue;
            var classInfo = resolveClassInfo(orgId, item.classId(), classCache);
            items.add(new ScheduleDraftItemResponse(item.id(), item.classId(),
                classInfo == null ? null : classInfo.classCode(),
                classInfo == null ? null : classInfo.name(),
                item.subjectId(),
                item.subjectName(), item.teacherId(), item.teacherName(), item.roomId(),
                item.roomCode(), item.start(), item.end(),
                item.start().atZone(ZONE).toLocalDate(), periodsOf(item.start(), item.end(), slots),
                item.weekNo(), item.exception(), item.exceptionType(), item.exceptionReason(),
                item.manualEdit(), item.reviewNote(), item.revisionRequested()));
        }
        List<UnscheduledRow> rawUnscheduled = drafts.listUnscheduled(orgId, draftId);
        List<ScheduleDraftUnscheduledResponse> unscheduled = rawUnscheduled.stream()
            .map(rowItem -> new ScheduleDraftUnscheduledResponse(
                rowItem.id(), rowItem.classId(), rowItem.subjectId(),
                resolveSubjectName(orgId, rowItem.classId(), rowItem.subjectId(), classSubjectsCache, subjectNameCache),
                rowItem.sessionNo(), rowItem.reason()))
            .toList();
        List<ScheduleDraftDetailResponse.ClassScheduleProgress> classProgress =
            buildClassProgress(orgId, row.semesterNo(), params.classIds(), all, rawUnscheduled, classCache, classSubjectsCache);
        int exceptionCount = (int) all.stream().filter(ItemRow::exception).count();
        return new ScheduleDraftDetailResponse(row.id(), row.status(), row.departmentId(),
            row.facultyDepartmentId(), row.semesterNo(),
            params.classIds(), params.dateFrom(), params.dateTo(), currentWeek, totalWeeks,
            items, unscheduled, all.size(), exceptionCount, unscheduled.size(),
            summary != null && summary.complete(), summary == null ? 0 : summary.steps(),
            summary == null ? 0 : summary.elapsedMillis(),
            row.reviewNote(), row.expiresAt(), row.submittedAt(), row.reviewedAt(), row.publishedAt(),
            row.createdAt(), row.confirmedAt(), classProgress);
    }

    public record ManualDraftItemRequest(
        String unscheduledId,
        String classId,
        String subjectId,
        String teacherId,
        String roomId,
        Instant startTime,
        Instant endTime
    ) {}

    @Transactional
    public ScheduleDraftDetailResponse addManualItem(String orgId, String departmentId, String draftId,
                                                     String actorId, ManualDraftItemRequest request) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"DRAFT".equals(draft.status())
            && !"REVISION_REQUIRED".equals(draft.status())
            && !"PENDING_FACULTY_REVIEW".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE);
        }
        if (request.classId() == null || request.classId().isBlank()
            || request.startTime() == null || request.endTime() == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Thiếu thông tin lớp hoặc khung giờ");
        }
        String roomId = blankToNull(request.roomId());
        String teacherId = blankToNull(request.teacherId());
        String teacherName = null;
        if (teacherId != null) {
            EligibleTeacherInfo teacher = people.teacherInfo(orgId, teacherId);
            if (teacher == null) throw new AppException(ErrorCode.TEACHER_NOT_FOUND);
            requireEligible(orgId, request.subjectId(), teacherId);
            teacherName = teacher.fullName();
        }
        List<ItemRow> existingItems = drafts.listItems(orgId, draftId);
        validator.validate(orgId, request.classId(), request.subjectId(), teacherId, roomId,
            request.startTime(), request.endTime(), existingItems, draftId);

        DraftParams params = readParams(draft.params());
        LocalDate firstMonday = mondayOf(params.dateFrom());
        LocalDate itemDate = request.startTime().atZone(ZONE).toLocalDate();
        int weekNo = Math.max(1, weekOf(itemDate, firstMonday));
        String subjectName = resolveSubjectName(orgId, request.classId(), request.subjectId(),
            new HashMap<>(), new HashMap<>());

        ItemRow newItem = new ItemRow(
            UUID.randomUUID().toString(), draftId, request.classId(), request.subjectId(),
            teacherId, teacherName, roomId, roomCode(orgId, roomId), subjectName,
            request.startTime(), request.endTime(), weekNo,
            false, null, null, true, null, false);
        drafts.insertItem(newItem);

        if (request.unscheduledId() != null && !request.unscheduledId().isBlank()) {
            drafts.deleteUnscheduledById(orgId, draftId, request.unscheduledId());
        } else if (request.subjectId() != null && !request.subjectId().isBlank()) {
            drafts.deleteOneUnscheduledByClassSubject(orgId, draftId, request.classId(), request.subjectId());
        }

        List<ItemRow> updatedItems = drafts.listItems(orgId, draftId);
        List<UnscheduledRow> remainingUnscheduled = drafts.listUnscheduled(orgId, draftId);
        DraftSummary oldSummary = readSummary(draft.summary());
        int exceptionCount = (int) updatedItems.stream().filter(ItemRow::exception).count();
        DraftSummary newSummary = new DraftSummary(
            updatedItems.size(), remainingUnscheduled.size(), exceptionCount,
            remainingUnscheduled.isEmpty(),
            oldSummary == null ? 0 : oldSummary.steps(),
            oldSummary == null ? 0 : oldSummary.elapsedMillis(),
            oldSummary == null ? totalWeeks(params.dateFrom(), params.dateTo()) : oldSummary.totalWeeks());
        drafts.updateSummary(orgId, draftId, toJson(newSummary));

        if ("PENDING_FACULTY_REVIEW".equals(draft.status()) && reservations != null) {
            reservations.reserveForDraft(orgId, draftId, updatedItems, draft.expiresAt());
        }
        drafts.insertHistory(orgId, draftId, draft.status(), draft.status(),
            actorId, actorId, "MANUAL_ADD", "Xếp thủ công buổi học bổ sung", subjectName);

        return detail(orgId, departmentId, draftId, weekNo);
    }

    private String resolveSubjectName(String orgId, String classId, String subjectId,
                                      Map<String, List<com.mems.client.ClassSubjectInfo>> classSubjectsCache,
                                      Map<String, String> subjectNameCache) {
        if (subjectId == null || subjectId.isBlank()) return null;
        String key = subjectKey(classId, subjectId);
        if (subjectNameCache.containsKey(key)) return subjectNameCache.get(key);
        var list = classSubjectsCache.computeIfAbsent(classId, cid -> people.classSubjects(orgId, cid));
        for (var cs : list) {
            if (subjectId.equals(cs.subjectId())) {
                subjectNameCache.put(key, cs.subjectName());
                return cs.subjectName();
            }
        }
        return null;
    }

    private List<ScheduleDraftDetailResponse.ClassScheduleProgress> buildClassProgress(
        String orgId, int semesterNo, List<String> classIds, List<ItemRow> allItems,
        List<UnscheduledRow> unscheduledRows,
        Map<String, com.mems.client.ClassInfo> classCache,
        Map<String, List<com.mems.client.ClassSubjectInfo>> classSubjectsCache
    ) {
        if (classIds == null || classIds.isEmpty()) return List.of();
        List<ScheduleDraftDetailResponse.ClassScheduleProgress> result = new ArrayList<>();
        for (String cid : classIds) {
            var cInfo = resolveClassInfo(orgId, cid, classCache);
            var allSubjects = classSubjectsCache.computeIfAbsent(cid, id -> people.classSubjects(orgId, id));
            int targetSem = semesterNo > 0 ? semesterNo
                : (cInfo != null && cInfo.currentSemesterNo() > 0 ? cInfo.currentSemesterNo() : 1);
            var subjects = allSubjects == null ? List.<com.mems.client.ClassSubjectInfo>of()
                : allSubjects.stream().filter(s -> s != null && s.resolvedSemesterNo() == targetSem).toList();
            List<ScheduleDraftDetailResponse.SubjectScheduleProgress> subProgress = new ArrayList<>();
            int completeSubjects = 0;
            for (var cs : subjects) {
                boolean offCampus = cs.isOffCampusExempt();
                int planned = offCampus ? 0 : (cs.plannedSessions() != null ? cs.plannedSessions()
                    : (cs.requiredSessions() != null ? cs.requiredSessions() : 0));
                int official = offCampus ? 0
                    : scheduleService.countScheduledSessions(orgId, cid, cs.subjectId(), cs.subjectName());
                int inDraft = (int) allItems.stream()
                    .filter(i -> cid.equals(i.classId()) && Objects.equals(cs.subjectId(), i.subjectId()))
                    .count();
                int unsched = (int) unscheduledRows.stream()
                    .filter(u -> cid.equals(u.classId()) && Objects.equals(cs.subjectId(), u.subjectId()))
                    .count();
                int total = official + inDraft;
                int missing = offCampus ? 0 : Math.max(0, planned - total);
                boolean ok = offCampus || (missing == 0 && unsched == 0);
                if (ok) completeSubjects++;
                subProgress.add(new ScheduleDraftDetailResponse.SubjectScheduleProgress(
                    cs.subjectId(), cs.subjectName(), planned, official, inDraft, unsched,
                    total, missing, ok,
                    cs.roomRequirement() == null ? "ANY" : cs.roomRequirement(),
                    cs.credits(), cs.enterpriseHours(), offCampus));
            }
            boolean classOk = !subjects.isEmpty() && completeSubjects == subjects.size();
            result.add(new ScheduleDraftDetailResponse.ClassScheduleProgress(
                cid,
                cInfo == null ? null : cInfo.classCode(),
                cInfo == null ? null : cInfo.name(),
                targetSem,
                classOk, subjects.size(), completeSubjects, subProgress));
        }
        return result;
    }

    // ----------------------------------------------------------------- patch

    @Transactional
    public ScheduleDraftItemResponse patchItem(String orgId, String departmentId, String draftId,
                                               String itemId, ScheduleDraftPatchRequest request) {
        DraftRow draft = drafts.findDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"DRAFT".equals(draft.status())
            && !"REVISION_REQUIRED".equals(draft.status())
            && !"PENDING_FACULTY_REVIEW".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE);
        }
        ItemRow item = drafts.findItem(orgId, draftId, itemId);
        if (item == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_ITEM_NOT_FOUND);

        boolean hasStart = request.startTime() != null;
        boolean hasEnd = request.endTime() != null;
        if (hasStart != hasEnd) {
            throw new AppException(ErrorCode.INVALID_TIME_RANGE,
                "Phải gửi cả giờ bắt đầu và giờ kết thúc");
        }
        Instant start = hasStart ? request.startTime() : item.start();
        Instant end = hasEnd ? request.endTime() : item.end();
        String roomId = request.roomId() == null ? item.roomId() : blankToNull(request.roomId());
        String teacherId = request.teacherId() == null ? item.teacherId()
            : blankToNull(request.teacherId());
        String teacherName = item.teacherName();
        if (request.teacherId() != null) {
            if (teacherId == null) {
                teacherName = null;
            } else {
                EligibleTeacherInfo teacher = people.teacherInfo(orgId, teacherId);
                if (teacher == null) throw new AppException(ErrorCode.TEACHER_NOT_FOUND);
                requireEligible(orgId, item.subjectId(), teacherId);
                teacherName = teacher.fullName();
            }
        }

        List<ItemRow> others = drafts.listItems(orgId, draftId).stream()
            .filter(other -> !other.id().equals(itemId)).toList();
        validator.validate(orgId, item.classId(), item.subjectId(), teacherId, roomId,
            start, end, others, draftId);

        drafts.updateItem(orgId, draftId, itemId, roomId, roomCode(orgId, roomId), teacherId,
            teacherName, start, end);
        ItemRow updated = drafts.findItem(orgId, draftId, itemId);
        // Nếu đang giữ chỗ, cập nhật lại reservation cho draft
        if ("PENDING_FACULTY_REVIEW".equals(draft.status()) && reservations != null) {
            reservations.reserveForDraft(orgId, draftId, drafts.listItems(orgId, draftId), draft.expiresAt());
        }
        List<TimeSlot> slots = timeSlots.listByOrg(orgId);
        var classInfo = resolveClassInfo(orgId, updated.classId(), new HashMap<>());
        return new ScheduleDraftItemResponse(updated.id(), updated.classId(),
            classInfo == null ? null : classInfo.classCode(),
            classInfo == null ? null : classInfo.name(),
            updated.subjectId(),
            updated.subjectName(), updated.teacherId(), updated.teacherName(), updated.roomId(),
            updated.roomCode(), updated.start(), updated.end(),
            updated.start().atZone(ZONE).toLocalDate(),
            periodsOf(updated.start(), updated.end(), slots), updated.weekNo(),
            updated.exception(), updated.exceptionType(), updated.exceptionReason(),
            updated.manualEdit());
    }

    // --------------------------------------------------------------- workflow: submit / review / publish

    @Transactional
    public ScheduleDraftDetailResponse submitForFacultyReview(String orgId, String departmentId,
                                                              String draftId, String actorId, String note) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"DRAFT".equals(draft.status()) && !"REVISION_REQUIRED".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE,
                "Chỉ bản nháp ở trạng thái DRAFT hoặc REVISION_REQUIRED mới được gửi Khoa duyệt");
        }
        List<ItemRow> items = drafts.listItems(orgId, draftId);
        if (items.isEmpty()) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_CONFIRM_FAILED,
                "Bản nháp không có buổi học nào để gửi duyệt");
        }
        Instant now = Instant.now();
        Instant expiresAt = now.plus(RESERVATION_TTL_HOURS, ChronoUnit.HOURS);
        if (reservations != null) {
            reservations.reserveForDraft(orgId, draftId, items, expiresAt);
        }
        drafts.markSubmitted(orgId, draftId, actorId, now, expiresAt);
        drafts.insertHistory(orgId, draftId, draft.status(), "PENDING_FACULTY_REVIEW",
            actorId, actorId, "SUBMIT_FOR_REVIEW", "Gửi bản nháp lịch đến Khoa duyệt", note);
        syncDraftClassesSemester(orgId, draft, "SCHEDULE_DRAFT_PENDING_FACULTY", actorId, note);
        return detail(orgId, departmentId, draftId, 1);
    }

    @Transactional
    public ScheduleDraftDetailResponse facultyApprove(String orgId, String departmentId,
                                                      String draftId, String actorId, String note) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"PENDING_FACULTY_REVIEW".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE,
                "Chỉ bản nháp đang chờ Khoa duyệt mới có thể duyệt");
        }
        Instant now = Instant.now();
        drafts.markFacultyApproved(orgId, draftId, actorId, note, now);
        drafts.insertHistory(orgId, draftId, draft.status(), "FACULTY_APPROVED",
            actorId, actorId, "FACULTY_APPROVE", "Khoa duyệt bản nháp lịch", note);
        syncDraftClassesSemester(orgId, draft, "SCHEDULE_APPROVED", actorId, note);
        return detail(orgId, departmentId, draftId, 1);
    }

    @Transactional
    public ScheduleDraftDetailResponse requestRevision(String orgId, String departmentId,
                                                       String draftId, String actorId,
                                                       String note, List<String> itemIds) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"PENDING_FACULTY_REVIEW".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE,
                "Chỉ bản nháp đang chờ Khoa duyệt mới có thể yêu cầu chỉnh sửa");
        }
        if (itemIds != null) {
            for (String iid : itemIds) {
                if (iid != null && !iid.isBlank()) {
                    drafts.markItemRevision(orgId, draftId, iid, true, note);
                }
            }
        }
        Instant now = Instant.now();
        drafts.markRevisionRequired(orgId, draftId, actorId, note, now);
        drafts.insertHistory(orgId, draftId, draft.status(), "REVISION_REQUIRED",
            actorId, actorId, "REQUEST_REVISION", "Khoa yêu cầu chỉnh sửa bản nháp", note);
        syncDraftClassesSemester(orgId, draft, "SCHEDULE_REVISION_REQUIRED", actorId, note);
        return detail(orgId, departmentId, draftId, 1);
    }

    @Transactional
    public ScheduleDraftDetailResponse facultyReject(String orgId, String departmentId,
                                                     String draftId, String actorId, String note) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if (!"PENDING_FACULTY_REVIEW".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE,
                "Chỉ bản nháp đang chờ Khoa duyệt mới có thể từ chối");
        }
        if (reservations != null) {
            reservations.releaseForDraft(orgId, draftId);
        }
        Instant now = Instant.now();
        drafts.markRejected(orgId, draftId, actorId, note, now);
        drafts.insertHistory(orgId, draftId, draft.status(), "REJECTED",
            actorId, actorId, "FACULTY_REJECT", "Khoa từ chối bản nháp, giải phóng tài nguyên", note);
        return detail(orgId, departmentId, draftId, 1);
    }

    public ScheduleDraftConfirmResponse publish(String orgId, String departmentId, String draftId, String actorId) {
        return confirmOrPublish(orgId, departmentId, draftId, actorId, true);
    }

    // --------------------------------------------------------------- confirm

    public ScheduleDraftConfirmResponse confirm(String orgId, String departmentId, String draftId) {
        return confirmOrPublish(orgId, departmentId, draftId, "SYSTEM", false);
    }

    private ScheduleDraftConfirmResponse confirmOrPublish(String orgId, String departmentId,
                                                          String draftId, String actorId, boolean requireApproved) {
        ScheduleDraftConfirmResponse response = transaction.execute(status -> {
            DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
            if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
            if (requireApproved && !"FACULTY_APPROVED".equals(draft.status())) {
                throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE,
                    "Bản nháp phải được Khoa duyệt (FACULTY_APPROVED) trước khi công bố chính thức");
            }
            if (!requireApproved && !"DRAFT".equals(draft.status()) && !"FACULTY_APPROVED".equals(draft.status())) {
                throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE);
            }
            if (Instant.now().isAfter(draft.createdAt().plus(DRAFT_TTL_DAYS, ChronoUnit.DAYS))) {
                throw new AppException(ErrorCode.SCHEDULE_DRAFT_EXPIRED);
            }
            List<ItemRow> items = drafts.listItems(orgId, draftId);
            if (items.isEmpty()) {
                throw new AppException(ErrorCode.SCHEDULE_DRAFT_CONFIRM_FAILED,
                    "Lịch nháp không có buổi nào để xác nhận");
            }
            // Giải phóng tạm reservation của chính draft trước khi ghi session để assertNoConflicts không tự đụng chính mình
            if (reservations != null) {
                reservations.convertForDraft(orgId, draftId);
            }
            List<ScheduleDraftConfirmResponse.FailedItem> failed = new ArrayList<>();
            int created = 0;
            for (ItemRow item : items) {
                try {
                    scheduleService.create(orgId, departmentId, new ScheduleRequest(
                        item.classId(), item.teacherId(), item.teacherName(), item.subjectName(),
                        item.roomId(), item.start(), item.end(), item.subjectId()));
                    created++;
                } catch (RuntimeException ex) {
                    failed.add(new ScheduleDraftConfirmResponse.FailedItem(item.id(), item.classId(),
                        item.subjectName(), confirmReason(ex)));
                }
            }
            if (!failed.isEmpty()) {
                status.setRollbackOnly();
                return new ScheduleDraftConfirmResponse(0, failed);
            }
            Instant now = Instant.now();
            if (requireApproved || "FACULTY_APPROVED".equals(draft.status())) {
                drafts.markPublished(orgId, draftId, actorId, now);
                drafts.insertHistory(orgId, draftId, draft.status(), "PUBLISHED",
                    actorId, actorId, "PUBLISH", "Công bố lịch học chính thức", null);
                syncDraftClassesSemester(orgId, draft, "PUBLISHED", actorId, null);
            } else {
                drafts.markConfirmed(orgId, draftId, now);
                drafts.insertHistory(orgId, draftId, draft.status(), "CONFIRMED",
                    actorId, actorId, "CONFIRM", "Xác nhận lịch học chính thức", null);
            }
            return new ScheduleDraftConfirmResponse(created, List.of());
        });
        return response == null ? new ScheduleDraftConfirmResponse(0, List.of()) : response;
    }

    // --------------------------------------------------------------- discard

    @Transactional
    public void discard(String orgId, String departmentId, String draftId) {
        DraftRow draft = drafts.lockDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        if ("CONFIRMED".equals(draft.status()) || "PUBLISHED".equals(draft.status())) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_EDITABLE);
        }
        if (reservations != null) {
            reservations.releaseForDraft(orgId, draftId);
        }
        drafts.markDiscarded(orgId, draftId, Instant.now());
        drafts.insertHistory(orgId, draftId, draft.status(), "DISCARDED",
            "SYSTEM", "Hệ thống", "DISCARD", "Hủy bản nháp và giải phóng tài nguyên", null);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> history(String orgId, String departmentId, String draftId) {
        DraftRow draft = drafts.findDraft(orgId, departmentId, draftId);
        if (draft == null) throw new AppException(ErrorCode.SCHEDULE_DRAFT_NOT_FOUND);
        return drafts.listHistory(orgId, draftId);
    }

    private void syncDraftClassesSemester(String orgId, DraftRow draft, String targetStatus,
                                          String actorId, String note) {
        DraftParams params = readParams(draft.params());
        if (params == null || params.classIds() == null) return;
        for (String classId : params.classIds()) {
            people.syncSemesterStatus(orgId, classId, draft.semesterNo(), targetStatus, actorId, note);
        }
    }

    // --------------------------------------------------------------- helpers

    private com.mems.client.ClassInfo resolveClassInfo(String orgId, String classId,
                                                       Map<String, com.mems.client.ClassInfo> cache) {
        if (classId == null || classId.isBlank()) return null;
        if (cache.containsKey(classId)) return cache.get(classId);
        com.mems.client.ClassInfo info = null;
        try {
            info = people.classInfo(orgId, classId);
        } catch (RuntimeException ignored) {
            // Giữ null để không làm lỗi chi tiết bản nháp nếu service tạm gián đoạn.
        }
        cache.put(classId, info);
        return info;
    }

    /**
     * Trả danh sách phòng còn ít nhất 1 khung giờ trống trong toàn bộ [dateFrom, dateTo];
     * phòng đã kín toàn bộ ngày học & time_slot hợp lệ sẽ bị ẩn.
     */
    @Transactional(readOnly = true)
    public List<AvailableRoomResponse> listAvailableRooms(String orgId, LocalDate dateFrom, LocalDate dateTo,
                                                          List<Integer> sessionDays) {
        if (dateFrom == null || dateTo == null || dateTo.isBefore(dateFrom)) {
            return List.of();
        }
        List<TimeSlot> activeSlots = timeSlots.listByOrg(orgId).stream()
            .filter(TimeSlot::active)
            .toList();
        if (activeSlots.isEmpty()) return List.of();

        OrgScheduleSetting orgSetting = orgSettings.getOrDefault(orgId);
        Set<Integer> allowedWeekdays = orgSetting.allowedWeekdays() == null || orgSetting.allowedWeekdays().isEmpty()
            ? Set.of(1, 2, 3, 4, 5, 6, 7)
            : orgSetting.allowedWeekdays();
        Set<Integer> requestedWeekdays = sessionDays == null || sessionDays.isEmpty()
            ? allowedWeekdays
            : sessionDays.stream().filter(allowedWeekdays::contains).collect(java.util.stream.Collectors.toSet());
        if (requestedWeekdays.isEmpty()) return List.of();

        List<LocalDate> validDates = new ArrayList<>();
        for (LocalDate d = dateFrom; !d.isAfter(dateTo); d = d.plusDays(1)) {
            if (requestedWeekdays.contains(d.getDayOfWeek().getValue())) {
                validDates.add(d);
            }
        }
        if (validDates.isEmpty()) return List.of();

        Instant rangeStart = dateFrom.atStartOfDay(ZONE).toInstant();
        Instant rangeEnd = dateTo.plusDays(1).atStartOfDay(ZONE).toInstant();
        List<com.mems.scheduling.ExistingSession> existing = new ArrayList<>(
            scheduleService.listExistingSessions(orgId, rangeStart, rangeEnd));
        if (reservations != null) {
            existing.addAll(reservations.listActiveAsExistingSessions(orgId, rangeStart, rangeEnd, null));
        }
        Map<String, List<com.mems.scheduling.ExistingSession>> byRoom = new HashMap<>();
        for (var s : existing) {
            if (s.roomId() != null) {
                byRoom.computeIfAbsent(s.roomId(), k -> new ArrayList<>()).add(s);
            }
        }

        List<RoomInfo> allRooms;
        try {
            allRooms = facility.roomsOfOrg(orgId);
        } catch (AppException ex) {
            return List.of();
        }

        int totalSlots = validDates.size() * activeSlots.size();
        List<AvailableRoomResponse> result = new ArrayList<>();
        for (RoomInfo room : allRooms) {
            if (!"ACTIVE".equalsIgnoreCase(room.status()) || room.brokenEquipmentCount() > 0) continue;
            List<com.mems.scheduling.ExistingSession> roomSessions = byRoom.getOrDefault(room.id(), List.of());
            int freeSlots = 0;
            for (LocalDate date : validDates) {
                for (TimeSlot slot : activeSlots) {
                    Instant slotStart = date.atTime(slot.start()).atZone(ZONE).toInstant();
                    Instant slotEnd = date.atTime(slot.end()).atZone(ZONE).toInstant();
                    boolean occupied = false;
                    for (var s : roomSessions) {
                        if (s.start().isBefore(slotEnd) && s.end().isAfter(slotStart)) {
                            occupied = true;
                            break;
                        }
                    }
                    if (!occupied) freeSlots++;
                }
            }
            if (freeSlots <= 0) continue; // Ẩn phòng đã kín 100% khung giờ hợp lệ
            String status = freeSlots == totalSlots ? "AVAILABLE" : "PARTIAL";
            result.add(new AvailableRoomResponse(room.id(), room.code(), room.name(),
                room.capacity(), room.roomType(), room.building(), room.floor(),
                totalSlots, freeSlots, status));
        }
        return result;
    }

    private void requireEligible(String orgId, String subjectId, String teacherId) {
        if (subjectId == null || subjectId.isBlank()) return;
        boolean eligible = people.eligibleTeachers(orgId, subjectId).stream()
            .anyMatch(teacher -> teacherId.equals(teacher.userId()));
        if (!eligible) {
            throw new AppException(ErrorCode.SCHEDULE_DRAFT_ITEM_CONFLICT,
                "Giáo viên không đủ điều kiện dạy môn này");
        }
    }

    private String roomCode(String orgId, String roomId) {
        if (roomId == null || roomId.isBlank()) return null;
        RoomInfo room = facility.room(orgId, roomId);
        return room == null ? null : room.code();
    }

    private List<Integer> periodsOf(Instant start, Instant end, List<TimeSlot> slots) {
        java.time.LocalTime local = start.atZone(ZONE).toLocalTime();
        int startPeriod = slots.stream()
            .filter(slot -> slot.active() && slot.start().equals(local))
            .mapToInt(TimeSlot::periodNo).findFirst().orElse(-1);
        if (startPeriod < 0) return List.of();
        int minutes = (int) Duration.between(start, end).toMinutes();
        return ScheduleRules.sessionPeriods(slots, startPeriod, minutes);
    }

    /** Một "phòng ảo" cho mỗi cặp lớp–môn để solver vẫn xếp được giờ khi chưa có dữ liệu phòng. */
    private List<SolverRoom> syntheticRooms(List<SessionRequirement> items) {
        Map<String, SolverRoom> unique = new LinkedHashMap<>();
        for (SessionRequirement item : items) {
            String id = SolverRoom.noRoomId(item.classId(), item.subjectId());
            unique.putIfAbsent(id, new SolverRoom(id, null, Integer.MAX_VALUE, null));
        }
        return List.copyOf(unique.values());
    }

    private Map<String, String> teacherNames(List<SessionRequirement> requirements) {
        Map<String, String> names = new HashMap<>();
        for (SessionRequirement item : requirements) {
            for (EligibleTeacherInfo teacher : item.candidateTeachers()) {
                if (teacher.userId() != null && teacher.fullName() != null) {
                    names.putIfAbsent(teacher.userId(), teacher.fullName());
                }
            }
        }
        return names;
    }

    private Set<Integer> allowedWeekdays(List<Integer> sessionDays) {
        if (sessionDays == null) return Set.of();
        Set<Integer> days = new LinkedHashSet<>();
        for (Integer day : sessionDays) {
            if (day != null && day >= 1 && day <= 7) days.add(day);
        }
        return days;
    }

    private String confirmReason(Throwable ex) {
        if (ex instanceof AppException app) {
            return switch (app.getErrorCode()) {
                case TEACHER_SCHEDULE_CONFLICT -> "Giáo viên đã có lịch trong khung giờ này";
                case ROOM_SCHEDULE_CONFLICT -> "Phòng đã được đặt trong khung giờ này";
                case CLASS_SCHEDULE_CONFLICT -> "Lớp đã có buổi học trong khung giờ này";
                case ROOM_NOT_AVAILABLE -> "Phòng không khả dụng hoặc không đủ chỗ";
                case ROOM_TYPE_MISMATCH -> "Môn này cần phòng máy";
                case CLASS_NOT_SCHEDULABLE -> "Lớp đã đóng hoặc đã kết thúc";
                case CLASS_NOT_FOUND -> "Lớp không còn tồn tại";
                case INVALID_TIME_RANGE -> "Khung giờ không hợp lệ";
                default -> app.getMessage();
            };
        }
        return "Không tạo được buổi học";
    }

    private int weekOf(LocalDate date, LocalDate firstMonday) {
        long weeks = ChronoUnit.WEEKS.between(firstMonday, mondayOf(date));
        return (int) weeks + 1;
    }

    private int totalWeeks(LocalDate from, LocalDate to) {
        return (int) ChronoUnit.WEEKS.between(mondayOf(from), mondayOf(to)) + 1;
    }

    private LocalDate mondayOf(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    private String subjectKey(String classId, String subjectId) {
        return classId + "|" + subjectId;
    }

    private String nonBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String toJson(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Không lưu được lịch nháp");
        }
    }

    private DraftParams readParams(String json) {
        try {
            return mapper.readValue(json, DraftParams.class);
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Lịch nháp bị hỏng dữ liệu");
        }
    }

    private DraftSummary readSummary(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return mapper.readValue(json, DraftSummary.class);
        } catch (JsonProcessingException ex) {
            return null;
        }
    }

    public record DraftParams(List<String> classIds, LocalDate dateFrom, LocalDate dateTo,
                              List<Integer> sessionDays) {}

    public record DraftSummary(int itemCount, int unscheduledCount, int exceptionCount,
                               boolean complete, long steps, long elapsedMillis, int totalWeeks) {}
}
