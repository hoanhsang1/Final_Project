package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.outbox.OutboxEventRepository;
import com.mems.outbox.OutboxEventTypes;
import com.mems.security.PeopleFacilityClient;
import com.mems.security.PeopleFacilityClient.RepairerCandidate;
import com.mems.security.ScheduleFacilityClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

/**
 * Luồng sự cố cấp tổ chức:
 * 1. Mọi tài khoản trong tổ chức báo sự cố -> đặt máy broken (nếu chưa) + outbox.
 * 2. Sau commit -> tự giao người sửa (loại GV đang dạy, chọn ít việc nhất, hoà chọn userId tăng dần).
 * 3. Không có người phù hợp / service phụ trợ lỗi -> giữ open, thông báo Trưởng phòng CSVC.
 * 4. Trưởng phòng CSVC giao việc thủ công cho sự cố open.
 */
@Service
public class IncidentWorkflowService {
    private final JdbcTemplate jdbc;
    private final OutboxEventRepository outbox;
    private final PeopleFacilityClient people;
    private final ScheduleFacilityClient schedules;
    private final IncidentEventLogger eventLog;
    @Nullable
    private final TransactionTemplate tx;

    @Autowired
    public IncidentWorkflowService(JdbcTemplate jdbc, OutboxEventRepository outbox,
                                   PeopleFacilityClient people, ScheduleFacilityClient schedules,
                                   IncidentEventLogger eventLog, @Nullable TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.outbox = outbox;
        this.people = people;
        this.schedules = schedules;
        this.eventLog = eventLog;
        this.tx = tx;
    }

    @Transactional(readOnly = true)
    public List<ReportableRoomResponse> listReportableRooms(String orgId) {
        return jdbc.query("""
            SELECT c.id, c.code, c.name, c.building, c.floor, c.room_type, c.department_id,
                   (SELECT COUNT(*) FROM equipment e
                     WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
                       AND e.status<>'retired' AND LOWER(e.equipment_type)='computer') AS computer_count
            FROM classroom c
            WHERE c.org_id=? AND c.deleted_at IS NULL AND c.status='active'
            ORDER BY c.name
            """, (rs, n) -> new ReportableRoomResponse(
                rs.getString("id"), rs.getString("code"), rs.getString("name"),
                rs.getString("building"), rs.getString("floor"), rs.getString("room_type"),
                rs.getString("department_id"), rs.getLong("computer_count")),
            orgId);
    }

