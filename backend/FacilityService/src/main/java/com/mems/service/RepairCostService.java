package com.mems.service;

import com.mems.dto.RepairCostRequest;
import com.mems.dto.RepairCostResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.security.PeopleFacilityClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

/**
 * Chi phí sửa chữa (mua kèm linh kiện / đem ra ngoài sửa):
 * người sửa khai -> Trưởng phòng phụ trách CSVC duyệt hoặc từ chối (chặn tự duyệt).
 */
@Service
public class RepairCostService {
    private static final Set<String> COST_TYPES = Set.of("PURCHASED_PART", "EXTERNAL_REPAIR");

    private final JdbcTemplate jdbc;
    private final RepairWorkflowService repairs;
    private final PeopleFacilityClient people;
    private final IncidentEventLogger eventLog;
    @Nullable
    private final TransactionTemplate tx;

    @Autowired
    public RepairCostService(JdbcTemplate jdbc, RepairWorkflowService repairs,
                             PeopleFacilityClient people, IncidentEventLogger eventLog,
                             @Nullable TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.repairs = repairs;
        this.people = people;
        this.eventLog = eventLog;
        this.tx = tx;
    }

    public RepairCostResponse declareCost(String orgId, String userId, String incidentId, RepairCostRequest request) {
        String type = request.costType() == null ? "" : request.costType().trim().toUpperCase(Locale.ROOT);
        if (!COST_TYPES.contains(type)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Invalid cost type");
        }
        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Amount must be greater than zero");
        }
        CreatedCost created = tx != null
            ? tx.execute(status -> declareInTx(orgId, userId, incidentId, type, request))
            : declareInTx(orgId, userId, incidentId, type, request);
        if (created == null) throw new IllegalStateException("Failed to declare cost");

