package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.outbox.OutboxEventRepository;
import com.mems.outbox.OutboxEventTypes;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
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
    private static final Set<String> ISSUE_STATUSES = Set.of("open", "assigned", "in_progress", "resolved", "unresolved");
    private static final Set<String> COMPONENT_TYPES = Set.of(
        "CPU", "RAM", "STORAGE", "GPU", "MAINBOARD", "PSU",
        "MONITOR", "KEYBOARD", "MOUSE", "OTHER");

    private final JdbcTemplate jdbc;
    private final OutboxEventRepository outbox;

    public FacilityService(JdbcTemplate jdbc, OutboxEventRepository outbox) {
        this.jdbc = jdbc;
        this.outbox = outbox;
    }

    // ------------------------------------------------------------------ rooms

    @Transactional(readOnly = true)
    public List<RoomResponse> listRooms(String orgId, String departmentId) {
        return jdbc.query("""
            SELECT c.id, c.code, c.name, c.building, c.floor, c.capacity, c.room_type, c.status,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status<>'retired'
                       AND LOWER(e.equipment_type)='computer') AS computer_count
            FROM classroom c
            WHERE c.org_id=? AND c.department_id=? AND c.deleted_at IS NULL
            ORDER BY c.name
            """, (rs, n) -> new RoomResponse(rs.getString("id"), rs.getString("code"),
            rs.getString("name"), rs.getString("building"), rs.getString("floor"),
            rs.getInt("capacity"), rs.getString("room_type"), rs.getString("status"),
            rs.getLong("computer_count")),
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
        return jdbc.query("""
            SELECT e.id, e.asset_code, e.name, e.equipment_type, e.room_id,
                   c.name AS room_name, e.status, e.purchase_date, e.serial_number
            FROM equipment e
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            WHERE e.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            ORDER BY e.asset_code
            """, (rs, n) -> new EquipmentResponse(rs.getString("id"), rs.getString("asset_code"),
            rs.getString("name"), rs.getString("equipment_type"), rs.getString("room_id"),
            rs.getString("room_name"), rs.getString("status"),
            rs.getDate("purchase_date") == null ? null : rs.getDate("purchase_date").toLocalDate(),
            rs.getString("serial_number")),
            orgId, departmentId);
    }

    @Transactional
    public EquipmentResponse createEquipment(String orgId, String departmentId, EquipmentRequest request) {
        String roomId = requireRoomInDepartment(orgId, departmentId, request.roomId());
        String status = normalize(request.status(), EQUIPMENT_STATUSES, "in_use", ErrorCode.VALIDATION_ERROR);
        String serial = validateSerial(orgId, null, request.equipmentType(), request.serialNumber());
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO equipment(id, org_id, department_id, room_id, asset_code, serial_number, name,
                                  equipment_type, purchase_date, status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """, id, orgId, departmentId, roomId, request.assetCode().trim(), serial, request.name().trim(),
            trim(request.equipmentType()), request.purchaseDate(), status, now, now);
        return requireEquipment(id, orgId, departmentId);
    }

    @Transactional
    public EquipmentResponse updateEquipment(String orgId, String departmentId, String equipmentId,
                                             EquipmentRequest request, String changedBy) {
        EquipmentResponse before = requireEquipment(equipmentId, orgId, departmentId);
        String roomId = requireRoomInDepartment(orgId, departmentId, request.roomId());
        String status = normalize(request.status(), EQUIPMENT_STATUSES, before.status(), ErrorCode.VALIDATION_ERROR);
        // PUT là full-replace nhưng UI có thể bỏ trống type/serial: giữ giá trị đang lưu để không xoá dữ liệu.
        String effectiveType = (request.equipmentType() == null || request.equipmentType().isBlank())
            ? before.equipmentType() : request.equipmentType();
        String requestedSerial = (request.serialNumber() == null || request.serialNumber().isBlank())
            ? before.serialNumber() : request.serialNumber();
        String serial = validateSerial(orgId, equipmentId, effectiveType, requestedSerial);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE equipment SET asset_code=?, serial_number=?, name=?, equipment_type=?, room_id=?, purchase_date=?, status=?, updated_at=?
            WHERE id=? AND org_id=? AND department_id=? AND deleted_at IS NULL
            """, request.assetCode().trim(), serial, request.name().trim(), trim(effectiveType),
            roomId, request.purchaseDate(), status, now, equipmentId, orgId, departmentId);
        if (!status.equals(before.status())) {
            logStatus(equipmentId, orgId, changedBy, before.status(), status, "Updated by facility management");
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

    // --------------------------------------------------------------- computers

    /** Danh sách máy trong phòng: chỉ `equipment_type=computer`, kèm số linh kiện đang dùng. */
    @Transactional(readOnly = true)
    public List<ComputerResponse> listRoomComputers(String orgId, String departmentId, String roomId) {
        requireRoom(roomId, orgId, departmentId);
        return jdbc.query("""
            SELECT e.id, e.asset_code, e.name, e.serial_number, e.room_id, e.status,
                   (SELECT COUNT(*) FROM computer_component cc
                     WHERE cc.equipment_id=e.id AND cc.org_id=e.org_id AND cc.status='IN_USE') AS component_count
            FROM equipment e
            WHERE e.org_id=? AND e.department_id=? AND e.room_id=?
              AND LOWER(e.equipment_type)='computer' AND e.deleted_at IS NULL
            ORDER BY e.asset_code
            """, (rs, n) -> new ComputerResponse(rs.getString("id"), rs.getString("asset_code"),
            rs.getString("name"), rs.getString("serial_number"), rs.getString("room_id"),
            rs.getString("status"), rs.getLong("component_count")),
            orgId, departmentId, roomId);
    }

    @Transactional(readOnly = true)
    public ComputerDetailResponse getComputer(String orgId, String departmentId, String computerId) {
        EquipmentResponse equipment = requireComputer(orgId, departmentId, computerId);
        return new ComputerDetailResponse(
            new ComputerResponse(equipment.id(), equipment.assetCode(), equipment.name(),
                equipment.serialNumber(), equipment.roomId(), equipment.status(),
                componentCount(computerId, orgId)),
            equipment.purchaseDate(), listComponents(orgId, departmentId, computerId),
            computerRepairHistory(orgId, computerId));
    }

    private List<ComputerRepairHistoryResponse> computerRepairHistory(String orgId, String computerId) {
        List<ComputerRepairHistoryResponse> rows = jdbc.query("""
            SELECT rr.id AS repair_id, rr.incident_id, i.status AS incident_status,
                   i.description AS incident_description, rr.repaired_by,
                   rr.started_at, rr.finished_at, rr.result,
                   rr.work_description, rr.unrepairable_reason
            FROM repair_record rr
            JOIN incident_report i ON i.id=rr.incident_id AND i.org_id=rr.org_id
            WHERE rr.org_id=? AND rr.equipment_id=?
            ORDER BY COALESCE(rr.finished_at, rr.started_at, rr.created_at) DESC
            """, (rs, n) -> {
                String repairId = rs.getString("repair_id");
                return new ComputerRepairHistoryResponse(
                    repairId,
                    rs.getString("incident_id"),
                    rs.getString("incident_status"),
                    rs.getString("incident_description"),
                    rs.getString("repaired_by"),
                    rs.getTimestamp("started_at") == null ? null : rs.getTimestamp("started_at").toInstant(),
                    rs.getTimestamp("finished_at") == null ? null : rs.getTimestamp("finished_at").toInstant(),
                    rs.getString("result"),
                    rs.getString("work_description"),
                    rs.getString("unrepairable_reason"),
                    replacementsForRepair(orgId, repairId),
                    stockMovementsForRepair(orgId, repairId));
            }, orgId, computerId);
        return rows;
    }

    private List<RepairReplacementResponse> replacementsForRepair(String orgId, String repairId) {
        return jdbc.query("""
            SELECT r.id, r.old_component_id, oc.serial_number AS old_serial, oc.component_type AS old_type,
                   r.new_component_id, nc.serial_number AS new_serial, nc.component_type AS new_type,
                   r.old_disposition, r.created_at
            FROM repair_replacement r
            JOIN computer_component oc ON oc.id=r.old_component_id AND oc.org_id=r.org_id
            JOIN computer_component nc ON nc.id=r.new_component_id AND nc.org_id=r.org_id
            WHERE r.org_id=? AND r.repair_id=?
            ORDER BY r.created_at
            """, (rs, n) -> new RepairReplacementResponse(
                rs.getString("id"),
                rs.getString("old_component_id"), rs.getString("old_serial"), rs.getString("old_type"),
                rs.getString("new_component_id"), rs.getString("new_serial"), rs.getString("new_type"),
                rs.getString("old_disposition"), rs.getTimestamp("created_at").toInstant()),
            orgId, repairId);
    }

    private List<RepairStockUsageResponse> stockMovementsForRepair(String orgId, String repairId) {
        return jdbc.query("""
            SELECT m.id, m.stock_item_id, si.item_code, si.name, si.unit,
                   m.movement_type, m.quantity, m.stock_issue_request_id, m.created_at
            FROM stock_movement m
            JOIN stock_item si ON si.id=m.stock_item_id AND si.org_id=m.org_id
            WHERE m.org_id=? AND m.repair_id=? AND m.stock_item_id IS NOT NULL
            ORDER BY m.created_at
            """, (rs, n) -> new RepairStockUsageResponse(
                rs.getString("id"), rs.getString("stock_item_id"), rs.getString("item_code"),
                rs.getString("name"), rs.getString("unit"), rs.getString("movement_type"),
                rs.getInt("quantity"), rs.getString("stock_issue_request_id"),
                rs.getTimestamp("created_at").toInstant()),
            orgId, repairId);
    }

    @Transactional(readOnly = true)
    public List<ComponentResponse> listComponents(String orgId, String departmentId, String computerId) {
        requireComputer(orgId, departmentId, computerId);
        return components(orgId, computerId);
    }

    /**
     * Đăng ký linh kiện cho máy: có `componentId` thì lắp linh kiện đang IN_STOCK
     * (khoá dòng bằng FOR UPDATE để tránh hai máy lắp cùng một linh kiện);
     * không có thì tạo mới linh kiện theo serial.
     */
    @Transactional
    public ComponentResponse registerComponent(String orgId, String departmentId, String computerId,
                                               ComponentRegistrationRequest request, String actorId) {
        EquipmentResponse computer = requireComputer(orgId, departmentId, computerId);
        Timestamp now = Timestamp.from(Instant.now());
        if (request.componentId() != null && !request.componentId().isBlank()) {
            List<String> statuses = jdbc.query("""
                SELECT status FROM computer_component WHERE id=? AND org_id=? FOR UPDATE
                """, (rs, n) -> rs.getString("status"), request.componentId(), orgId);
            if (statuses.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
            if (!"IN_STOCK".equals(statuses.get(0))) {
                throw new AppException(ErrorCode.COMPONENT_NOT_IN_STOCK);
            }
            jdbc.update("""
                UPDATE computer_component SET equipment_id=?, status='IN_USE', installed_at=?, updated_at=?
                WHERE id=? AND org_id=?
                """, computer.id(), now, now, request.componentId(), orgId);
            return requireComponent(orgId, request.componentId());
        }
        String serial = trim(request.serialNumber());
        if (serial == null || serial.isBlank()) throw new AppException(ErrorCode.SERIAL_REQUIRED);
        String type = trim(request.componentType());
        if (type == null || !COMPONENT_TYPES.contains(type)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        Integer duplicates = jdbc.queryForObject(
            "SELECT COUNT(*) FROM computer_component WHERE org_id=? AND serial_number=?",
            Integer.class, orgId, serial);
        if (duplicates != null && duplicates > 0) throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        String id = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO computer_component(id, org_id, equipment_id, component_type, brand, model,
                                           serial_number, installed_at, status, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,'IN_USE',?,?)
            """, id, orgId, computer.id(), type, trim(request.brand()), trim(request.model()),
            serial, now, now, now);
        return requireComponent(orgId, id);
    }

    /** Cập nhật mô tả linh kiện; chỉ áp dụng cho linh kiện IN_USE của đúng máy trong org. */
    @Transactional
    public ComponentResponse updateComponent(String orgId, String departmentId, String computerId,
                                             String componentId, ComponentUpdateRequest request) {
        requireComputer(orgId, departmentId, computerId);
        String type = (request.componentType() == null || request.componentType().isBlank()) ? null
            : normalize(request.componentType(), COMPONENT_TYPES, null, ErrorCode.VALIDATION_ERROR);
        int updated = jdbc.update("""
            UPDATE computer_component SET component_type=COALESCE(?, component_type),
                   brand=COALESCE(?, brand), model=COALESCE(?, model), updated_at=?
            WHERE id=? AND org_id=? AND equipment_id=? AND status='IN_USE'
            """, type, trim(request.brand()), trim(request.model()),
            Timestamp.from(Instant.now()), componentId, orgId, computerId);
        if (updated == 0) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
        return requireComponent(orgId, componentId);
    }

    // ----------------------------------------------------------------- issues

    @Transactional(readOnly = true)
    public List<IssueResponse> listIssues(String orgId, String departmentId, String status) {
        boolean filtered = status != null && !status.isBlank();
        String sql = """
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.reported_by,
                   i.description, i.photo_url, i.status, i.resolved_at, i.created_at,
                   i.assigned_to, i.assigned_at, i.started_at, COALESCE(i.escalation_level, 0) AS escalation_level
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """ + (filtered ? " AND i.status=? " : "") + " ORDER BY i.created_at DESC";
        Object[] args = filtered
            ? new Object[]{orgId, departmentId, status}
            : new Object[]{orgId, departmentId};
        return jdbc.query(sql, (rs, n) -> new IssueResponse(rs.getString("id"),
            rs.getString("equipment_id"), rs.getString("equipment_name"), rs.getString("reported_by"),
            rs.getString("description"), rs.getString("photo_url"), rs.getString("status"),
            rs.getTimestamp("resolved_at") == null ? null : rs.getTimestamp("resolved_at").toInstant(),
            rs.getTimestamp("created_at").toInstant(),
            rs.getString("assigned_to"),
            rs.getTimestamp("assigned_at") == null ? null : rs.getTimestamp("assigned_at").toInstant(),
            rs.getTimestamp("started_at") == null ? null : rs.getTimestamp("started_at").toInstant(),
            rs.getInt("escalation_level")), args);
    }

    @Transactional
    public IssueResponse reportIssue(String orgId, String departmentId, String userId,
                                     IssueReportRequest request) {
        EquipmentResponse equipment = requireEquipment(request.equipmentId(), orgId, departmentId);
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
            logStatus(equipment.id(), orgId, userId, equipment.status(), "broken", "Issue reported");
        }
        publishIncident(orgId, OutboxEventTypes.FACILITY_INCIDENT_OPENED, id, equipment,
            "open", Map.of("occurredAt", now.toInstant().toString()));
        return requireIssue(id, orgId, departmentId);
    }

    @Transactional
    public IssueResponse resolveIssue(String orgId, String departmentId, String userId, String issueId) {
        IssueResponse issue = requireIssue(issueId, orgId, departmentId);
        if ("resolved".equals(issue.status())) throw new AppException(ErrorCode.ISSUE_ALREADY_RESOLVED);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE incident_report SET status='resolved', resolved_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, now, now, issueId, orgId);
        EquipmentResponse equipment = requireEquipment(issue.equipmentId(), orgId, departmentId);
        Integer openIssues = jdbc.queryForObject("""
            SELECT COUNT(*) FROM incident_report
            WHERE org_id=? AND equipment_id=? AND status IN ('open','assigned','in_progress')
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
            logStatus(equipment.id(), orgId, userId, "broken", restore, "Issue resolved");
        }
        publishIncident(orgId, OutboxEventTypes.FACILITY_INCIDENT_RESOLVED, issueId, equipment,
            "resolved", Map.of("resolvedAt", now.toInstant().toString()));
        return requireIssue(issueId, orgId, departmentId);
    }

    // ---------------------------------------------------------------- internal

    @Transactional(readOnly = true)
    public List<InternalRoomResponse> internalRooms(String orgId, String departmentId) {
        boolean byDepartment = departmentId != null && !departmentId.isBlank();
        String sql = """
            SELECT c.id, c.code, c.name, c.capacity, c.room_type, c.building, c.floor, c.status, c.department_id,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status IN ('broken','out_of_service')) AS broken_equipment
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
            rs.getString("room_type"), rs.getString("building"), rs.getString("floor")), args.toArray());
    }

    @Transactional(readOnly = true)
    public InternalRoomResponse internalRoom(String orgId, String roomId) {
        List<InternalRoomResponse> rows = jdbc.query("""
            SELECT c.id, c.code, c.name, c.capacity, c.room_type, c.building, c.floor, c.status, c.department_id,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status IN ('broken','out_of_service')) AS broken_equipment
            FROM classroom c
            WHERE c.id=? AND c.org_id=? AND c.deleted_at IS NULL
            """, (rs, n) -> new InternalRoomResponse(rs.getString("id"), rs.getString("code"),
            rs.getString("name"), rs.getInt("capacity"), rs.getString("status"),
            rs.getString("department_id"), rs.getInt("broken_equipment"),
            rs.getString("room_type"), rs.getString("building"), rs.getString("floor")), roomId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        return rows.get(0);
    }

    // ---------------------------------------------------------------- helpers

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
        List<EquipmentResponse> rows = jdbc.query("""
            SELECT e.id, e.asset_code, e.name, e.equipment_type, e.room_id,
                   c.name AS room_name, e.status, e.purchase_date, e.serial_number
            FROM equipment e
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            WHERE e.id=? AND e.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> new EquipmentResponse(rs.getString("id"), rs.getString("asset_code"),
            rs.getString("name"), rs.getString("equipment_type"), rs.getString("room_id"),
            rs.getString("room_name"), rs.getString("status"),
            rs.getDate("purchase_date") == null ? null : rs.getDate("purchase_date").toLocalDate(),
            rs.getString("serial_number")),
            id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        return rows.get(0);
    }

    private IssueResponse requireIssue(String id, String orgId, String departmentId) {
        List<IssueResponse> rows = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.reported_by,
                   i.description, i.photo_url, i.status, i.resolved_at, i.created_at,
                   i.assigned_to, i.assigned_at, i.started_at, COALESCE(i.escalation_level, 0) AS escalation_level
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.id=? AND i.org_id=? AND e.department_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> new IssueResponse(rs.getString("id"),
            rs.getString("equipment_id"), rs.getString("equipment_name"), rs.getString("reported_by"),
            rs.getString("description"), rs.getString("photo_url"), rs.getString("status"),
            rs.getTimestamp("resolved_at") == null ? null : rs.getTimestamp("resolved_at").toInstant(),
            rs.getTimestamp("created_at").toInstant(),
            rs.getString("assigned_to"),
            rs.getTimestamp("assigned_at") == null ? null : rs.getTimestamp("assigned_at").toInstant(),
            rs.getTimestamp("started_at") == null ? null : rs.getTimestamp("started_at").toInstant(),
            rs.getInt("escalation_level")), id, orgId, departmentId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        return rows.get(0);
    }

    /** `null` → cho phép thiết bị chưa gán phòng; có phòng thì phải cùng org + phòng ban. */
    private String requireRoomInDepartment(String orgId, String departmentId, String roomId) {
        if (roomId == null || roomId.isBlank()) return null;
        return requireRoom(roomId, orgId, departmentId).id();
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

    /** Máy tính là `equipment_type=computer`; sai loại hoặc khác org đều trả COMPUTER_NOT_FOUND. */
    private EquipmentResponse requireComputer(String orgId, String departmentId, String computerId) {
        EquipmentResponse equipment;
        try {
            equipment = requireEquipment(computerId, orgId, departmentId);
        } catch (AppException ex) {
            if (ErrorCode.EQUIPMENT_NOT_FOUND.name().equals(ex.getCode())) {
                throw new AppException(ErrorCode.COMPUTER_NOT_FOUND);
            }
            throw ex;
        }
        if (!"computer".equalsIgnoreCase(trim(equipment.equipmentType()))) {
            throw new AppException(ErrorCode.COMPUTER_NOT_FOUND);
        }
        return equipment;
    }

    private long componentCount(String computerId, String orgId) {
        Long count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM computer_component
            WHERE equipment_id=? AND org_id=? AND status='IN_USE'
            """, Long.class, computerId, orgId);
        return count == null ? 0 : count;
    }

    @Transactional(readOnly = true)
    public List<ComponentResponse> components(String orgId, String computerId) {
        return jdbc.query("""
            SELECT id, equipment_id, component_type, brand, model, serial_number, status, installed_at
            FROM computer_component
            WHERE org_id=? AND equipment_id=? AND status='IN_USE'
            ORDER BY component_type, serial_number
            """, (rs, n) -> new ComponentResponse(rs.getString("id"), rs.getString("equipment_id"),
            rs.getString("component_type"), rs.getString("brand"), rs.getString("model"),
            rs.getString("serial_number"), rs.getString("status"),
            rs.getTimestamp("installed_at") == null ? null : rs.getTimestamp("installed_at").toInstant()),
            orgId, computerId);
    }

    /** Đọc một linh kiện bất kể trạng thái (dùng sau khi ghi) — thiếu thì COMPONENT_NOT_FOUND. */
    private ComponentResponse requireComponent(String orgId, String componentId) {
        List<ComponentResponse> rows = jdbc.query("""
            SELECT id, equipment_id, component_type, brand, model, serial_number, status, installed_at
            FROM computer_component WHERE id=? AND org_id=?
            """, (rs, n) -> new ComponentResponse(rs.getString("id"), rs.getString("equipment_id"),
            rs.getString("component_type"), rs.getString("brand"), rs.getString("model"),
            rs.getString("serial_number"), rs.getString("status"),
            rs.getTimestamp("installed_at") == null ? null : rs.getTimestamp("installed_at").toInstant()),
            componentId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
        return rows.get(0);
    }

    /**
     * Máy tính bắt buộc serial; serial không được trùng trong cùng tổ chức
     * (khi cập nhật thì bỏ qua chính thiết bị đang sửa).
     * Serial rỗng được chuẩn hoá về NULL vì unique index của MySQL chỉ bỏ qua NULL,
     * chuỗi '' sẽ đụng nhau giữa các thiết bị không có serial.
     */
    private String validateSerial(String orgId, String excludeId, String equipmentType, String serialNumber) {
        boolean computer = "computer".equalsIgnoreCase(trim(equipmentType));
        String serial = trim(serialNumber);
        if (serial != null && serial.isBlank()) serial = null;
        if (computer && serial == null) {
            throw new AppException(ErrorCode.SERIAL_REQUIRED);
        }
        if (serial != null) {
            Integer duplicates = excludeId == null
                ? jdbc.queryForObject("SELECT COUNT(*) FROM equipment WHERE org_id=? AND serial_number=?",
                    Integer.class, orgId, serial)
                : jdbc.queryForObject(
                    "SELECT COUNT(*) FROM equipment WHERE org_id=? AND serial_number=? AND id<>?",
                    Integer.class, orgId, serial, excludeId);
            if (duplicates != null && duplicates > 0) throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        }
        return serial;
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
