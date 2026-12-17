package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.outbox.OutboxEventRepository;
import com.mems.outbox.OutboxEventTypes;
import com.mems.security.PeopleFacilityClient;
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
 * Luồng sửa chữa máy tính:
 * - Việc sửa của tôi, bắt đầu sửa, hoàn tất (thay linh kiện serial + phụ kiện), đánh dấu không sửa được (out_of_service).
 */
@Service
public class RepairWorkflowService {
    private static final Set<String> OLD_DISPOSITIONS = Set.of("SCRAPPED", "FAULTY_STOCK", "WARRANTY");

    private final JdbcTemplate jdbc;
    private final OutboxEventRepository outbox;
    private final PeopleFacilityClient people;
    private final IncidentEventLogger eventLog;
    @Nullable
    private final TransactionTemplate tx;

    @Autowired
    public RepairWorkflowService(JdbcTemplate jdbc, OutboxEventRepository outbox,
                                 PeopleFacilityClient people, IncidentEventLogger eventLog,
                                 @Nullable TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.outbox = outbox;
        this.people = people;
        this.eventLog = eventLog;
        this.tx = tx;
    }

    @Transactional(readOnly = true)
    public List<RepairTaskResponse> myRepairs(String orgId, String userId, String status) {
        boolean filtered = status != null && !status.isBlank();
        String sql = """
            SELECT i.id AS incident_id, rr.id AS repair_id, i.equipment_id, e.name AS equipment_name,
                   e.asset_code, e.serial_number, e.room_id, c.name AS room_name, e.department_id,
                   e.status AS equipment_status, i.status AS incident_status, i.description,
                   i.reported_by, i.assigned_at, i.started_at, i.resolved_at,
                   COALESCE(i.escalation_level, 0) AS escalation_level, rr.result
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            LEFT JOIN repair_record rr ON rr.incident_id=i.id AND rr.org_id=i.org_id
            WHERE i.org_id=? AND i.assigned_to=? AND e.deleted_at IS NULL
            """ + (filtered ? " AND i.status=?" : "") + """
             ORDER BY CASE WHEN i.status='assigned' THEN 0
                           WHEN i.status='in_progress' THEN 1
                           ELSE 2 END,
                      COALESCE(i.escalation_level, 0) DESC,
                      i.assigned_at ASC, i.created_at DESC
            """;
        Object[] args = filtered ? new Object[]{orgId, userId, status.trim()} : new Object[]{orgId, userId};
        List<RepairTaskRow> raw = jdbc.query(sql, (rs, n) -> new RepairTaskRow(
            rs.getString("incident_id"), rs.getString("repair_id"), rs.getString("equipment_id"),
            rs.getString("equipment_name"), rs.getString("asset_code"), rs.getString("serial_number"),
            rs.getString("room_id"), rs.getString("room_name"), rs.getString("department_id"),
            rs.getString("equipment_status"), rs.getString("incident_status"), rs.getString("description"),
            rs.getString("reported_by"), toInstant(rs.getTimestamp("assigned_at")),
            toInstant(rs.getTimestamp("started_at")), toInstant(rs.getTimestamp("resolved_at")),
            rs.getInt("escalation_level"), rs.getString("result")), args);

        List<String> reporterIds = raw.stream().map(RepairTaskRow::reportedBy).filter(Objects::nonNull).distinct().toList();
        Map<String, String> names = people.userNames(orgId, reporterIds);
        return raw.stream().map(r -> new RepairTaskResponse(
            r.incidentId(), r.repairId(), r.equipmentId(), r.equipmentName(), r.assetCode(),
            r.serialNumber(), r.roomId(), r.roomName(), r.departmentId(), r.equipmentStatus(),
            r.incidentStatus(), r.description(), r.reportedBy(),
            r.reportedBy() == null ? null : names.getOrDefault(r.reportedBy(), r.reportedBy()),
            r.assignedAt(), r.startedAt(), r.resolvedAt(), r.escalationLevel(), r.result())).toList();
    }

