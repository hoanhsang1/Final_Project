package com.mems.service;

import com.mems.client.PeopleDirectoryClient;
import com.mems.client.ScheduleLookupClient;
import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.outbox.OutboxEventRepository;
import com.mems.outbox.OutboxEventTypes;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Phòng học, thiết bị và sự cố. Mọi truy vấn đều lọc `org_id` + `department_id`;
 * quyền được kiểm ở controller theo mã quyền và phạm vi.
 */
@Service
public class FacilityService {
    private static final Set<String> ROOM_TYPES = Set.of("classroom", "computer_room");
    private static final Set<String> ROOM_STATUSES = Set.of("active", "maintenance", "closed");
    private static final Set<String> EQUIPMENT_STATUSES =
        Set.of("in_use", "broken", "maintenance", "in_storage", "retired");
    private static final Set<String> ISSUE_STATUSES = Set.of("open", "in_progress", "resolved", "unresolved");

    private static final String EQUIPMENT_SELECT = """
        SELECT e.id, e.asset_code, e.name, e.equipment_type, e.room_id,
               c.name AS room_name, e.status, e.purchase_date, e.deleted_at
        FROM equipment e
        LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
        """;

    private final JdbcTemplate jdbc;
    private final OutboxEventRepository outbox;
    private final PeopleDirectoryClient people;
    private final ScheduleLookupClient schedules;

    public FacilityService(JdbcTemplate jdbc, OutboxEventRepository outbox,
                           PeopleDirectoryClient people, ScheduleLookupClient schedules) {
        this.jdbc = jdbc;
        this.outbox = outbox;
        this.people = people;
        this.schedules = schedules;
    }

    // ------------------------------------------------------------------ rooms

    @Transactional(readOnly = true)
    public List<RoomResponse> listRooms(String orgId, String departmentId) {
        return jdbc.query("""
            SELECT id, code, name, building, floor, capacity, room_type, status
            FROM classroom
            WHERE org_id=? AND department_id=? AND deleted_at IS NULL
            ORDER BY name
            """, (rs, n) -> new RoomResponse(rs.getString("id"), rs.getString("code"),
            rs.getString("name"), rs.getString("building"), rs.getString("floor"),
            rs.getInt("capacity"), rs.getString("room_type"), rs.getString("status")),
            orgId, departmentId);
    }

    @Transactional
    public RoomResponse createRoom(String orgId, String departmentId, RoomRequest request) {
        String type = normalize(request.roomType(), ROOM_TYPES, "classroom", ErrorCode.INVALID_ROOM_TYPE);
        String status = normalize(request.status(), ROOM_STATUSES, "active", ErrorCode.VALIDATION_ERROR);
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO classroom(id, org_id, department_id, code, name, building, floor, capacity,
                                  room_type, status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """, id, orgId, departmentId, request.code().trim(), request.name().trim(),
            trim(request.building()), trim(request.floor()), request.capacity(), type, status, now, now);
        return requireRoom(id, orgId, departmentId);
    }

    @Transactional
    public RoomResponse updateRoom(String orgId, String departmentId, String roomId, RoomRequest request) {
        String type = normalize(request.roomType(), ROOM_TYPES, "classroom", ErrorCode.INVALID_ROOM_TYPE);
        String status = normalize(request.status(), ROOM_STATUSES, "active", ErrorCode.VALIDATION_ERROR);
        int updated = jdbc.update("""
            UPDATE classroom SET code=?, name=?, building=?, floor=?, capacity=?, room_type=?, status=?, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, request.code().trim(), request.name().trim(), trim(request.building()),
            trim(request.floor()), request.capacity(), type, status,
            Timestamp.from(Instant.now()), roomId, orgId, departmentId);
        if (updated == 0) throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        return requireRoom(roomId, orgId, departmentId);
    }

