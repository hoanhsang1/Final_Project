package com.mems.service;

import com.mems.client.ClassInfo;
import com.mems.client.ClassSubjectInfo;
import com.mems.client.FacilityClient;
import com.mems.client.PeopleClient;
import com.mems.client.RoomInfo;
import com.mems.client.StudentClass;
import com.mems.dto.RoomSuggestionResponse;
import com.mems.dto.ScheduleRequest;
import com.mems.dto.ScheduleResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.ScheduleResourceReservationRepository;
import com.mems.schedule.ScheduleRules;
import com.mems.scheduling.ExistingSession;
import com.mems.scheduling.SolverOptions;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/**
 * Buổi học theo phòng ban. Kiểm tra trùng giáo viên/phòng/lớp trong cùng khung giờ,
 * chặn lớp đã đóng/hủy và phòng đang bảo trì hoặc có thiết bị hỏng.
 */
@Service
public class ScheduleService {
    private static final String CLASS_CANCELLED = "DA_HUY";
    private static final String CLASS_FINISHED = "DA_KET_THUC";
    private static final int MAX_SESSIONS_PER_CLASS_PER_DAY =
        SolverOptions.DEFAULT_MAX_SESSIONS_PER_DAY_PER_CLASS;
    private static final int MAX_MINUTES_PER_CLASS_PER_DAY =
        SolverOptions.DEFAULT_MAX_MINUTES_PER_DAY_PER_CLASS;

    private final JdbcTemplate jdbc;
    private final PeopleClient people;
    private final FacilityClient facility;
    private ScheduleResourceReservationRepository reservations;

    public ScheduleService(JdbcTemplate jdbc, PeopleClient people, FacilityClient facility) {
        this.jdbc = jdbc;
        this.people = people;
        this.facility = facility;
    }

    @Autowired
    public void setReservations(ScheduleResourceReservationRepository reservations) {
        this.reservations = reservations;
    }

    public record SubjectSessionSummary(int scheduledSessions, int executedSessions, int remainingScheduledSessions) {}

    // --------------------------------------------------------------- queries

    @Transactional(readOnly = true)
    public List<ScheduleResponse> list(String orgId, String departmentId, Instant from, Instant to,
                                       String classId) {
        return list(orgId, departmentId, from, to, classId, null);
    }

    @Transactional(readOnly = true)
    public List<ScheduleResponse> list(String orgId, String departmentId, Instant from, Instant to,
                                       String classId, String roomId) {
        StringBuilder sql = new StringBuilder("""
            SELECT s.id, s.class_id, c.code AS class_code, c.name AS class_name, s.teacher_id,
                   s.teacher_name, s.room_id, s.room_code, s.subject_name,
                   s.start_time, s.end_time, s.status, s.department_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.department_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
            """);
        List<Object> args = new ArrayList<>(List.of(orgId, departmentId));
        if (classId != null && !classId.isBlank()) {
            sql.append(" AND s.class_id=?");
            args.add(classId);
        }
        if (roomId != null && !roomId.isBlank()) {
            sql.append(" AND s.room_id=?");
            args.add(roomId);
        }
        if (from != null) {
            sql.append(" AND s.end_time>=?");
            args.add(Timestamp.from(from));
        }
        if (to != null) {
            sql.append(" AND s.start_time<=?");
            args.add(Timestamp.from(to));
        }
        sql.append(" ORDER BY s.start_time");
        return jdbc.query(sql.toString(), this::map, args.toArray());
    }