    @Transactional(readOnly = true)
    public RepairDetailResponse getRepairDetail(String orgId, String viewerUserId, String viewerDeptId,
                                                boolean orgWideAccess, String incidentId) {
        IncidentMeta inc = requireIncidentMeta(orgId, incidentId);
        if (!orgWideAccess) {
            boolean allowed = Objects.equals(viewerUserId, inc.assignedTo())
                || Objects.equals(viewerUserId, inc.reportedBy())
                || (viewerDeptId != null && Objects.equals(viewerDeptId, inc.departmentId()));
            if (!allowed) {
                throw new AppException(ErrorCode.FORBIDDEN, "Access denied for this repair");
            }
        }
        return buildRepairDetail(orgId, inc, findRepairRow(orgId, incidentId));
    }

    @Transactional(readOnly = true)
    public RepairDetailResponse findRepairDetailOptional(String orgId, String incidentId) {
        RepairRow rr = findRepairRow(orgId, incidentId);
        if (rr == null) return null;
        IncidentMeta inc = requireIncidentMeta(orgId, incidentId);
        return buildRepairDetail(orgId, inc, rr);
    }

    @Transactional
    public RepairDetailResponse startRepair(String orgId, String userId, String incidentId) {
        IncidentMeta inc = requireIncidentForUpdate(orgId, incidentId);
        if (!Objects.equals(inc.assignedTo(), userId)) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_REPAIRER);
        }
        if (!"assigned".equals(inc.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        Instant nowInstant = Instant.now();
        Timestamp now = Timestamp.from(nowInstant);
        int updated = jdbc.update("""
            UPDATE incident_report SET status='in_progress', started_at=?, updated_at=?
            WHERE id=? AND org_id=? AND status='assigned' AND assigned_to=?
            """, now, now, incidentId, orgId, userId);
        if (updated == 0) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        ensureRepairRecord(orgId, inc.id(), inc.equipmentId(), userId, now);
        eventLog.log(orgId, incidentId, "STARTED", userId, Map.of("startedAt", nowInstant.toString()));
        return buildRepairDetail(orgId, requireIncidentMeta(orgId, incidentId), findRepairRow(orgId, incidentId));
    }

    @Transactional
    public RepairDetailResponse completeRepair(String orgId, String userId, String incidentId,
                                               RepairCompleteRequest request) {
        if (request == null || request.workDescription() == null || request.workDescription().isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Work description is required");
        }
        IncidentMeta inc = requireIncidentForUpdate(orgId, incidentId);
        if (!Objects.equals(inc.assignedTo(), userId)) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_REPAIRER);
        }
        if (!"in_progress".equals(inc.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }

        Timestamp now = Timestamp.from(Instant.now());
        String repairId = ensureRepairRecord(orgId, incidentId, inc.equipmentId(), userId,
            inc.startedAt() != null ? Timestamp.from(inc.startedAt()) : now);

        if (request.replacements() != null) {
            for (RepairReplacementInput rep : request.replacements()) {
                processReplacement(orgId, userId, inc.equipmentId(), repairId, rep, now);
            }
        }
        if (request.usedItems() != null) {
            for (RepairStockUsageInput usage : request.usedItems()) {
                processStockUsage(orgId, userId, repairId, usage, now);
            }
        }

        jdbc.update("""
            UPDATE repair_record SET result='REPAIRED', work_description=?, finished_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, request.workDescription().trim(), now, now, repairId, orgId);

        jdbc.update("""
            UPDATE incident_report SET status='resolved', resolved_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, now, now, incidentId, orgId);

        Integer remaining = jdbc.queryForObject("""
            SELECT COUNT(*) FROM incident_report
            WHERE org_id=? AND equipment_id=? AND status IN ('open','assigned','in_progress')
            """, Integer.class, orgId, inc.equipmentId());
        if (remaining != null && remaining == 0 && "broken".equals(inc.equipmentStatus())) {
            String restore = jdbc.query("""
                SELECT old_status FROM equipment_status_log
                WHERE equipment_id=? AND new_status='broken'
                ORDER BY changed_at DESC, id DESC LIMIT 1
                """, rs -> rs.next() ? rs.getString(1) : null, inc.equipmentId());
            if (restore == null || restore.isBlank() || "out_of_service".equals(restore)) {
                restore = "in_use";
            }
            jdbc.update("UPDATE equipment SET status=?, updated_at=? WHERE id=? AND org_id=?",
                restore, now, inc.equipmentId(), orgId);
            jdbc.update("""
                INSERT INTO equipment_status_log(id, equipment_id, incident_report_id, changed_by,
                                                 old_status, new_status, reason, changed_at)
                VALUES (?,?,?,?,?,?,?,?)
                """, UUID.randomUUID().toString(), inc.equipmentId(), incidentId, userId,
                "broken", restore, "Repair completed", now);
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidentId", incidentId);
        payload.put("equipmentId", inc.equipmentId());
        payload.put("equipmentName", inc.equipmentName());
        if (inc.roomId() != null) payload.put("roomId", inc.roomId());
        payload.put("status", "resolved");
        payload.put("resolvedAt", now.toInstant().toString());
        outbox.append(orgId, "FACILITY_INCIDENT", incidentId, null,
            OutboxEventTypes.FACILITY_INCIDENT_RESOLVED, 1, UUID.randomUUID().toString(), payload);

        eventLog.log(orgId, incidentId, "COMPLETED", userId,
            Map.of("repairId", repairId, "workDescription", request.workDescription().trim()));
        return buildRepairDetail(orgId, requireIncidentMeta(orgId, incidentId), findRepairRow(orgId, incidentId));
    }

    public RepairDetailResponse markUnrepairable(String orgId, String userId, String incidentId,
                                                 UnrepairableRequest request) {
        if (request == null || request.unrepairableReason() == null || request.unrepairableReason().isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Unrepairable reason is required");
        }
        String reason = request.unrepairableReason().trim();
        UnrepairableOutcome outcome = tx != null
            ? tx.execute(status -> markUnrepairableInTx(orgId, userId, incidentId, reason))
            : markUnrepairableInTx(orgId, userId, incidentId, reason);
        if (outcome == null) {
            throw new IllegalStateException("Failed to mark incident unrepairable");
        }
        people.notifyFacilityHeads(orgId, "FACILITY_EQUIPMENT_OUT_OF_SERVICE",
            "Máy tạm không hoạt động (không sửa được)",
            "Thiết bị " + outcome.equipmentName() + " đã chuyển sang trạng thái tạm không hoạt động. Lý do: " + reason,
            "FACILITY_INCIDENT", incidentId);
        return buildRepairDetail(orgId, requireIncidentMeta(orgId, incidentId), findRepairRow(orgId, incidentId));
    }

    private UnrepairableOutcome markUnrepairableInTx(String orgId, String userId, String incidentId, String reason) {
        IncidentMeta inc = requireIncidentForUpdate(orgId, incidentId);
        if (!Objects.equals(inc.assignedTo(), userId)) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_REPAIRER);
        }
        if (!"assigned".equals(inc.status()) && !"in_progress".equals(inc.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        Timestamp now = Timestamp.from(Instant.now());
        String repairId = ensureRepairRecord(orgId, incidentId, inc.equipmentId(), userId,
            inc.startedAt() != null ? Timestamp.from(inc.startedAt()) : now);

        jdbc.update("""
            UPDATE repair_record SET result='UNREPAIRABLE', unrepairable_reason=?,
                                     started_at=COALESCE(started_at, ?), finished_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, reason, now, now, now, repairId, orgId);

        jdbc.update("""
            UPDATE incident_report SET status='unresolved', updated_at=?
            WHERE id=? AND org_id=?
            """, now, incidentId, orgId);

        if (!"out_of_service".equals(inc.equipmentStatus())) {
            jdbc.update("UPDATE equipment SET status='out_of_service', updated_at=? WHERE id=? AND org_id=?",
                now, inc.equipmentId(), orgId);
            jdbc.update("""
                INSERT INTO equipment_status_log(id, equipment_id, incident_report_id, changed_by,
                                                 old_status, new_status, reason, changed_at)
                VALUES (?,?,?,?,?,?,?,?)
                """, UUID.randomUUID().toString(), inc.equipmentId(), incidentId, userId,
                inc.equipmentStatus(), "out_of_service", reason, now);
        }
        eventLog.log(orgId, incidentId, "UNREPAIRABLE", userId,
            Map.of("repairId", repairId, "reason", reason));
        return new UnrepairableOutcome(inc.equipmentName());
    }

    private void processReplacement(String orgId, String userId, String equipmentId, String repairId,
                                    RepairReplacementInput rep, Timestamp now) {
        String disposition = rep.oldDisposition() == null ? "" : rep.oldDisposition().trim().toUpperCase(Locale.ROOT);
        if (!OLD_DISPOSITIONS.contains(disposition)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Invalid old component disposition");
        }
        if (Objects.equals(rep.oldComponentId(), rep.newComponentId())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Old and new component must be different");
        }
        ComponentRow oldComp = requireComponentForUpdate(orgId, rep.oldComponentId());
        if (!"IN_USE".equals(oldComp.status()) || !Objects.equals(equipmentId, oldComp.equipmentId())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Old component is not installed on this computer");
        }
        ComponentRow newComp = requireComponentForUpdate(orgId, rep.newComponentId());
        if (!"ISSUED".equals(newComp.status())) {
            throw new AppException(ErrorCode.COMPONENT_NOT_ISSUED_FOR_REPAIR);
        }
        Integer issuedToThisRepair = jdbc.queryForObject("""
            SELECT COUNT(*) FROM stock_movement
            WHERE org_id=? AND component_id=? AND repair_id=? AND movement_type='ISSUE_TO_REPAIR'
            """, Integer.class, orgId, newComp.id(), repairId);
        if (issuedToThisRepair == null || issuedToThisRepair == 0) {
            throw new AppException(ErrorCode.COMPONENT_NOT_ISSUED_FOR_REPAIR);
        }

        jdbc.update("""
            UPDATE computer_component SET equipment_id=NULL, status=?, updated_at=?
            WHERE id=? AND org_id=?
            """, disposition, now, oldComp.id(), orgId);
        String moveType = switch (disposition) {
            case "SCRAPPED" -> "SCRAP";
            case "FAULTY_STOCK" -> "RETURN_FAULTY";
            default -> "SEND_WARRANTY";
        };
        jdbc.update("""
            INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                       quantity, repair_id, note, created_by, created_at)
            VALUES (?,?,?,NULL,?,1,?,?,?,?)
            """, UUID.randomUUID().toString(), orgId, oldComp.id(), moveType, repairId,
            "Replaced during repair", userId, now);

        jdbc.update("""
            UPDATE computer_component SET equipment_id=?, status='IN_USE', installed_at=?, updated_at=?
            WHERE id=? AND org_id=?
            """, equipmentId, now, now, newComp.id(), orgId);

        jdbc.update("""
            INSERT INTO repair_replacement(id, org_id, repair_id, equipment_id,
                                           old_component_id, new_component_id, old_disposition, created_at)
            VALUES (?,?,?,?,?,?,?,?)
            """, UUID.randomUUID().toString(), orgId, repairId, equipmentId,
            oldComp.id(), newComp.id(), disposition, now);
    }

    private void processStockUsage(String orgId, String userId, String repairId,
                                   RepairStockUsageInput usage, Timestamp now) {
        if (usage.quantity() <= 0) {
            throw new AppException(ErrorCode.QUANTITY_INVALID);
        }
        List<IssuedStockItemBalance> balances = issuedStockItemBalances(orgId, repairId);
        int remaining = balances.stream()
            .filter(b -> Objects.equals(b.stockItemId(), usage.stockItemId()))
            .mapToInt(IssuedStockItemBalance::remainingQuantity)
            .findFirst()
            .orElse(0);
        if (usage.quantity() > remaining) {
            throw new AppException(ErrorCode.INSUFFICIENT_STOCK,
                "Used quantity exceeds issued stock for this repair");
        }
        jdbc.update("""
            INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                       quantity, repair_id, note, created_by, created_at)
            VALUES (?,?,NULL,?,'CONSUME',?,?,?,?,?)
            """, UUID.randomUUID().toString(), orgId, usage.stockItemId(), usage.quantity(),
            repairId, "Consumed during repair", userId, now);
    }

    String ensureRepairRecord(String orgId, String incidentId, String equipmentId, String repairedBy, Timestamp startedAt) {
        List<String> existing = jdbc.query(
            "SELECT id FROM repair_record WHERE incident_id=? AND org_id=?",
            (rs, n) -> rs.getString("id"), incidentId, orgId);
        if (!existing.isEmpty()) return existing.get(0);
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            INSERT INTO repair_record(id, org_id, incident_id, equipment_id, repaired_by, started_at, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?)
            """, id, orgId, incidentId, equipmentId, repairedBy, startedAt, now, now);
        return id;
    }

    private RepairDetailResponse buildRepairDetail(String orgId, IncidentMeta inc, @Nullable RepairRow rr) {
        String repairId = rr == null ? null : rr.id();
        String repairedBy = rr == null ? inc.assignedTo() : rr.repairedBy();
        Map<String, String> names = repairedBy == null ? Map.of() : people.userNames(orgId, List.of(repairedBy));

        List<ComponentResponse> installed = jdbc.query("""
            SELECT id, equipment_id, component_type, brand, model, serial_number, status, installed_at
            FROM computer_component
            WHERE org_id=? AND equipment_id=? AND status='IN_USE'
            ORDER BY component_type, serial_number
            """, (rs, n) -> mapComponent(rs), orgId, inc.equipmentId());

        List<ComponentResponse> issuedComponents = repairId == null ? List.of() : jdbc.query("""
            SELECT DISTINCT cc.id, cc.equipment_id, cc.component_type, cc.brand, cc.model,
                            cc.serial_number, cc.status, cc.installed_at
            FROM computer_component cc
            JOIN stock_movement m ON m.component_id=cc.id AND m.org_id=cc.org_id
            WHERE cc.org_id=? AND cc.status='ISSUED'
              AND m.repair_id=? AND m.movement_type='ISSUE_TO_REPAIR'
            ORDER BY cc.component_type, cc.serial_number
            """, (rs, n) -> mapComponent(rs), orgId, repairId);

        List<IssuedStockItemBalance> issuedItems = repairId == null ? List.of() : issuedStockItemBalances(orgId, repairId);
        List<RepairReplacementResponse> replacements = repairId == null ? List.of() : jdbc.query("""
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

        List<RepairStockUsageResponse> stockMovements = repairId == null ? List.of() : jdbc.query("""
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

        List<RepairCostResponse> costs = repairId == null ? List.of() : loadCosts(orgId, repairId);

        return new RepairDetailResponse(
            repairId, inc.id(), inc.equipmentId(), inc.equipmentName(), inc.assetCode(),
            inc.serialNumber(), inc.roomName(), inc.equipmentStatus(), inc.status(), inc.description(),
            repairedBy, repairedBy == null ? null : names.getOrDefault(repairedBy, repairedBy),
            rr != null ? rr.startedAt() : inc.startedAt(),
            rr != null ? rr.finishedAt() : null,
            rr != null ? rr.result() : null,
            rr != null ? rr.workDescription() : null,
            rr != null ? rr.unrepairableReason() : null,
            inc.escalationLevel(),
            installed, issuedComponents, issuedItems, replacements, stockMovements, costs);
    }

    List<IssuedStockItemBalance> issuedStockItemBalances(String orgId, String repairId) {
        return jdbc.query("""
            SELECT si.id, si.item_code, si.name, si.unit,
                   COALESCE(SUM(CASE WHEN m.movement_type='ISSUE_TO_REPAIR' THEN m.quantity ELSE 0 END), 0) AS issued_qty,
                   COALESCE(SUM(CASE WHEN m.movement_type='CONSUME' THEN m.quantity ELSE 0 END), 0) AS consumed_qty,
                   COALESCE(SUM(CASE WHEN m.movement_type='RETURN_TO_STOCK' THEN m.quantity ELSE 0 END), 0) AS returned_qty
            FROM stock_movement m
            JOIN stock_item si ON si.id=m.stock_item_id AND si.org_id=m.org_id
            WHERE m.org_id=? AND m.repair_id=? AND m.stock_item_id IS NOT NULL
            GROUP BY si.id, si.item_code, si.name, si.unit
            ORDER BY si.item_code
            """, (rs, n) -> {
                int issued = rs.getInt("issued_qty");
                int consumed = rs.getInt("consumed_qty");
                int returned = rs.getInt("returned_qty");
                int remaining = Math.max(0, issued - consumed - returned);
                return new IssuedStockItemBalance(rs.getString("id"), rs.getString("item_code"),
                    rs.getString("name"), rs.getString("unit"), issued, consumed, returned, remaining);
            }, orgId, repairId);
    }

    private List<RepairCostResponse> loadCosts(String orgId, String repairId) {
        List<CostRow> rows = jdbc.query("""
            SELECT rc.id, rc.repair_id, rr.incident_id, e.name AS equipment_name,
                   rc.cost_type, rc.description, rc.amount, rc.declared_by, rc.declared_at,
                   rc.status, rc.decided_by, rc.decided_at, rc.decision_note
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rr.org_id
            WHERE rc.org_id=? AND rc.repair_id=?
            ORDER BY rc.declared_at DESC
            """, (rs, n) -> new CostRow(
                rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
                rs.getString("equipment_name"), rs.getString("cost_type"), rs.getString("description"),
                rs.getBigDecimal("amount"), rs.getString("declared_by"),
                rs.getTimestamp("declared_at").toInstant(), rs.getString("status"),
                rs.getString("decided_by"), toInstant(rs.getTimestamp("decided_at")),
                rs.getString("decision_note")),
            orgId, repairId);
        Set<String> userIds = new LinkedHashSet<>();
        for (CostRow r : rows) {
            if (r.declaredBy() != null) userIds.add(r.declaredBy());
            if (r.decidedBy() != null) userIds.add(r.decidedBy());
        }
        Map<String, String> names = people.userNames(orgId, userIds);
        return rows.stream().map(r -> new RepairCostResponse(
            r.id(), r.repairId(), r.incidentId(), r.equipmentName(), r.costType(), r.description(),
            r.amount(), r.declaredBy(), names.getOrDefault(r.declaredBy(), r.declaredBy()),
            r.declaredAt(), r.status(), r.decidedBy(),
            r.decidedBy() == null ? null : names.getOrDefault(r.decidedBy(), r.decidedBy()),
            r.decidedAt(), r.decisionNote())).toList();
    }

    private ComponentResponse mapComponent(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new ComponentResponse(rs.getString("id"), rs.getString("equipment_id"),
            rs.getString("component_type"), rs.getString("brand"), rs.getString("model"),
            rs.getString("serial_number"), rs.getString("status"),
            toInstant(rs.getTimestamp("installed_at")));
    }

    private ComponentRow requireComponentForUpdate(String orgId, String componentId) {
        List<ComponentRow> rows = jdbc.query("""
            SELECT id, equipment_id, status FROM computer_component WHERE id=? AND org_id=? FOR UPDATE
            """, (rs, n) -> new ComponentRow(rs.getString("id"), rs.getString("equipment_id"),
            rs.getString("status")), componentId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
        return rows.get(0);
    }

    private IncidentMeta requireIncidentMeta(String orgId, String incidentId) {
        return loadIncidentMeta(orgId, incidentId, false);
    }

    private IncidentMeta requireIncidentForUpdate(String orgId, String incidentId) {
        return loadIncidentMeta(orgId, incidentId, true);
    }

    private IncidentMeta loadIncidentMeta(String orgId, String incidentId, boolean lock) {
        String sql = """
            SELECT i.id, i.equipment_id, e.name AS equipment_name, e.asset_code, e.serial_number,
                   e.room_id, c.name AS room_name, e.department_id, e.status AS equipment_status,
                   i.reported_by, i.description, i.status, i.assigned_to, i.started_at,
                   COALESCE(i.escalation_level, 0) AS escalation_level
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            WHERE i.id=? AND i.org_id=? AND e.deleted_at IS NULL
            """ + (lock ? " FOR UPDATE" : "");
        List<IncidentMeta> rows = jdbc.query(sql, (rs, n) -> new IncidentMeta(
            rs.getString("id"), rs.getString("equipment_id"), rs.getString("equipment_name"),
            rs.getString("asset_code"), rs.getString("serial_number"), rs.getString("room_id"),
            rs.getString("room_name"), rs.getString("department_id"), rs.getString("equipment_status"),
            rs.getString("reported_by"), rs.getString("description"), rs.getString("status"),
            rs.getString("assigned_to"), toInstant(rs.getTimestamp("started_at")),
            rs.getInt("escalation_level")), incidentId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        return rows.get(0);
    }

    private @Nullable RepairRow findRepairRow(String orgId, String incidentId) {
        List<RepairRow> rows = jdbc.query("""
            SELECT id, repaired_by, started_at, finished_at, result, work_description, unrepairable_reason
            FROM repair_record WHERE org_id=? AND incident_id=?
            """, (rs, n) -> new RepairRow(
                rs.getString("id"), rs.getString("repaired_by"),
                toInstant(rs.getTimestamp("started_at")), toInstant(rs.getTimestamp("finished_at")),
                rs.getString("result"), rs.getString("work_description"),
                rs.getString("unrepairable_reason")),
            orgId, incidentId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private Instant toInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }

    private record UnrepairableOutcome(String equipmentName) {}
    private record ComponentRow(String id, String equipmentId, String status) {}
    private record RepairRow(String id, String repairedBy, Instant startedAt, Instant finishedAt,
                             String result, String workDescription, String unrepairableReason) {}
    private record IncidentMeta(String id, String equipmentId, String equipmentName, String assetCode,
                                String serialNumber, String roomId, String roomName, String departmentId,
                                String equipmentStatus, String reportedBy, String description, String status,
                                String assignedTo, Instant startedAt, int escalationLevel) {}
    private record RepairTaskRow(String incidentId, String repairId, String equipmentId, String equipmentName,
                                 String assetCode, String serialNumber, String roomId, String roomName,
                                 String departmentId, String equipmentStatus, String incidentStatus,
                                 String description, String reportedBy, Instant assignedAt, Instant startedAt,
                                 Instant resolvedAt, int escalationLevel, String result) {}
    private record CostRow(String id, String repairId, String incidentId, String equipmentName,
                           String costType, String description, java.math.BigDecimal amount,
                           String declaredBy, Instant declaredAt, String status,
                           String decidedBy, Instant decidedAt, String decisionNote) {}
}