    @Transactional
    public void deleteRoom(String orgId, String departmentId, String roomId) {
        RoomResponse room = requireRoom(roomId, orgId, departmentId);
        Integer activeEquipment = jdbc.queryForObject("""
            SELECT COUNT(*) FROM equipment
            WHERE room_id=? AND org_id=? AND deleted_at IS NULL AND status <> 'retired'
            """, Integer.class, room.id(), orgId);
        if (activeEquipment != null && activeEquipment > 0) throw new AppException(ErrorCode.ROOM_IN_USE);
        jdbc.update("""
            UPDATE classroom SET deleted_at=?, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, Timestamp.from(Instant.now()), Timestamp.from(Instant.now()),
            roomId, orgId, departmentId);
    }

    // -------------------------------------------------------------- equipment

    @Transactional(readOnly = true)
    public List<EquipmentResponse> listEquipment(String orgId, String departmentId) {
        return listEquipment(orgId, departmentId, null, null, null, false);
    }

    /**
     * Tìm/lọc thiết bị. `includeDeleted=true` để xem lại thiết bị đã vô hiệu hoá;
     * `q` tìm không phân biệt hoa thường trên tên hoặc mã tài sản.
     */
    @Transactional(readOnly = true)
    public List<EquipmentResponse> listEquipment(String orgId, String departmentId, String q,
                                                 String status, String roomId, boolean includeDeleted) {
        StringBuilder sql = new StringBuilder(EQUIPMENT_SELECT)
            .append(" WHERE e.org_id=? AND e.department_id=?");
        List<Object> args = new ArrayList<>(List.of(orgId, departmentId));
        if (!includeDeleted) sql.append(" AND e.deleted_at IS NULL");
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim() + "%";
            sql.append(" AND (LOWER(e.name) LIKE LOWER(?) OR LOWER(e.asset_code) LIKE LOWER(?))");
            args.add(like);
            args.add(like);
        }
        if (status != null && !status.isBlank()) {
            if (!EQUIPMENT_STATUSES.contains(status)) throw new AppException(ErrorCode.VALIDATION_ERROR);
            sql.append(" AND e.status=?");
            args.add(status);
        }
        if (roomId != null && !roomId.isBlank()) {
            sql.append(" AND e.room_id=?");
            args.add(roomId);
        }
        sql.append(" ORDER BY e.asset_code");
        return jdbc.query(sql.toString(), (rs, n) -> mapEquipment(rs), args.toArray());
    }

    @Transactional
    public EquipmentResponse createEquipment(String orgId, String departmentId, EquipmentRequest request) {
        String roomId = requireRoomInDepartment(orgId, departmentId, request.roomId());
        String status = normalize(request.status(), EQUIPMENT_STATUSES, "in_use", ErrorCode.VALIDATION_ERROR);
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO equipment(id, org_id, department_id, room_id, asset_code, name,
                                  equipment_type, purchase_date, status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
            """, id, orgId, departmentId, roomId, request.assetCode().trim(), request.name().trim(),
            trim(request.equipmentType()), request.purchaseDate(), status, now, now);
        return requireEquipment(id, orgId, departmentId);
    }