    /** Lịch chính thức của một phòng trên toàn tổ chức (không bao gồm draft, bỏ qua bản ghi đã xóa). */
    @Transactional(readOnly = true)
    public List<ScheduleResponse> listByRoom(String orgId, String roomId, Instant from, Instant to) {
        if (roomId == null || roomId.isBlank()) return List.of();
        StringBuilder sql = new StringBuilder("""
            SELECT s.id, s.class_id, c.code AS class_code, c.name AS class_name, s.teacher_id,
                   s.teacher_name, s.room_id, s.room_code, s.subject_name,
                   s.start_time, s.end_time, s.status, s.department_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.room_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
            """);
        List<Object> args = new ArrayList<>(List.of(orgId, roomId));
        if (from != null) {
            sql.append(" AND s.end_time>=?");
            args.add(Timestamp.from(from));
        }
        if (to != null) {
            sql.append(" AND s.start_time<=?");
            args.add(Timestamp.from(to));
        }
        sql.append(" ORDER BY s.start_time");
        return jdbc.query(sql.toString(), this::map, args.toArray());
    }

    @Transactional
    public ScheduleResponse create(String orgId, String departmentId, ScheduleRequest request) {
        validateWindow(request);
        ClassInfo info = requireClass(orgId, request.classId());
        String teacherId = resolveTeacher(info, request.teacherId());
        validateRoom(orgId, info, request.roomId(),
            roomRequirementFor(orgId, request.classId(), request.subjectId()));

        ensureClassMirror(orgId, info, request);
        lockResources(orgId, teacherId, request.roomId());
        assertNoConflicts(orgId, teacherId, request.roomId(), request.classId(),
            request.startTime(), request.endTime(), null);

        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        String teacherName = request.teacherName() != null ? request.teacherName() : info.teacherName();
        String subjectName = request.subjectName() != null ? request.subjectName() : info.subjectName();
        assertDailyLimits(orgId, request.classId(), request.subjectId(), subjectName,
            request.startTime(), request.endTime(), null);
        jdbc.update("""
            INSERT INTO session(id, class_id, teacher_id, teacher_name, room_id, room_code,
                                subject_name, subject_id, start_time, end_time, status, department_id,
                                created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,'scheduled',?,?,?)
            """, id, request.classId(), teacherId, teacherName,
            blankToNull(request.roomId()), resolveRoomCode(orgId, request.roomId()),
            subjectName, blankToNull(request.subjectId()),
            Timestamp.from(request.startTime()), Timestamp.from(request.endTime()),
            departmentId, now, now);
        return requireSession(orgId, departmentId, id);
    }

    @Transactional
    public ScheduleResponse update(String orgId, String departmentId, String sessionId,
                                   ScheduleRequest request) {
        ScheduleResponse before = requireSession(orgId, departmentId, sessionId);
        if ("cancelled".equals(before.status())) {
            throw new AppException(ErrorCode.CONFLICT, "Cancelled sessions cannot be updated");
        }
        validateWindow(request);
        ClassInfo info = requireClass(orgId, request.classId());
        String teacherId = resolveTeacher(info, request.teacherId());
        validateRoom(orgId, info, request.roomId(),
            roomRequirementFor(orgId, request.classId(), request.subjectId()));

        ensureClassMirror(orgId, info, request);
        lockResources(orgId, teacherId, request.roomId());
        assertNoConflicts(orgId, teacherId, request.roomId(), request.classId(),
            request.startTime(), request.endTime(), sessionId);
        assertDailyLimits(orgId, request.classId(), request.subjectId(), info.subjectName(),
            request.startTime(), request.endTime(), sessionId);

        jdbc.update("""
            UPDATE session SET class_id=?, teacher_id=?, teacher_name=?, room_id=?, room_code=?,
                             subject_name=?, subject_id=?, start_time=?, end_time=?, updated_at=?
            WHERE id=? AND department_id=? AND deleted_at IS NULL
            """, request.classId(), teacherId, info.teacherName(),
            blankToNull(request.roomId()), resolveRoomCode(orgId, request.roomId()),
            info.subjectName(), blankToNull(request.subjectId()),
            Timestamp.from(request.startTime()), Timestamp.from(request.endTime()),
            Timestamp.from(Instant.now()), sessionId, departmentId);
        return requireSession(orgId, departmentId, sessionId);
    }