    @Transactional(readOnly = true)
    public List<ReportableComputerResponse> listReportableComputers(String orgId, String roomId) {
        Integer roomCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM classroom WHERE id=? AND org_id=? AND deleted_at IS NULL",
            Integer.class, roomId, orgId);
        if (roomCount == null || roomCount == 0) {
            throw new AppException(ErrorCode.ROOM_NOT_FOUND);
        }
        return jdbc.query("""
            SELECT e.id, e.asset_code, e.serial_number, e.name, e.room_id, c.name AS room_name, e.status
            FROM equipment e
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            WHERE e.org_id=? AND e.room_id=? AND e.deleted_at IS NULL
              AND e.status<>'retired' AND LOWER(e.equipment_type)='computer'
            ORDER BY e.asset_code
            """, (rs, n) -> new ReportableComputerResponse(
                rs.getString("id"), rs.getString("asset_code"), rs.getString("serial_number"),
                rs.getString("name"), rs.getString("room_id"), rs.getString("room_name"),
                rs.getString("status")),
            orgId, roomId);
    }

    public IncidentListItemResponse reportIncident(String orgId, String userId, OrgIncidentRequest request) {
        CreatedIncident created = tx != null
            ? tx.execute(status -> createIncidentInTx(orgId, userId, request))
            : createIncidentInTx(orgId, userId, request);
        if (created == null) {
            throw new IllegalStateException("Failed to create incident");
        }
        autoAssignAfterReport(orgId, created);
        return requireIncidentItem(orgId, created.incidentId());
    }

    private CreatedIncident createIncidentInTx(String orgId, String userId, OrgIncidentRequest request) {
        List<EquipmentMeta> rows = jdbc.query("""
            SELECT id, name, room_id, department_id, status
            FROM equipment
            WHERE id=? AND org_id=? AND deleted_at IS NULL
            """, (rs, n) -> new EquipmentMeta(
                rs.getString("id"), rs.getString("name"), rs.getString("room_id"),
                rs.getString("department_id"), rs.getString("status")),
            request.equipmentId(), orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.EQUIPMENT_NOT_FOUND);
        EquipmentMeta equipment = rows.get(0);
        if ("retired".equals(equipment.status())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Cannot report issue for retired equipment");
        }

        String incidentId = UUID.randomUUID().toString();
        Instant nowInstant = Instant.now();
        Timestamp now = Timestamp.from(nowInstant);
        jdbc.update("""
            INSERT INTO incident_report(id, org_id, equipment_id, reported_by, description,
                                        status, escalation_level, created_at, updated_at)
            VALUES (?,?,?,?,?, 'open', 0, ?, ?)
            """, incidentId, orgId, equipment.id(), userId, request.description().trim(), now, now);

        // Không ghi đè nếu máy đã broken hoặc đang out_of_service.
        if (!"broken".equals(equipment.status()) && !"out_of_service".equals(equipment.status())) {
            jdbc.update("UPDATE equipment SET status='broken', updated_at=? WHERE id=? AND org_id=?",
                now, equipment.id(), orgId);
            jdbc.update("""
                INSERT INTO equipment_status_log(id, equipment_id, incident_report_id, changed_by,
                                                 old_status, new_status, reason, changed_at)
                VALUES (?,?,?,?,?,?,?,?)
                """, UUID.randomUUID().toString(), equipment.id(), incidentId, userId,
                equipment.status(), "broken", "Issue reported", now);
        }

        eventLog.log(orgId, incidentId, "REPORTED", userId,
            Map.of("equipmentId", equipment.id(), "description", request.description().trim()));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidentId", incidentId);
        payload.put("equipmentId", equipment.id());
        payload.put("equipmentName", equipment.name());
        if (equipment.roomId() != null) payload.put("roomId", equipment.roomId());
        payload.put("status", "open");
        payload.put("occurredAt", nowInstant.toString());
        outbox.append(orgId, "FACILITY_INCIDENT", incidentId, null,
            OutboxEventTypes.FACILITY_INCIDENT_OPENED, 1, UUID.randomUUID().toString(), payload);

        return new CreatedIncident(incidentId, equipment.id(), equipment.name(),
            equipment.departmentId(), nowInstant);
    }

    private List<RepairerCandidate> resolveRepairerCandidates(String orgId, String equipmentDepartmentId) {
        List<RepairerCandidate> scoped = people.repairers(orgId, equipmentDepartmentId);
        if (scoped != null && !scoped.isEmpty()) {
            return scoped;
        }
        if (equipmentDepartmentId != null && !equipmentDepartmentId.isBlank()) {
            List<RepairerCandidate> orgWide = people.repairers(orgId, null);
            return orgWide == null ? List.of() : orgWide;
        }
        return scoped == null ? List.of() : scoped;
    }

    private void autoAssignAfterReport(String orgId, CreatedIncident created) {
        List<RepairerCandidate> candidates;
        try {
            candidates = resolveRepairerCandidates(orgId, created.departmentId());
        } catch (RuntimeException ex) {
            handleAutoAssignFallback(orgId, created, "PEOPLE_UNAVAILABLE", ex.getMessage());
            return;
        }
        if (candidates.isEmpty()) {
            handleAutoAssignFallback(orgId, created, "NO_ELIGIBLE_REPAIRER", "No eligible repairer in scope");
            return;
        }

        List<String> teacherIds = candidates.stream()
            .filter(RepairerCandidate::isTeacher)
            .map(RepairerCandidate::userId)
            .toList();
        Set<String> busyTeachers = Set.of();
        if (!teacherIds.isEmpty()) {
            try {
                busyTeachers = schedules.busyTeacherIds(orgId, created.reportedAt(), teacherIds);
            } catch (RuntimeException ex) {
                handleAutoAssignFallback(orgId, created, "SCHEDULE_UNAVAILABLE", ex.getMessage());
                return;
            }
        }

        Set<String> finalBusy = busyTeachers;
        List<RepairerCandidate> available = candidates.stream()
            .filter(c -> !c.isTeacher() || !finalBusy.contains(c.userId()))
            .toList();
        if (available.isEmpty()) {
            handleAutoAssignFallback(orgId, created, "ALL_REPAIRERS_BUSY", "All eligible repairers are teaching");
            return;
        }

        Map<String, Integer> workloads = currentWorkloads(orgId,
            available.stream().map(RepairerCandidate::userId).toList());
        RepairerCandidate chosen = available.stream()
            .min(Comparator.comparingInt((RepairerCandidate c) -> workloads.getOrDefault(c.userId(), 0))
                .thenComparing(RepairerCandidate::userId))
            .orElseThrow();

        Timestamp assignedAt = Timestamp.from(Instant.now());
        int updated = jdbc.update("""
            UPDATE incident_report SET status='assigned', assigned_to=?, assigned_at=?, updated_at=?
            WHERE id=? AND org_id=? AND status='open'
            """, chosen.userId(), assignedAt, assignedAt, created.incidentId(), orgId);
        if (updated == 1) {
            int load = workloads.getOrDefault(chosen.userId(), 0);
            eventLog.log(orgId, created.incidentId(), "ASSIGNED", null,
                Map.of("assignedTo", chosen.userId(), "workload", load));
            people.notify(orgId, List.of(chosen.userId()), "FACILITY_INCIDENT_ASSIGNED",
                "Bạn được giao sửa sự cố mới",
                "Thiết bị " + created.equipmentName() + " vừa được giao cho bạn xử lý.",
                "FACILITY_INCIDENT", created.incidentId());
        }
    }

    private void handleAutoAssignFallback(String orgId, CreatedIncident created, String reasonCode, String detail) {
        eventLog.log(orgId, created.incidentId(), "AUTO_ASSIGN_FAILED", null,
            Map.of("reason", reasonCode, "detail", detail == null ? "" : detail));
        people.notifyFacilityHeads(orgId, "FACILITY_INCIDENT_UNASSIGNED",
            "Sự cố mới cần phân công thủ công",
            "Sự cố cho thiết bị " + created.equipmentName() + " chưa tự động tìm được người sửa.",
            "FACILITY_INCIDENT", created.incidentId());
    }

    private Map<String, Integer> currentWorkloads(String orgId, List<String> userIds) {
        if (userIds.isEmpty()) return Map.of();
        String placeholders = String.join(",", Collections.nCopies(userIds.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(userIds);
        Map<String, Integer> counts = new LinkedHashMap<>();
        jdbc.query("""
            SELECT assigned_to, COUNT(*) AS cnt
            FROM incident_report
            WHERE org_id=? AND status IN ('assigned','in_progress')
              AND assigned_to IN (""" + placeholders + ") GROUP BY assigned_to",
            rs -> {
                counts.put(rs.getString("assigned_to"), rs.getInt("cnt"));
            }, args.toArray());
        return counts;
    }

    @Transactional(readOnly = true)
    public PageResponse<IncidentListItemResponse> listIncidents(
            String orgId, String viewerUserId, String viewerDeptId, boolean orgWideAccess,
            String status, String roomId, String departmentId,
            boolean unassignedOnly, boolean escalatedOnly, boolean mineOnly,
            String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        StringBuilder where = new StringBuilder(" WHERE i.org_id=? AND e.deleted_at IS NULL");
        List<Object> args = new ArrayList<>(List.of(orgId));

        if (!orgWideAccess) {
            if (mineOnly || viewerDeptId == null || viewerDeptId.isBlank()) {
                where.append(" AND (i.reported_by=? OR i.assigned_to=?)");
                args.add(viewerUserId);
                args.add(viewerUserId);
            } else {
                where.append(" AND (e.department_id=? OR i.reported_by=? OR i.assigned_to=?)");
                args.add(viewerDeptId);
                args.add(viewerUserId);
                args.add(viewerUserId);
            }
        }
        if (mineOnly && orgWideAccess) {
            where.append(" AND (i.reported_by=? OR i.assigned_to=?)");
            args.add(viewerUserId);
            args.add(viewerUserId);
        }
        if (status != null && !status.isBlank()) {
            where.append(" AND i.status=?");
            args.add(status.trim());
        }
        if (roomId != null && !roomId.isBlank()) {
            where.append(" AND e.room_id=?");
            args.add(roomId.trim());
        }
        if (departmentId != null && !departmentId.isBlank()) {
            where.append(" AND e.department_id=?");
            args.add(departmentId.trim());
        }
        if (unassignedOnly) {
            where.append(" AND i.status='open' AND i.assigned_to IS NULL");
        }
        if (escalatedOnly) {
            where.append(" AND COALESCE(i.escalation_level, 0) > 0");
        }
        if (query != null && !query.isBlank()) {
            String term = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            where.append(" AND (LOWER(e.name) LIKE ? OR LOWER(e.asset_code) LIKE ? OR LOWER(COALESCE(e.serial_number,'')) LIKE ? OR LOWER(i.description) LIKE ?)");
            args.add(term);
            args.add(term);
            args.add(term);
            args.add(term);
        }

        String fromJoin = """
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            """;

        Long total = jdbc.queryForObject("SELECT COUNT(*) " + fromJoin + where, Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);

        List<IncidentRow> rawRows = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, e.asset_code, e.serial_number,
                   e.room_id, c.name AS room_name, e.department_id, e.status AS equipment_status,
                   i.reported_by, i.description, i.status, i.assigned_to, i.assigned_at,
                   i.started_at, i.resolved_at, COALESCE(i.escalation_level, 0) AS escalation_level,
                   i.last_escalated_at, i.created_at
            """ + fromJoin + where + " ORDER BY i.created_at DESC LIMIT ? OFFSET ?",
            (rs, n) -> mapRow(rs), pageArgs.toArray());

        List<IncidentListItemResponse> enriched = enrichIncidentNames(orgId, rawRows);
        return new PageResponse<>(enriched, safePage, safeSize, total == null ? 0 : total);
    }

    @Transactional(readOnly = true)
    public IncidentDetailResponse getIncidentDetail(String orgId, String viewerUserId, String viewerDeptId,
                                                    boolean orgWideAccess, String incidentId,
                                                    RepairWorkflowService repairService) {
        IncidentRow row = requireRawIncident(orgId, incidentId);
        if (!orgWideAccess) {
            boolean participant = Objects.equals(viewerUserId, row.reportedBy())
                || Objects.equals(viewerUserId, row.assignedTo())
                || (viewerDeptId != null && Objects.equals(viewerDeptId, row.departmentId()));
            if (!participant) {
                throw new AppException(ErrorCode.FORBIDDEN, "Access denied for this incident");
            }
        }
        IncidentListItemResponse item = enrichIncidentNames(orgId, List.of(row)).get(0);
        List<IncidentEventLogResponse> timeline = getTimeline(orgId, incidentId);
        RepairDetailResponse repair = repairService.findRepairDetailOptional(orgId, incidentId);
        return new IncidentDetailResponse(item, repair, timeline);
    }

    @Transactional(readOnly = true)
    public List<RepairerCandidate> eligibleRepairers(String orgId, String departmentId) {
        return people.repairers(orgId, departmentId);
    }

    public IncidentListItemResponse manualAssign(String orgId, String headUserId, String incidentId,
                                                 ManualAssignRequest request) {
        IncidentRow row = requireRawIncident(orgId, incidentId);
        if (!"open".equals(row.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        String targetUserId = request.assignedTo().trim();
        List<RepairerCandidate> candidates = resolveRepairerCandidates(orgId, row.departmentId());
        boolean eligible = candidates.stream().anyMatch(c -> targetUserId.equals(c.userId()));
        if (!eligible) {
            throw new AppException(ErrorCode.INVALID_REPAIRER);
        }

        Timestamp now = Timestamp.from(Instant.now());
        int updated = jdbc.update("""
            UPDATE incident_report SET status='assigned', assigned_to=?, assigned_at=?, updated_at=?
            WHERE id=? AND org_id=? AND status='open'
            """, targetUserId, now, now, incidentId, orgId);
        if (updated == 0) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        eventLog.log(orgId, incidentId, "MANUALLY_ASSIGNED", headUserId,
            Map.of("assignedTo", targetUserId));
        people.notify(orgId, List.of(targetUserId), "FACILITY_INCIDENT_ASSIGNED",
            "Bạn được phân công sửa sự cố",
            "Trưởng phòng cơ sở vật chất đã giao sự cố thiết bị " + row.equipmentName() + " cho bạn.",
            "FACILITY_INCIDENT", incidentId);
        return requireIncidentItem(orgId, incidentId);
    }

    @Transactional(readOnly = true)
    public IncidentListItemResponse requireIncidentItem(String orgId, String incidentId) {
        return enrichIncidentNames(orgId, List.of(requireRawIncident(orgId, incidentId))).get(0);
    }

    @Transactional(readOnly = true)
    public List<IncidentEventLogResponse> getTimeline(String orgId, String incidentId) {
        List<RawEvent> raw = jdbc.query("""
            SELECT id, event_type, actor_id, detail, created_at
            FROM incident_event_log
            WHERE org_id=? AND incident_id=?
            ORDER BY created_at ASC, id ASC
            """, (rs, n) -> new RawEvent(
                rs.getString("id"), rs.getString("event_type"), rs.getString("actor_id"),
                rs.getString("detail"), rs.getTimestamp("created_at").toInstant()),
            orgId, incidentId);
        List<String> actorIds = raw.stream().map(RawEvent::actorId).filter(Objects::nonNull).distinct().toList();
        Map<String, String> names = people.userNames(orgId, actorIds);
        return raw.stream().map(r -> new IncidentEventLogResponse(
            r.id(), r.eventType(), r.actorId(),
            r.actorId() == null ? null : names.getOrDefault(r.actorId(), r.actorId()),
            r.detail(), r.createdAt())).toList();
    }

    private IncidentRow requireRawIncident(String orgId, String incidentId) {
        List<IncidentRow> rows = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, e.asset_code, e.serial_number,
                   e.room_id, c.name AS room_name, e.department_id, e.status AS equipment_status,
                   i.reported_by, i.description, i.status, i.assigned_to, i.assigned_at,
                   i.started_at, i.resolved_at, COALESCE(i.escalation_level, 0) AS escalation_level,
                   i.last_escalated_at, i.created_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            WHERE i.id=? AND i.org_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> mapRow(rs), incidentId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        return rows.get(0);
    }

    private List<IncidentListItemResponse> enrichIncidentNames(String orgId, List<IncidentRow> rows) {
        if (rows.isEmpty()) return List.of();
        Set<String> userIds = new LinkedHashSet<>();
        for (IncidentRow row : rows) {
            if (row.reportedBy() != null) userIds.add(row.reportedBy());
            if (row.assignedTo() != null) userIds.add(row.assignedTo());
        }
        Map<String, String> names = people.userNames(orgId, userIds);
        return rows.stream().map(r -> new IncidentListItemResponse(
            r.id(), r.equipmentId(), r.equipmentName(), r.assetCode(), r.serialNumber(),
            r.roomId(), r.roomName(), r.departmentId(), r.equipmentStatus(),
            r.reportedBy(), r.reportedBy() == null ? null : names.getOrDefault(r.reportedBy(), r.reportedBy()),
            r.description(), r.status(),
            r.assignedTo(), r.assignedTo() == null ? null : names.getOrDefault(r.assignedTo(), r.assignedTo()),
            r.assignedAt(), r.startedAt(), r.resolvedAt(), r.escalationLevel(),
            r.lastEscalatedAt(), r.createdAt())).toList();
    }

    private IncidentRow mapRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new IncidentRow(
            rs.getString("id"), rs.getString("equipment_id"), rs.getString("equipment_name"),
            rs.getString("asset_code"), rs.getString("serial_number"),
            rs.getString("room_id"), rs.getString("room_name"), rs.getString("department_id"),
            rs.getString("equipment_status"), rs.getString("reported_by"),
            rs.getString("description"), rs.getString("status"), rs.getString("assigned_to"),
            toInstant(rs.getTimestamp("assigned_at")), toInstant(rs.getTimestamp("started_at")),
            toInstant(rs.getTimestamp("resolved_at")), rs.getInt("escalation_level"),
            toInstant(rs.getTimestamp("last_escalated_at")), toInstant(rs.getTimestamp("created_at")));
    }

    private Instant toInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }

    private record EquipmentMeta(String id, String name, String roomId, String departmentId, String status) {}
    private record CreatedIncident(String incidentId, String equipmentId, String equipmentName,
                                   String departmentId, Instant reportedAt) {}
    private record RawEvent(String id, String eventType, String actorId, String detail, Instant createdAt) {}
    private record IncidentRow(String id, String equipmentId, String equipmentName, String assetCode,
                               String serialNumber, String roomId, String roomName, String departmentId,
                               String equipmentStatus, String reportedBy, String description, String status,
                               String assignedTo, Instant assignedAt, Instant startedAt, Instant resolvedAt,
                               int escalationLevel, Instant lastEscalatedAt, Instant createdAt) {}
}