    @Transactional
    public EquipmentResponse updateEquipment(String orgId, String departmentId, String equipmentId,
                                             EquipmentRequest request, String changedBy) {
        EquipmentResponse before = requireEquipment(equipmentId, orgId, departmentId);
        String roomId = requireRoomInDepartment(orgId, departmentId, request.roomId());
        String status = normalize(request.status(), EQUIPMENT_STATUSES, before.status(), ErrorCode.VALIDATION_ERROR);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE equipment SET asset_code=?, name=?, equipment_type=?, room_id=?, purchase_date=?, status=?, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, request.assetCode().trim(), request.name().trim(), trim(request.equipmentType()),
            roomId, request.purchaseDate(), status, now, equipmentId, orgId, departmentId);
        if (!status.equals(before.status())) {
            logStatus(equipmentId, orgId, changedBy, before.status(), status,
                "Cập nhật bởi quản lý cơ sở vật chất");
        }
        return requireEquipment(equipmentId, orgId, departmentId);
    }

    @Transactional
    public void deleteEquipment(String orgId, String departmentId, String equipmentId) {
        EquipmentResponse equipment = requireEquipment(equipmentId, orgId, departmentId);
        jdbc.update("""
            UPDATE equipment SET deleted_at=?, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, Timestamp.from(Instant.now()), Timestamp.from(Instant.now()),
            equipment.id(), orgId, departmentId);
    }

    /** Khôi phục thiết bị đã vô hiệu hoá. Thiết bị đang hoạt động thì trả nguyên trạng. */
    @Transactional
    public EquipmentResponse restoreEquipment(String orgId, String departmentId, String equipmentId,
                                              String changedBy) {
        EquipmentResponse equipment = requireEquipmentIncludingDeleted(orgId, departmentId, equipmentId);
        if (equipment.deletedAt() == null) return equipment;
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE equipment SET deleted_at=NULL, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NOT NULL
            """, now, equipmentId, orgId, departmentId);
        // Thiết bị đã vô hiệu hoá có thể đang ở trạng thái khác `in_use`; ghi log để
        // người dùng thấy đây là lần khôi phục chứ không phải đổi trạng thái ngầm.
        logStatus(equipmentId, orgId, changedBy, equipment.status(), equipment.status(),
            "Khôi phục thiết bị đã vô hiệu hoá");
        return requireEquipmentIncludingDeleted(orgId, departmentId, equipmentId);
    }

    @Transactional(readOnly = true)
    public List<EquipmentHistoryResponse> equipmentHistory(String orgId, String departmentId,
                                                           String equipmentId) {
        requireEquipmentIncludingDeleted(orgId, departmentId, equipmentId);
        record LogRow(String id, String changedBy, String oldStatus, String newStatus,
                      String reason, Instant changedAt) {}
        List<LogRow> rows = jdbc.query("""
            SELECT id, changed_by, old_status, new_status, reason, changed_at
            FROM equipment_status_log
            WHERE equipment_id=? AND equipment_id IN (
                SELECT id FROM equipment WHERE id=? AND org_id=? AND department_id=?
            )
            ORDER BY changed_at DESC, id DESC
            """, (rs, n) -> new LogRow(rs.getString("id"), rs.getString("changed_by"),
            rs.getString("old_status"), rs.getString("new_status"), rs.getString("reason"),
            rs.getTimestamp("changed_at") == null ? null : rs.getTimestamp("changed_at").toInstant()),
            equipmentId, equipmentId, orgId, departmentId);
        Set<String> ids = new LinkedHashSet<>();
        for (LogRow row : rows) if (row.changedBy() != null) ids.add(row.changedBy());
        Map<String, String> names = safeNames(orgId, ids);
        return rows.stream().map(row -> new EquipmentHistoryResponse(row.id(), row.changedBy(),
            nameOf(names, row.changedBy()), row.oldStatus(), row.newStatus(),
            translateReason(row.reason()), row.changedAt())).toList();
    }

    // ----------------------------------------------------------------- issues

    @Transactional(readOnly = true)
    public List<IssueResponse> listIssues(String orgId, String departmentId, String status) {
        return listIssues(orgId, departmentId, status, null);
    }

    /**
     * @param assignedTo lọc theo người được phân công; null = mọi người.
     *                   Truyền chính userId để lấy "Việc của tôi".
     */
    @Transactional(readOnly = true)
    public List<IssueResponse> listIssues(String orgId, String departmentId, String status,
                                          String assignedTo) {
        boolean filtered = status != null && !status.isBlank();
        boolean byAssignee = assignedTo != null && !assignedTo.isBlank();
        StringBuilder sql = new StringBuilder("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.reported_by, i.assigned_to,
                   i.assigned_at, i.description, i.photo_url, i.status, i.resolved_at,
                   i.resolved_by, i.created_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """);
        List<Object> args = new ArrayList<>(List.of(orgId, departmentId));
        if (filtered) { sql.append(" AND i.status=?"); args.add(status); }
        if (byAssignee) { sql.append(" AND i.assigned_to=?"); args.add(assignedTo); }
        sql.append(" ORDER BY i.created_at DESC");
        return mapIssues(orgId, jdbc.query(sql.toString(), (rs, n) -> mapIssueRow(rs), args.toArray()));
    }

    @Transactional
    public IssueResponse reportIssue(String orgId, String departmentId, String userId,
                                     IssueReportRequest request) {
        EquipmentResponse equipment = requireEquipment(request.equipmentId(), orgId, departmentId);
        String id = insertIssue(orgId, equipment, userId, request);
        return requireIssue(id, orgId, departmentId);
    }

    @Transactional
    public IssueResponse resolveIssue(String orgId, String departmentId, String userId, String issueId) {
        return resolveIssue(orgId, departmentId, userId, issueId, false);
    }

    /**
     * @param canManage người có quyền quản lý CSVC luôn xử lý được, kể cả khi sự cố
     *                  đã được phân công cho người khác (tránh tắc khi người đó vắng).
     */
    @Transactional
    public IssueResponse resolveIssue(String orgId, String departmentId, String userId, String issueId,
                                      boolean canManage) {
        IssueResponse issue = requireIssue(issueId, orgId, departmentId);
        if ("resolved".equals(issue.status())) throw new AppException(ErrorCode.ISSUE_ALREADY_RESOLVED);
        if (issue.assignedTo() != null && !issue.assignedTo().equals(userId) && !canManage) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_TO_ISSUE);
        }
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE incident_report SET status='resolved', resolved_at=?, resolved_by=?, updated_at=?
            WHERE id=? AND org_id=?
            """, now, userId, now, issueId, orgId);
        EquipmentResponse equipment = requireEquipment(issue.equipmentId(), orgId, departmentId);
        Integer openIssues = jdbc.queryForObject("""
            SELECT COUNT(*) FROM incident_report
            WHERE org_id=? AND equipment_id=? AND status IN ('open','in_progress')
            """, Integer.class, orgId, equipment.id());
        // FAC-01: chỉ khôi phục khi không còn sự cố mở, và về đúng trạng thái trước khi báo hỏng.
        if (openIssues != null && openIssues == 0 && "broken".equals(equipment.status())) {
            String restore = jdbc.query("""
                SELECT old_status FROM equipment_status_log
                WHERE equipment_id=? AND new_status='broken'
                ORDER BY changed_at DESC, id DESC LIMIT 1
                """, rs -> rs.next() ? rs.getString(1) : null, equipment.id());
            if (restore == null || restore.isBlank()) restore = "in_use";
            jdbc.update("UPDATE equipment SET status=?, updated_at=? WHERE id=? AND org_id=?",
                restore, now, equipment.id(), orgId);
            logStatus(equipment.id(), orgId, userId, "broken", restore, "Đã xử lý sự cố");
        }
        publishIncident(orgId, OutboxEventTypes.FACILITY_INCIDENT_RESOLVED, issueId, equipment,
            "resolved", Map.of("resolvedAt", now.toInstant().toString()));
        return requireIssue(issueId, orgId, departmentId);
    }

    @Transactional(readOnly = true)
    public List<FacilityAssigneeResponse> issueAssignees(String orgId, String departmentId) {
        return people.facilityResolvers(orgId, departmentId);
    }

    @Transactional
    public IssueResponse assignIssue(String orgId, String departmentId, String issueId, String assigneeId) {
        IssueResponse issue = requireIssue(issueId, orgId, departmentId);
        if ("resolved".equals(issue.status())) throw new AppException(ErrorCode.ISSUE_ALREADY_RESOLVED);
        boolean allowed = people.facilityResolvers(orgId, departmentId).stream()
            .anyMatch(user -> user.userId().equals(assigneeId));
        if (!allowed) throw new AppException(ErrorCode.ASSIGNEE_NOT_FOUND);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE incident_report SET assigned_to=?, assigned_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, assigneeId, now, now, issueId, orgId);
        return requireIssue(issueId, orgId, departmentId);
    }

    @Transactional
    public IssueResponse attachPhoto(String orgId, String departmentId, String issueId, String photoUrl) {
        requireIssue(issueId, orgId, departmentId);
        jdbc.update("UPDATE incident_report SET photo_url=?, updated_at=? WHERE id=? AND org_id=?",
            photoUrl, Timestamp.from(Instant.now()), issueId, orgId);
        return requireIssue(issueId, orgId, departmentId);
    }

    // --------------------------------------------------------- self-service

    /** Phòng học (theo buổi đã xếp) của lớp mà học sinh đang thuộc. */
    @Transactional(readOnly = true)
    public List<RoomResponse> myRooms(String orgId, String studentId) {
        List<String> roomIds = myRoomIds(orgId, studentId);
        if (roomIds.isEmpty()) return List.of();
        String placeholders = String.join(",", java.util.Collections.nCopies(roomIds.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(roomIds);
        return jdbc.query("""
            SELECT id, code, name, building, floor, capacity, room_type, status
            FROM classroom
            WHERE org_id=? AND deleted_at IS NULL AND id IN (%s)
            ORDER BY name
            """.formatted(placeholders), (rs, n) -> new RoomResponse(rs.getString("id"),
            rs.getString("code"), rs.getString("name"), rs.getString("building"),
            rs.getString("floor"), rs.getInt("capacity"), rs.getString("room_type"),
            rs.getString("status")), args.toArray());
    }

    /** Thiết bị trong phòng học của lớp; `roomId` phải thuộc phòng của lớp. */
    @Transactional(readOnly = true)
    public List<EquipmentResponse> myEquipment(String orgId, String studentId, String roomId) {
        List<String> roomIds = myRoomIds(orgId, studentId);
        if (roomId != null && !roomId.isBlank() && !roomIds.contains(roomId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Thiết bị không thuộc phòng học của lớp bạn");
        }
        List<String> allowed = roomId != null && !roomId.isBlank() ? List.of(roomId) : roomIds;
        if (allowed.isEmpty()) return List.of();
        String placeholders = String.join(",", java.util.Collections.nCopies(allowed.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(allowed);
        return jdbc.query(EQUIPMENT_SELECT + """
             WHERE e.org_id=? AND e.deleted_at IS NULL AND e.room_id IN (%s)
             ORDER BY e.asset_code
            """.formatted(placeholders), (rs, n) -> mapEquipment(rs), args.toArray());
    }

    @Transactional(readOnly = true)
    public List<IssueResponse> myIssues(String orgId, String studentId) {
        List<IssueRow> rows = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.reported_by, i.assigned_to,
                   i.assigned_at, i.description, i.photo_url, i.status, i.resolved_at,
                   i.resolved_by, i.created_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.org_id=? AND i.reported_by=?
            ORDER BY i.created_at DESC
            """, (rs, n) -> mapIssueRow(rs), orgId, studentId);
        return mapIssues(orgId, rows);
    }

    @Transactional
    public IssueResponse reportMyIssue(String orgId, String studentId, IssueReportRequest request) {
        List<String> roomIds = myRoomIds(orgId, studentId);
        if (roomIds.isEmpty()) {
            throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND,
                "Lớp của bạn chưa có lịch học nên chưa báo sự cố được");
        }
        String placeholders = String.join(",", java.util.Collections.nCopies(roomIds.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(request.equipmentId());
        args.add(orgId);
        args.addAll(roomIds);
        List<String> departments = jdbc.queryForList("""
            SELECT department_id FROM equipment
            WHERE id=? AND org_id=? AND deleted_at IS NULL AND room_id IN (%s)
            """.formatted(placeholders), String.class, args.toArray());
        if (departments.isEmpty() || departments.get(0) == null) {
            throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        }
        return reportIssue(orgId, departments.get(0), studentId, request);
    }

    @Transactional
    public IssueResponse attachMyPhoto(String orgId, String studentId, String issueId, String photoUrl) {
        List<String> departments = jdbc.queryForList("""
            SELECT e.department_id
            FROM incident_report i JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.id=? AND i.org_id=? AND i.reported_by=?
            """, String.class, issueId, orgId, studentId);
        if (departments.isEmpty() || departments.get(0) == null) {
            throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        }
        jdbc.update("""
            UPDATE incident_report SET photo_url=?, updated_at=?
            WHERE id=? AND org_id=? AND reported_by=?
            """, photoUrl, Timestamp.from(Instant.now()), issueId, orgId, studentId);
        return requireIssue(issueId, orgId, departments.get(0));
    }

    // ---------------------------------------------------------------- internal

    @Transactional(readOnly = true)
    public List<InternalRoomResponse> internalRooms(String orgId, String departmentId) {
        boolean byDepartment = departmentId != null && !departmentId.isBlank();
        String sql = """
            SELECT c.id, c.code, c.name, c.capacity, c.room_type, c.status, c.department_id,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status='broken') AS broken_equipment
            FROM classroom c
            WHERE c.org_id=? AND c.deleted_at IS NULL
            """;
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (byDepartment) {
            sql += " AND c.department_id=?";
            args.add(departmentId);
        }
        sql += " ORDER BY c.name";
        return jdbc.query(sql, (rs, n) -> new InternalRoomResponse(rs.getString("id"),
            rs.getString("code"), rs.getString("name"), rs.getInt("capacity"),
            rs.getString("status"), rs.getString("department_id"), rs.getInt("broken_equipment"),
            rs.getString("room_type")), args.toArray());
    }

    @Transactional(readOnly = true)
    public InternalRoomResponse internalRoom(String orgId, String roomId) {
        List<InternalRoomResponse> rows = jdbc.query("""
            SELECT c.id, c.code, c.name, c.capacity, c.room_type, c.status, c.department_id,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status='broken') AS broken_equipment
            FROM classroom c
            WHERE c.id=? AND c.org_id=? AND c.deleted_at IS NULL
            """, (rs, n) -> new InternalRoomResponse(rs.getString("id"), rs.getString("code"),
            rs.getString("name"), rs.getInt("capacity"), rs.getString("status"),
            rs.getString("department_id"), rs.getInt("broken_equipment"),
            rs.getString("room_type")), roomId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        return rows.get(0);
    }

    // ---------------------------------------------------------------- helpers

    private String insertIssue(String orgId, EquipmentResponse equipment, String userId,
                               IssueReportRequest request) {
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO incident_report(id, org_id, equipment_id, reported_by, description, photo_url,
                                        status, created_at, updated_at)
            VALUES (?,?,?,?,?,?, 'open', ?, ?)
            """, id, orgId, equipment.id(), userId, request.description().trim(),
            trim(request.photoUrl()), now, now);
        if (!"broken".equals(equipment.status())) {
            jdbc.update("UPDATE equipment SET status='broken', updated_at=? WHERE id=? AND org_id=?",
                now, equipment.id(), orgId);
            logStatus(equipment.id(), orgId, userId, equipment.status(), "broken", "Báo sự cố");
        }
        publishIncident(orgId, OutboxEventTypes.FACILITY_INCIDENT_OPENED, id, equipment,
            "open", Map.of("occurredAt", now.toInstant().toString()));
        return id;
    }

    private List<String> myRoomIds(String orgId, String studentId) {
        List<String> classIds = people.studentClasses(orgId, studentId);
        if (classIds.isEmpty()) return List.of();
        return schedules.classRooms(orgId, classIds);
    }

    /** SCH-04: chỉ phát event; Schedule đánh dấu buổi bị ảnh hưởng, không tự đổi phòng. */
    private void publishIncident(String orgId, String eventType, String incidentId,
                                 EquipmentResponse equipment, String status,
                                 Map<String, Object> extra) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidentId", incidentId);
        payload.put("equipmentId", equipment.id());
        payload.put("equipmentName", equipment.name());
        payload.put("roomId", equipment.roomId());
        payload.put("status", status);
        payload.putAll(extra);
        outbox.append(orgId, "FACILITY_INCIDENT", incidentId, null, eventType, 1,
            UUID.randomUUID().toString(), payload);
    }

    private RoomResponse requireRoom(String id, String orgId, String departmentId) {
        List<RoomResponse> rows = jdbc.query("""
            SELECT id, code, name, building, floor, capacity, room_type, status
            FROM classroom WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, (rs, n) -> new RoomResponse(rs.getString("id"), rs.getString("code"),
            rs.getString("name"), rs.getString("building"), rs.getString("floor"),
            rs.getInt("capacity"), rs.getString("room_type"), rs.getString("status")),
            id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        return rows.get(0);
    }

    private EquipmentResponse requireEquipment(String id, String orgId, String departmentId) {
        List<EquipmentResponse> rows = jdbc.query(EQUIPMENT_SELECT + """
             WHERE e.id=? AND e.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> mapEquipment(rs), id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        return rows.get(0);
    }

    /** Như `requireEquipment` nhưng lấy cả thiết bị đã vô hiệu hoá (để khôi phục/xem lịch sử). */
    private EquipmentResponse requireEquipmentIncludingDeleted(String orgId, String departmentId,
                                                                String id) {
        List<EquipmentResponse> rows = jdbc.query(EQUIPMENT_SELECT + """
             WHERE e.id=? AND e.org_id=? AND e.department_id=?
            """, (rs, n) -> mapEquipment(rs), id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        return rows.get(0);
    }

    private IssueResponse requireIssue(String id, String orgId, String departmentId) {
        List<IssueRow> rows = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.reported_by, i.assigned_to,
                   i.assigned_at, i.description, i.photo_url, i.status, i.resolved_at,
                   i.resolved_by, i.created_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.id=? AND i.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> mapIssueRow(rs), id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        return mapIssues(orgId, rows).get(0);
    }

    /** `null` → cho phép thiết bị chưa gán phòng; có phòng thì phải cùng org + phòng ban. */
    private String requireRoomInDepartment(String orgId, String departmentId, String roomId) {
        if (roomId == null || roomId.isBlank()) return null;
        return requireRoom(roomId, orgId, departmentId).id();
    }

    private EquipmentResponse mapEquipment(ResultSet rs) throws SQLException {
        return new EquipmentResponse(rs.getString("id"), rs.getString("asset_code"),
            rs.getString("name"), rs.getString("equipment_type"), rs.getString("room_id"),
            rs.getString("room_name"), rs.getString("status"),
            rs.getDate("purchase_date") == null ? null : rs.getDate("purchase_date").toLocalDate(),
            rs.getTimestamp("deleted_at") == null ? null : rs.getTimestamp("deleted_at").toInstant());
    }

    private record IssueRow(String id, String equipmentId, String equipmentName,
                            String reportedBy, String assignedTo, Instant assignedAt,
                            String description, String photoUrl, String status,
                            Instant resolvedAt, String resolvedBy, Instant createdAt) {}

    private IssueRow mapIssueRow(ResultSet rs) throws SQLException {
        return new IssueRow(rs.getString("id"), rs.getString("equipment_id"),
            rs.getString("equipment_name"), rs.getString("reported_by"),
            rs.getString("assigned_to"),
            rs.getTimestamp("assigned_at") == null ? null : rs.getTimestamp("assigned_at").toInstant(),
            rs.getString("description"), rs.getString("photo_url"), rs.getString("status"),
            rs.getTimestamp("resolved_at") == null ? null : rs.getTimestamp("resolved_at").toInstant(),
            rs.getString("resolved_by"),
            rs.getTimestamp("created_at").toInstant());
    }

    /** Một lần gọi People cho cả trang, thay vì mỗi dòng một lần. */
    private List<IssueResponse> mapIssues(String orgId, List<IssueRow> rows) {
        Set<String> ids = new LinkedHashSet<>();
        for (IssueRow row : rows) {
            if (row.reportedBy() != null) ids.add(row.reportedBy());
            if (row.assignedTo() != null) ids.add(row.assignedTo());
            if (row.resolvedBy() != null) ids.add(row.resolvedBy());
        }
        Map<String, String> names = safeNames(orgId, ids);
        return rows.stream().map(row -> new IssueResponse(row.id(), row.equipmentId(),
            row.equipmentName(), row.reportedBy(), nameOf(names, row.reportedBy()),
            row.assignedTo(), nameOf(names, row.assignedTo()), row.assignedAt(),
            row.description(), row.photoUrl(), row.status(), row.resolvedAt(),
            row.resolvedBy(), nameOf(names, row.resolvedBy()), row.createdAt())).toList();
    }

    /** `Map.of()` không nhận khoá null, nên tra tên phải chặn null trước. */
    private String nameOf(Map<String, String> names, String userId) {
        return userId == null ? null : names.get(userId);
    }

    private Map<String, String> safeNames(String orgId, Collection<String> ids) {
        if (ids == null || ids.isEmpty()) return Map.of();
        Map<String, String> names = people.names(orgId, ids);
        return names == null ? Map.of() : names;
    }

    /** Dữ liệu cũ ghi lý do bằng tiếng Anh; đổi sang câu tiếng Việt khi hiển thị. */
    private String translateReason(String reason) {
        if (reason == null) return null;
        return switch (reason.trim()) {
            case "Updated by facility management" -> "Cập nhật bởi quản lý cơ sở vật chất";
            case "Issue reported" -> "Báo sự cố";
            case "Issue resolved" -> "Đã xử lý sự cố";
            default -> reason;
        };
    }

    private void logStatus(String equipmentId, String orgId, String changedBy,
                           String oldStatus, String newStatus, String reason) {
        if (changedBy == null || changedBy.isBlank()) return;
        jdbc.update("""
            INSERT INTO equipment_status_log(id, equipment_id, changed_by, old_status, new_status, reason, changed_at)
            VALUES (?,?,?,?,?,?,?)
            """, UUID.randomUUID().toString(), equipmentId, changedBy, oldStatus, newStatus, reason,
            Timestamp.from(Instant.now()));
    }

    private String normalize(String value, Set<String> allowed, String fallback, ErrorCode errorCode) {
        if (value == null || value.isBlank()) return fallback;
        if (!allowed.contains(value)) throw new AppException(errorCode);
        return value;
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }
}