    @Transactional
    public ScheduleResponse cancel(String orgId, String departmentId, String sessionId) {
        requireSession(orgId, departmentId, sessionId);
        jdbc.update("""
            UPDATE session SET status='cancelled', updated_at=?
            WHERE id=? AND department_id=? AND deleted_at IS NULL
            """, Timestamp.from(Instant.now()), sessionId, departmentId);
        return requireSession(orgId, departmentId, sessionId);
    }

    @Transactional
    public void delete(String orgId, String departmentId, String sessionId) {
        requireSession(orgId, departmentId, sessionId);
        jdbc.update("""
            UPDATE session SET deleted_at=?, updated_at=?
            WHERE id=? AND department_id=? AND deleted_at IS NULL
            """, Timestamp.from(Instant.now()), Timestamp.from(Instant.now()),
            sessionId, departmentId);
    }

    /** Lịch của chính giáo viên hoặc lớp của chính học sinh. */
    @Transactional(readOnly = true)
    public List<ScheduleResponse> mine(String orgId, String userId, String role,
                                       Instant from, Instant to) {
        if ("STUDENT".equals(role)) {
            List<StudentClass> classes = people.studentClasses(orgId, userId);
            if (classes.isEmpty()) return List.of();
            return byClasses(orgId, classes.stream().map(StudentClass::id).toList(), from, to);
        }
        return byTeacher(orgId, userId, from, to);
    }

    @Transactional(readOnly = true)
    public List<RoomSuggestionResponse> roomSuggestions(String orgId, String departmentId,
                                                         Instant startTime, Instant endTime) {
        return roomSuggestions(orgId, departmentId, null, startTime, endTime);
    }

    /**
     * Gợi ý phòng dùng mọi phòng của tổ chức. Có classId thì lọc theo sĩ số và
     * xếp phòng thường trước phòng máy; phòng đang bị chiếm tính trên toàn org.
     */
    @Transactional(readOnly = true)
    public List<RoomSuggestionResponse> roomSuggestions(String orgId, String departmentId,
                                                         String classId, Instant startTime,
                                                         Instant endTime) {
        Integer minCapacity = null;
        if (classId != null && !classId.isBlank()) {
            minCapacity = requireClass(orgId, classId).studentCount();
        }
        Set<String> occupied = new HashSet<>();
        if (startTime != null && endTime != null) {
            occupied.addAll(jdbc.queryForList("""
                SELECT DISTINCT s.room_id FROM session s JOIN `class` c ON c.id=s.class_id
                WHERE c.org_id=? AND s.room_id IS NOT NULL
                  AND s.deleted_at IS NULL AND s.status<>'cancelled'
                  AND s.start_time<? AND s.end_time>?
                """, String.class, orgId,
                Timestamp.from(endTime), Timestamp.from(startTime)));
        }
        List<RoomInfo> usable = new ArrayList<>();
        try {
            for (RoomInfo room : facility.roomsOfOrg(orgId)) {
                if (!"ACTIVE".equalsIgnoreCase(room.status())) continue;
                if (room.brokenEquipmentCount() > 0) continue;
                if (occupied.contains(room.id())) continue;
                if (minCapacity != null && room.capacity() < minCapacity) continue;
                usable.add(room);
            }
        } catch (AppException ex) {
            // Facility chưa sẵn sàng: gợi ý phòng rỗng thay vì chặn cả màn xếp lịch.
            if (ex.getErrorCode() != ErrorCode.FACILITY_UNAVAILABLE) throw ex;
        }
        if (minCapacity != null) {
            // Phòng thường trước; sort ổn định nên trong cùng loại giữ thứ tự theo tên.
            usable.sort(Comparator.comparing(RoomInfo::isComputerRoom));
        }
        List<RoomSuggestionResponse> result = new ArrayList<>();
        for (RoomInfo room : usable) {
            result.add(new RoomSuggestionResponse(room.id(), room.code(), room.name(),
                room.capacity(), room.status(), room.roomType()));
        }
        return result;
    }