        people.notifyFacilityHeads(orgId, "FACILITY_REPAIR_COST_PENDING",
            "Chi phí sửa chữa chờ duyệt",
            "Phiếu sửa thiết bị " + created.equipmentName() + " vừa khai chi phí mới cần duyệt.",
            "FACILITY_REPAIR_COST", created.costId());
        return requireCost(orgId, created.costId());
    }

    private CreatedCost declareInTx(String orgId, String userId, String incidentId,
                                    String type, RepairCostRequest request) {
        List<IncidentRow> incidents = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.assigned_to, i.status, i.started_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.id=? AND i.org_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> new IncidentRow(
                rs.getString("id"), rs.getString("equipment_id"), rs.getString("equipment_name"),
                rs.getString("assigned_to"), rs.getString("status"), rs.getTimestamp("started_at")),
            incidentId, orgId);
        if (incidents.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        IncidentRow inc = incidents.get(0);
        if (!Objects.equals(inc.assignedTo(), userId)) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_REPAIRER);
        }
        if ("open".equals(inc.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }

        Timestamp now = Timestamp.from(Instant.now());
        String repairId = repairs.ensureRepairRecord(orgId, incidentId, inc.equipmentId(), userId,
            inc.startedAt() != null ? inc.startedAt() : now);
        String costId = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO repair_cost(id, org_id, repair_id, cost_type, description, amount,
                                    declared_by, declared_at, status)
            VALUES (?,?,?,?,?,?,?,?,'PENDING_APPROVAL')
            """, costId, orgId, repairId, type, request.description().trim(),
            request.amount(), userId, now);

        eventLog.log(orgId, incidentId, "COST_DECLARED", userId,
            Map.of("costId", costId, "costType", type, "amount", request.amount()));
        return new CreatedCost(costId, inc.equipmentName());
    }

    @Transactional(readOnly = true)
    public List<RepairCostResponse> listCosts(String orgId, String viewerUserId, String viewerDeptId,
                                              boolean isHeadOrOrgWide, String status, String incidentId) {
        StringBuilder where = new StringBuilder(" WHERE rc.org_id=?");
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (!isHeadOrOrgWide) {
            if (viewerDeptId == null || viewerDeptId.isBlank()) {
                where.append(" AND rc.declared_by=?");
                args.add(viewerUserId);
            } else {
                where.append(" AND (e.department_id=? OR rc.declared_by=?)");
                args.add(viewerDeptId);
                args.add(viewerUserId);
            }
        }
        if (status != null && !status.isBlank()) {
            where.append(" AND rc.status=?");
            args.add(status.trim());
        }
        if (incidentId != null && !incidentId.isBlank()) {
            where.append(" AND rr.incident_id=?");
            args.add(incidentId.trim());
        }
        List<RawCost> raw = jdbc.query("""
            SELECT rc.id, rc.repair_id, rr.incident_id, e.name AS equipment_name,
                   rc.cost_type, rc.description, rc.amount, rc.declared_by, rc.declared_at,
                   rc.status, rc.decided_by, rc.decided_at, rc.decision_note
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rr.org_id
            """ + where + " ORDER BY rc.declared_at DESC",
            (rs, n) -> mapCost(rs), args.toArray());
        return enrichNames(orgId, raw);
    }

    public RepairCostResponse decideCost(String orgId, String headUserId, String costId,
                                         boolean approve, String note) {
        DecidedCost decided = tx != null
            ? tx.execute(status -> decideInTx(orgId, headUserId, costId, approve, note))
            : decideInTx(orgId, headUserId, costId, approve, note);
        if (decided == null) throw new IllegalStateException("Failed to decide repair cost");

        people.notify(orgId, List.of(decided.declaredBy()),
            approve ? "FACILITY_REPAIR_COST_APPROVED" : "FACILITY_REPAIR_COST_REJECTED",
            approve ? "Chi phí sửa chữa đã được duyệt" : "Chi phí sửa chữa bị từ chối",
            "Chi phí sửa chữa thiết bị " + decided.equipmentName() + " đã " + (approve ? "được duyệt." : "bị từ chối."),
            "FACILITY_REPAIR_COST", costId);
        return requireCost(orgId, costId);
    }

    private DecidedCost decideInTx(String orgId, String headUserId, String costId,
                                   boolean approve, String note) {
        List<CostLockRow> rows = jdbc.query("""
            SELECT rc.id, rr.incident_id, e.name AS equipment_name, rc.declared_by, rc.status
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rr.org_id
            WHERE rc.id=? AND rc.org_id=? FOR UPDATE
            """, (rs, n) -> new CostLockRow(
                rs.getString("id"), rs.getString("incident_id"), rs.getString("equipment_name"),
                rs.getString("declared_by"), rs.getString("status")),
            costId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.REPAIR_COST_NOT_FOUND);
        CostLockRow row = rows.get(0);
        if (!"PENDING_APPROVAL".equals(row.status())) {
            throw new AppException(ErrorCode.INVALID_COST_STATUS);
        }
        if (Objects.equals(row.declaredBy(), headUserId)) {
            throw new AppException(ErrorCode.SELF_APPROVAL_NOT_ALLOWED);
        }
        String nextStatus = approve ? "APPROVED" : "REJECTED";
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE repair_cost SET status=?, decided_by=?, decided_at=?, decision_note=?
            WHERE id=? AND org_id=?
            """, nextStatus, headUserId, now, note == null ? null : note.trim(), costId, orgId);
        eventLog.log(orgId, row.incidentId(), approve ? "COST_APPROVED" : "COST_REJECTED", headUserId,
            Map.of("costId", costId, "note", note == null ? "" : note.trim()));
        return new DecidedCost(row.declaredBy(), row.equipmentName());
    }

    @Transactional(readOnly = true)
    public RepairCostResponse requireCost(String orgId, String costId) {
        List<RawCost> rows = jdbc.query("""
            SELECT rc.id, rc.repair_id, rr.incident_id, e.name AS equipment_name,
                   rc.cost_type, rc.description, rc.amount, rc.declared_by, rc.declared_at,
                   rc.status, rc.decided_by, rc.decided_at, rc.decision_note
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rr.org_id
            WHERE rc.id=? AND rc.org_id=?
            """, (rs, n) -> mapCost(rs), costId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.REPAIR_COST_NOT_FOUND);
        return enrichNames(orgId, rows).get(0);
    }

    private List<RepairCostResponse> enrichNames(String orgId, List<RawCost> rows) {
        if (rows.isEmpty()) return List.of();
        Set<String> userIds = new LinkedHashSet<>();
        for (RawCost r : rows) {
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

    private RawCost mapCost(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new RawCost(
            rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
            rs.getString("equipment_name"), rs.getString("cost_type"), rs.getString("description"),
            rs.getBigDecimal("amount"), rs.getString("declared_by"),
            rs.getTimestamp("declared_at").toInstant(), rs.getString("status"),
            rs.getString("decided_by"),
            rs.getTimestamp("decided_at") == null ? null : rs.getTimestamp("decided_at").toInstant(),
            rs.getString("decision_note"));
    }

    private record IncidentRow(String id, String equipmentId, String equipmentName,
                               String assignedTo, String status, Timestamp startedAt) {}
    private record CreatedCost(String costId, String equipmentName) {}
    private record CostLockRow(String id, String incidentId, String equipmentName,
                               String declaredBy, String status) {}
    private record DecidedCost(String declaredBy, String equipmentName) {}
    private record RawCost(String id, String repairId, String incidentId, String equipmentName,
                           String costType, String description, BigDecimal amount,
                           String declaredBy, Instant declaredAt, String status,
                           String decidedBy, Instant decidedAt, String decisionNote) {}
}