    // --------------------------------------------------------------- helpers

    private List<ScheduleResponse> byTeacher(String orgId, String teacherId, Instant from, Instant to) {
        StringBuilder sql = new StringBuilder("""
            SELECT s.id, s.class_id, c.code AS class_code, c.name AS class_name, s.teacher_id,
                   s.teacher_name, s.room_id, s.room_code, s.subject_name,
                   s.start_time, s.end_time, s.status, s.department_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.teacher_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
            """);
        List<Object> args = new ArrayList<>(List.of(orgId, teacherId));
        appendWindow(sql, args, from, to);
        sql.append(" ORDER BY s.start_time");
        return jdbc.query(sql.toString(), this::map, args.toArray());
    }

    private List<ScheduleResponse> byClasses(String orgId, List<String> classIds, Instant from, Instant to) {
        if (classIds.isEmpty()) return List.of();
        String placeholders = String.join(",", classIds.stream().map(id -> "?").toList());
        StringBuilder sql = new StringBuilder("""
            SELECT s.id, s.class_id, c.code AS class_code, c.name AS class_name, s.teacher_id,
                   s.teacher_name, s.room_id, s.room_code, s.subject_name,
                   s.start_time, s.end_time, s.status, s.department_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id IN (""" + placeholders + """
            ) AND s.deleted_at IS NULL AND c.deleted_at IS NULL
            """);
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(classIds);
        appendWindow(sql, args, from, to);
        sql.append(" ORDER BY s.start_time");
        return jdbc.query(sql.toString(), this::map, args.toArray());
    }

    private void appendWindow(StringBuilder sql, List<Object> args, Instant from, Instant to) {
        if (from != null) {
            sql.append(" AND s.end_time>=?");
            args.add(Timestamp.from(from));
        }
        if (to != null) {
            sql.append(" AND s.start_time<=?");
            args.add(Timestamp.from(to));
        }
    }

    private ScheduleResponse map(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new ScheduleResponse(rs.getString("id"), rs.getString("class_id"),
            rs.getString("class_code"), rs.getString("class_name"), rs.getString("teacher_id"),
            rs.getString("teacher_name"), rs.getString("room_id"), rs.getString("room_code"),
            rs.getString("subject_name"),
            rs.getTimestamp("start_time").toInstant(), rs.getTimestamp("end_time").toInstant(),
            rs.getString("status"), rs.getString("department_id"));
    }

    private ScheduleResponse requireSession(String orgId, String departmentId, String id) {
        List<ScheduleResponse> rows = jdbc.query("""
            SELECT s.id, s.class_id, c.code AS class_code, c.name AS class_name, s.teacher_id,
                   s.teacher_name, s.room_id, s.room_code, s.subject_name,
                   s.start_time, s.end_time, s.status, s.department_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE s.id=? AND c.org_id=? AND s.department_id=? AND s.deleted_at IS NULL
              AND c.deleted_at IS NULL
            """, this::map, id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.SCHEDULE_NOT_FOUND);
        return rows.get(0);
    }

    private void validateWindow(ScheduleRequest request) {
        if (request.startTime() == null || request.endTime() == null
            || !request.endTime().isAfter(request.startTime())) {
            throw new AppException(ErrorCode.INVALID_TIME_RANGE);
        }
    }

    private ClassInfo requireClass(String orgId, String classId) {
        ClassInfo info = people.classInfo(orgId, classId);
        if (info == null) throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        if (CLASS_CANCELLED.equals(info.status()) || CLASS_FINISHED.equals(info.status())) {
            throw new AppException(ErrorCode.CLASS_NOT_SCHEDULABLE);
        }
        // Lớp đang chờ đóng/đã đóng cũng không nhận buổi học mới.
        if (info.closeState() != null && !"NONE".equals(info.closeState())) {
            throw new AppException(ErrorCode.CLASS_NOT_SCHEDULABLE);
        }
        return info;
    }

    private String resolveTeacher(ClassInfo info, String requestedTeacherId) {
        if (requestedTeacherId != null && !requestedTeacherId.isBlank()) {
            return requestedTeacherId;
        }
        if (info.teacherId() == null) throw new AppException(ErrorCode.TEACHER_NOT_ASSIGNED);
        return info.teacherId();
    }

    /**
     * `requiredRoomType = "COMPUTER"` bắt buộc phòng máy; null/giá trị khác thì không ràng buộc loại.
     */
    void validateRoom(String orgId, ClassInfo info, String roomId, String requiredRoomType) {
        if (roomId == null || roomId.isBlank()) return;
        RoomInfo room = facility.room(orgId, roomId);
        if (room == null) throw new AppException(ErrorCode.ROOM_NOT_AVAILABLE, "Room not found");
        if (!"ACTIVE".equalsIgnoreCase(room.status())) throw new AppException(ErrorCode.ROOM_NOT_AVAILABLE);
        if (room.brokenEquipmentCount() > 0) {
            throw new AppException(ErrorCode.ROOM_NOT_AVAILABLE,
                "Room has broken equipment and cannot be scheduled");
        }
        if (info.studentCount() > room.capacity()) {
            throw new AppException(ErrorCode.ROOM_NOT_AVAILABLE, "Room capacity is too small");
        }
        if (requiresComputerRoom(requiredRoomType) && !room.isComputerRoom()) {
            throw new AppException(ErrorCode.ROOM_TYPE_MISMATCH,
                "This subject requires a computer room");
        }
        if ("THEORY".equalsIgnoreCase(requiredRoomType) && room.isComputerRoom()) {
            throw new AppException(ErrorCode.ROOM_TYPE_MISMATCH,
                "Môn lý thuyết không xếp vào phòng máy tính");
        }
    }

    private boolean requiresComputerRoom(String requiredRoomType) {
        return "COMPUTER".equalsIgnoreCase(requiredRoomType)
            || "computer_room".equalsIgnoreCase(requiredRoomType);
    }

    /** Loại phòng yêu cầu của môn trong lớp; null khi buổi không gắn môn hoặc môn không ràng buộc. */
    private String roomRequirementFor(String orgId, String classId, String subjectId) {
        if (subjectId == null || subjectId.isBlank()) return null;
        return people.classSubjects(orgId, classId).stream()
            .filter(cs -> subjectId.equals(cs.subjectId()))
            .map(ClassSubjectInfo::roomRequirement)
            .filter(Objects::nonNull)
            .findFirst()
            .orElse(null);
    }

    /** Schedule DB giữ bản sao lớp để hiển thị; People là nguồn chuẩn. */
    private void ensureClassMirror(String orgId, ClassInfo info, ScheduleRequest request) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM `class` WHERE id=? AND org_id=?", Integer.class,
            info.id(), orgId);
        String status = "CHUA_BAT_DAU".equals(info.status()) ? "draft" : "ongoing";
        LocalDate start = info.startDate() != null
            ? info.startDate() : request.startTime().atZone(java.time.ZoneOffset.UTC).toLocalDate();
        LocalDate end = info.endDate() != null ? info.endDate() : start.plusYears(1);
        Timestamp now = Timestamp.from(Instant.now());
        if (count != null && count > 0) {
            jdbc.update("""
                UPDATE `class` SET code=?, name=?, subject=?, status=?, start_date=?, end_date=?, updated_at=?
                WHERE id=? AND org_id=?
                """, info.classCode(), info.name(), info.subjectName(), status, start, end, now, info.id(), orgId);
            return;
        }
        jdbc.update("""
            INSERT INTO `class`(id, org_id, code, name, subject, max_size, start_date, end_date,
                                status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
            """, info.id(), orgId, info.classCode(), info.name(), info.subjectName(),
            Math.max(info.studentCount(), 1), start, end, status, now, now);
    }

    private void lockResources(String orgId, String teacherId, String roomId) {
        lock(orgId, "teacher", teacherId);
        if (roomId != null && !roomId.isBlank()) lock(orgId, "room", roomId);
    }

    private void lock(String orgId, String type, String resourceId) {
        Integer count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM schedule_resource_lock
            WHERE org_id=? AND resource_type=? AND resource_id=?
            """, Integer.class, orgId, type, resourceId);
        if (count == null || count == 0) {
            try {
                jdbc.update("""
                    INSERT INTO schedule_resource_lock(org_id, resource_type, resource_id)
                    VALUES (?,?,?)
                    """, orgId, type, resourceId);
            } catch (DuplicateKeyException alreadyExists) {
                // another transaction created the lock row first
            }
        }
        jdbc.queryForList("""
            SELECT resource_id FROM schedule_resource_lock
            WHERE org_id=? AND resource_type=? AND resource_id=? FOR UPDATE
            """, String.class, orgId, type, resourceId);
    }

    void assertNoConflicts(String orgId, String teacherId, String roomId, String classId,
                           Instant start, Instant end, String excludeId) {
        assertNoConflicts(orgId, teacherId, roomId, classId, start, end, excludeId, null);
    }

    void assertNoConflicts(String orgId, String teacherId, String roomId, String classId,
                           Instant start, Instant end, String excludeId, String excludeDraftId) {
        if (countConflicts(orgId, "s.teacher_id", teacherId, start, end, excludeId) > 0) {
            throw new AppException(ErrorCode.TEACHER_SCHEDULE_CONFLICT);
        }
        if (reservations != null && teacherId != null && !teacherId.isBlank()
            && reservations.hasActiveReservationConflict(orgId, "TEACHER", teacherId, start, end, excludeDraftId)) {
            throw new AppException(ErrorCode.TEACHER_SCHEDULE_CONFLICT,
                "Giáo viên đang được giữ chỗ trong một bản nháp lịch chờ duyệt khác");
        }
        if (roomId != null && !roomId.isBlank()
            && countConflicts(orgId, "s.room_id", roomId, start, end, excludeId) > 0) {
            throw new AppException(ErrorCode.ROOM_SCHEDULE_CONFLICT);
        }
        if (reservations != null && roomId != null && !roomId.isBlank()
            && reservations.hasActiveReservationConflict(orgId, "ROOM", roomId, start, end, excludeDraftId)) {
            throw new AppException(ErrorCode.ROOM_SCHEDULE_CONFLICT,
                "Phòng học đang được giữ chỗ trong một bản nháp lịch chờ duyệt khác");
        }
        if (countConflicts(orgId, "s.class_id", classId, start, end, excludeId) > 0) {
            throw new AppException(ErrorCode.CLASS_SCHEDULE_CONFLICT);
        }
    }

    /**
     * Chặn vượt trần trong một ngày (giờ Việt Nam): mỗi môn tối đa 1 buổi,
     * mỗi lớp tối đa 2 buổi và 240 phút. Buổi đã huỷ/đã xoá không tính.
     */
    void assertDailyLimits(String orgId, String classId, String subjectId, String subjectName,
                           Instant start, Instant end, String excludeId) {
        LocalDate day = start.atZone(ScheduleRules.BUSINESS_ZONE).toLocalDate();
        Instant dayStart = day.atStartOfDay(ScheduleRules.BUSINESS_ZONE).toInstant();
        Instant dayEnd = day.plusDays(1).atStartOfDay(ScheduleRules.BUSINESS_ZONE).toInstant();
        String sql = """
            SELECT s.subject_id, s.subject_name, s.start_time, s.end_time
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
              AND s.status<>'cancelled' AND s.end_time>? AND s.start_time<?
            """ + (excludeId == null ? "" : " AND s.id<>?");
        List<Object> args = new ArrayList<>(List.of(orgId, classId,
            Timestamp.from(dayStart), Timestamp.from(dayEnd)));
        if (excludeId != null) args.add(excludeId);
        List<DailySession> sameDay = jdbc.query(sql, (rs, row) -> new DailySession(
            rs.getString("subject_id"), rs.getString("subject_name"),
            rs.getTimestamp("start_time").toInstant(), rs.getTimestamp("end_time").toInstant()),
            args.toArray());

        long minutes = Duration.between(start, end).toMinutes();
        for (DailySession existing : sameDay) {
            if (sameSubject(existing.subjectId(), existing.subjectName(), subjectId, subjectName)) {
                throw new AppException(ErrorCode.SUBJECT_DAILY_LIMIT);
            }
            minutes += Duration.between(existing.start(), existing.end()).toMinutes();
        }
        if (sameDay.size() >= MAX_SESSIONS_PER_CLASS_PER_DAY) {
            throw new AppException(ErrorCode.CLASS_DAILY_LIMIT);
        }
        if (minutes > MAX_MINUTES_PER_CLASS_PER_DAY) {
            throw new AppException(ErrorCode.CLASS_DAILY_LIMIT,
                "Lớp đã vượt " + MAX_MINUTES_PER_CLASS_PER_DAY + " phút trong ngày " + day);
        }
    }

    /** subject_id là chuẩn; buổi cũ (subject_id NULL) so theo tên như countScheduledSessions. */
    private boolean sameSubject(String rowSubjectId, String rowSubjectName,
                                String subjectId, String subjectName) {
        if (subjectId != null && !subjectId.isBlank()) {
            return subjectId.equals(rowSubjectId);
        }
        return (rowSubjectId == null || rowSubjectId.isBlank())
            && subjectName != null && !subjectName.isBlank()
            && subjectName.equals(rowSubjectName);
    }

    private record DailySession(String subjectId, String subjectName, Instant start, Instant end) {}

    private int countConflicts(String orgId, String column, String value, Instant start, Instant end,
                               String excludeId) {
        String sql = """
            SELECT COUNT(*) FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
              AND s.status<>'cancelled' AND %s=? AND s.start_time<? AND s.end_time>?
            """.formatted(column) + (excludeId == null ? "" : " AND s.id<>?");
        List<Object> args = new ArrayList<>(List.of(orgId, value,
            Timestamp.from(end), Timestamp.from(start)));
        if (excludeId != null) args.add(excludeId);
        Integer count = jdbc.queryForObject(sql, Integer.class, args.toArray());
        return count == null ? 0 : count;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
    /** Lấy mã phòng từ FacilityClient để lưu vào session (denormalized). */
    private String resolveRoomCode(String orgId, String roomId) {
        if (roomId == null || roomId.isBlank()) return null;
        try {
            RoomInfo room = facility.room(orgId, roomId);
            return room != null ? room.code() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @Transactional(readOnly = true)
    public int countScheduledSessions(String orgId, String classId, String subjectName) {
        if (subjectName == null || subjectName.isBlank()) {
            Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM session s JOIN `class` c ON c.id=s.class_id
                WHERE c.org_id=? AND s.class_id=? AND s.deleted_at IS NULL AND s.status<>'cancelled'
                """, Integer.class, orgId, classId);
            return count != null ? count : 0;
        }
        Integer count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id=? AND s.deleted_at IS NULL AND s.status<>'cancelled'
              AND (s.subject_name=? OR (s.subject_name IS NULL AND c.subject=?))
            """, Integer.class, orgId, classId, subjectName, subjectName);
        return count != null ? count : 0;
    }

    /**
     * Buổi đã xếp (chưa huỷ, chưa xoá) của toàn tổ chức giao với khoảng [from, to].
     * Dùng làm ràng buộc cứng khi dựng lịch nháp; giới hạn null nghĩa là không chặn.
     */
    @Transactional(readOnly = true)
    public List<ExistingSession> listExistingSessions(String orgId, Instant from, Instant to) {
        StringBuilder sql = new StringBuilder("""
            SELECT s.teacher_id, s.room_id, s.class_id, s.start_time, s.end_time
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
              AND s.status<>'cancelled'
            """);
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (from != null) {
            sql.append(" AND s.end_time>?");
            args.add(Timestamp.from(from));
        }
        if (to != null) {
            sql.append(" AND s.start_time<?");
            args.add(Timestamp.from(to));
        }
        sql.append(" ORDER BY s.start_time");
        return jdbc.query(sql.toString(), (rs, row) -> new ExistingSession(
            rs.getString("teacher_id"), rs.getString("room_id"), rs.getString("class_id"),
            rs.getTimestamp("start_time").toInstant(), rs.getTimestamp("end_time").toInstant()),
            args.toArray());
    }

    /**
     * Đếm buổi đã xếp của một môn: ưu tiên subject_id, buổi cũ chỉ có subject_name
     * (subject_id NULL) vẫn được tính theo tên như trước.
     */
    @Transactional(readOnly = true)
    public int countScheduledSessions(String orgId, String classId, String subjectId,
                                      String subjectName) {
        if (subjectId == null || subjectId.isBlank()) {
            return countScheduledSessions(orgId, classId, subjectName);
        }
        boolean byName = subjectName != null && !subjectName.isBlank();
        String sql = """
            SELECT COUNT(*) FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id=? AND s.deleted_at IS NULL AND s.status<>'cancelled'
              AND (s.subject_id=?
            """;
        List<Object> args = new ArrayList<>(List.of(orgId, classId, subjectId));
        if (byName) {
            sql += """
                   OR (s.subject_id IS NULL
                       AND (s.subject_name=? OR (s.subject_name IS NULL AND c.subject=?)))
                """;
            args.add(subjectName);
            args.add(subjectName);
        }
        sql += ")";
        Integer count = jdbc.queryForObject(sql, Integer.class, args.toArray());
        return count != null ? count : 0;
    }

    /** Giáo viên đang có buổi dạy chưa huỷ tại thời điểm `at` (`start_time <= at < end_time`). */
    @Transactional(readOnly = true)
    public List<String> busyTeacherIds(String orgId, Instant at, List<String> teacherIds) {
        if (orgId == null || orgId.isBlank() || at == null || teacherIds == null || teacherIds.isEmpty()) {
            return List.of();
        }
        List<String> cleanIds = teacherIds.stream()
            .filter(id -> id != null && !id.isBlank())
            .distinct()
            .toList();
        if (cleanIds.isEmpty()) return List.of();
        String placeholders = String.join(",", java.util.Collections.nCopies(cleanIds.size(), "?"));
        Timestamp ts = Timestamp.from(at);
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.add(ts);
        args.add(ts);
        args.addAll(cleanIds);
        return jdbc.queryForList("""
            SELECT DISTINCT s.teacher_id
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
              AND s.status<>'cancelled'
              AND s.start_time<=? AND s.end_time>?
              AND s.teacher_id IN (""" + placeholders + """
            )
            ORDER BY s.teacher_id
            """, String.class, args.toArray());
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, SubjectSessionSummary> classSemesterSummary(String orgId, String classId) {
        java.util.Map<String, SubjectSessionSummary> result = new java.util.LinkedHashMap<>();
        jdbc.query("""
            SELECT s.subject_id,
                   COUNT(*) AS scheduled_cnt,
                   SUM(CASE WHEN s.status='completed' THEN 1 ELSE 0 END) AS executed_cnt,
                   SUM(CASE WHEN s.status='scheduled' THEN 1 ELSE 0 END) AS remaining_cnt
            FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id=? AND s.deleted_at IS NULL
              AND s.status<>'cancelled' AND s.subject_id IS NOT NULL
            GROUP BY s.subject_id
            """, rs -> {
            result.put(rs.getString("subject_id"), new SubjectSessionSummary(
                rs.getInt("scheduled_cnt"),
                rs.getInt("executed_cnt"),
                rs.getInt("remaining_cnt")));
        }, orgId, classId);
        return result;
    }

}
