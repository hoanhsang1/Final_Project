package com.mems.service;

import com.mems.dto.*;
import com.mems.dto.ApprovedCostReportResponse.DepartmentCostStat;
import com.mems.dto.ApprovedCostReportResponse.MonthlyCostStat;
import com.mems.dto.ComponentStockReportResponse.NonSerialStockStat;
import com.mems.dto.ComponentStockReportResponse.ReplacedComponentStat;
import com.mems.dto.FacilityReportOverviewResponse.MonthlyCountStat;
import com.mems.dto.FacilityReportOverviewResponse.RoomIncidentStat;
import com.mems.security.PeopleFacilityClient;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Báo cáo thống kê phòng máy, sự cố, sửa chữa, kho linh kiện/phụ kiện và chi phí (10 nhóm mục 9 đặc tả).
 */
@Service
public class FacilityReportService {
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneOffset.UTC);

    private final JdbcTemplate jdbc;
    private final PeopleFacilityClient people;

    public FacilityReportService(JdbcTemplate jdbc, PeopleFacilityClient people) {
        this.jdbc = jdbc;
        this.people = people;
    }

    @Transactional(readOnly = true)
    public FacilityReportOverviewResponse overview(String orgId, String departmentId, Instant from, Instant to) {
        StringBuilder eqWhere = new StringBuilder(" WHERE e.org_id=? AND e.deleted_at IS NULL AND LOWER(e.equipment_type)='computer'");
        List<Object> eqArgs = new ArrayList<>(List.of(orgId));
        if (departmentId != null && !departmentId.isBlank()) {
            eqWhere.append(" AND e.department_id=?");
            eqArgs.add(departmentId.trim());
        }

        Map<String, Long> eqByStatus = new LinkedHashMap<>();
        jdbc.query("SELECT e.status, COUNT(*) AS cnt FROM equipment e" + eqWhere + " GROUP BY e.status",
            rs -> { eqByStatus.put(rs.getString("status"), rs.getLong("cnt")); }, eqArgs.toArray());
        long totalComputers = eqByStatus.values().stream().mapToLong(Long::longValue).sum();

        StringBuilder incWhere = new StringBuilder(" WHERE i.org_id=? AND e.deleted_at IS NULL");
        List<Object> incArgs = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(incWhere, incArgs, "e.department_id", "i.created_at", departmentId, from, to);

        List<IncidentStatRow> incRows = jdbc.query("""
            SELECT i.id, i.status, e.room_id, COALESCE(c.name, 'Chưa gán phòng') AS room_name,
                   i.created_at, i.assigned_at, i.started_at, i.resolved_at,
                   COALESCE(i.escalation_level, 0) AS escalation_level,
                   (SELECT COUNT(*) FROM incident_event_log l
                     WHERE l.incident_id=i.id AND l.org_id=i.org_id
                       AND l.event_type IN ('AUTO_ASSIGN_FAILED','NO_ELIGIBLE_REPAIRER')) AS failed_auto_cnt
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            """ + incWhere, (rs, n) -> new IncidentStatRow(
                rs.getString("id"), rs.getString("status"), rs.getString("room_id"), rs.getString("room_name"),
                toInstant(rs.getTimestamp("created_at")), toInstant(rs.getTimestamp("assigned_at")),
                toInstant(rs.getTimestamp("started_at")), toInstant(rs.getTimestamp("resolved_at")),
                rs.getInt("escalation_level"), rs.getInt("failed_auto_cnt")),
            incArgs.toArray());

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (String st : List.of("open", "assigned", "in_progress", "resolved", "unresolved")) {
            byStatus.put(st, 0L);
        }
        Map<String, RoomIncidentStat> byRoom = new LinkedHashMap<>();
        Map<String, Long> byMonth = new TreeMap<>();
        long escalatedCount = 0;
        long autoFailedCount = 0;

        long sumRepToAssign = 0, cntRepToAssign = 0;
        long sumAssignToStart = 0, cntAssignToStart = 0;
        long sumStartToResolve = 0, cntStartToResolve = 0;

        for (IncidentStatRow r : incRows) {
            byStatus.merge(r.status(), 1L, Long::sum);
            String rKey = r.roomId() == null ? "__none__" : r.roomId();
            RoomIncidentStat curRoom = byRoom.get(rKey);
            byRoom.put(rKey, new RoomIncidentStat(r.roomId(), r.roomName(), (curRoom == null ? 0 : curRoom.count()) + 1));
            if (r.createdAt() != null) {
                byMonth.merge(MONTH_FMT.format(r.createdAt()), 1L, Long::sum);
            }
            if (r.escalationLevel() > 0) escalatedCount++;
            if (r.failedAutoCount() > 0 || ("open".equals(r.status()) && r.assignedAt() == null)) {
                autoFailedCount++;
            }
            if (r.createdAt() != null && r.assignedAt() != null && !r.assignedAt().isBefore(r.createdAt())) {
                sumRepToAssign += Duration.between(r.createdAt(), r.assignedAt()).toMinutes();
                cntRepToAssign++;
            }
            if (r.assignedAt() != null && r.startedAt() != null && !r.startedAt().isBefore(r.assignedAt())) {
                sumAssignToStart += Duration.between(r.assignedAt(), r.startedAt()).toMinutes();
                cntAssignToStart++;
            }
            if (r.startedAt() != null && r.resolvedAt() != null && !r.resolvedAt().isBefore(r.startedAt())) {
                sumStartToResolve += Duration.between(r.startedAt(), r.resolvedAt()).toMinutes();
                cntStartToResolve++;
            }
        }

        List<RoomIncidentStat> roomStats = byRoom.values().stream()
            .sorted(Comparator.comparingLong(RoomIncidentStat::count).reversed())
            .toList();
        List<MonthlyCountStat> monthStats = byMonth.entrySet().stream()
            .map(e -> new MonthlyCountStat(e.getKey(), e.getValue())).toList();

        // Yêu cầu xuất kho theo trạng thái duyệt
        StringBuilder reqWhere = new StringBuilder(" WHERE r.org_id=?");
        List<Object> reqArgs = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(reqWhere, reqArgs, "e.department_id", "r.created_at", departmentId, from, to);
        Map<String, Long> reqByStatus = new LinkedHashMap<>();
        for (String st : List.of("PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED")) {
            reqByStatus.put(st, 0L);
        }
        jdbc.query("""
            SELECT r.status, COUNT(*) AS cnt
            FROM stock_issue_request r
            JOIN repair_record rr ON rr.id=r.repair_id AND rr.org_id=r.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=r.org_id
            """ + reqWhere + " GROUP BY r.status",
            rs -> { reqByStatus.put(rs.getString("status"), rs.getLong("cnt")); }, reqArgs.toArray());

        // Tổng chi phí đã duyệt
        StringBuilder costWhere = new StringBuilder(" WHERE rc.org_id=? AND rc.status='APPROVED'");
        List<Object> costArgs = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(costWhere, costArgs, "e.department_id", "rc.declared_at", departmentId, from, to);
        BigDecimal totalCost = jdbc.queryForObject("""
            SELECT COALESCE(SUM(rc.amount), 0)
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rc.org_id
            """ + costWhere, BigDecimal.class, costArgs.toArray());

        return new FacilityReportOverviewResponse(
            totalComputers,
            eqByStatus.getOrDefault("in_use", 0L),
            eqByStatus.getOrDefault("broken", 0L),
            eqByStatus.getOrDefault("out_of_service", 0L),
            eqByStatus.getOrDefault("maintenance", 0L),
            byStatus,
            roomStats,
            monthStats,
            avg(sumRepToAssign, cntRepToAssign),
            avg(sumAssignToStart, cntAssignToStart),
            avg(sumStartToResolve, cntStartToResolve),
            escalatedCount,
            autoFailedCount,
            reqByStatus,
            totalCost == null ? BigDecimal.ZERO : totalCost);
    }

    @Transactional(readOnly = true)
    public PageResponse<ComputerIncidentReportRow> computerReport(
            String orgId, String departmentId, Instant from, Instant to,
            String mode, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        boolean outOfServiceOnly = "out_of_service".equalsIgnoreCase(mode);

        StringBuilder incJoinCond = new StringBuilder(" ON i.equipment_id=e.id AND i.org_id=e.org_id");
        List<Object> args = new ArrayList<>();
        if (from != null) { incJoinCond.append(" AND i.created_at>=?"); args.add(Timestamp.from(from)); }
        if (to != null) { incJoinCond.append(" AND i.created_at<=?"); args.add(Timestamp.from(to)); }

        StringBuilder where = new StringBuilder(" WHERE e.org_id=? AND e.deleted_at IS NULL AND LOWER(e.equipment_type)='computer'");
        args.add(orgId);
        if (departmentId != null && !departmentId.isBlank()) {
            where.append(" AND e.department_id=?");
            args.add(departmentId.trim());
        }
        if (outOfServiceOnly) {
            where.append(" AND e.status='out_of_service'");
        }

        // Count query chỉ phụ thuộc where (không có incJoinCond args)
        List<Object> countArgs = new ArrayList<>(List.of(orgId));
        if (departmentId != null && !departmentId.isBlank()) countArgs.add(departmentId.trim());
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM equipment e" + where, Long.class, countArgs.toArray());

        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);

        String orderBy = outOfServiceOnly
            ? " ORDER BY e.updated_at DESC, e.asset_code ASC"
            : " ORDER BY incident_count DESC, e.asset_code ASC";

        List<ComputerIncidentReportRow> rows = jdbc.query("""
            SELECT e.id, e.asset_code, e.serial_number, e.name, e.room_id, c.name AS room_name,
                   e.department_id, e.status, COUNT(i.id) AS incident_count,
                   (SELECT rr.unrepairable_reason FROM repair_record rr
                     WHERE rr.equipment_id=e.id AND rr.org_id=e.org_id AND rr.result='UNREPAIRABLE'
                     ORDER BY COALESCE(rr.finished_at, rr.updated_at) DESC LIMIT 1) AS unrepairable_reason,
                   e.updated_at
            FROM equipment e
            LEFT JOIN classroom c ON c.id=e.room_id AND c.org_id=e.org_id
            LEFT JOIN incident_report i""" + incJoinCond + where + """
             GROUP BY e.id, e.asset_code, e.serial_number, e.name, e.room_id, c.name,
                      e.department_id, e.status, e.updated_at
            """ + orderBy + " LIMIT ? OFFSET ?",
            (rs, n) -> new ComputerIncidentReportRow(
                rs.getString("id"), rs.getString("asset_code"), rs.getString("serial_number"),
                rs.getString("name"), rs.getString("room_id"), rs.getString("room_name"),
                rs.getString("department_id"), rs.getString("status"), rs.getLong("incident_count"),
                rs.getString("unrepairable_reason"), toInstant(rs.getTimestamp("updated_at"))),
            pageArgs.toArray());

        return new PageResponse<>(rows, safePage, safeSize, total == null ? 0 : total);
    }

    @Transactional(readOnly = true)
    public ComponentStockReportResponse componentStockReport(String orgId, String departmentId, Instant from, Instant to) {
        StringBuilder repWhere = new StringBuilder(" WHERE r.org_id=?");
        List<Object> repArgs = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(repWhere, repArgs, "e.department_id", "r.created_at", departmentId, from, to);

        List<ReplacedComponentStat> mostReplaced = jdbc.query("""
            SELECT oc.component_type, COALESCE(oc.brand, '') AS brand, COALESCE(oc.model, '') AS model,
                   COUNT(*) AS cnt
            FROM repair_replacement r
            JOIN computer_component oc ON oc.id=r.old_component_id AND oc.org_id=r.org_id
            JOIN equipment e ON e.id=r.equipment_id AND e.org_id=r.org_id
            """ + repWhere + """
             GROUP BY oc.component_type, COALESCE(oc.brand, ''), COALESCE(oc.model, '')
             ORDER BY cnt DESC, oc.component_type ASC
             LIMIT 20
            """, (rs, n) -> new ReplacedComponentStat(
                rs.getString("component_type"), rs.getString("brand"),
                rs.getString("model"), rs.getLong("cnt")),
            repArgs.toArray());

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (String st : List.of("IN_USE", "IN_STOCK", "ISSUED", "FAULTY_STOCK", "WARRANTY", "SCRAPPED")) {
            byStatus.put(st, 0L);
        }
        jdbc.query("SELECT status, COUNT(*) AS cnt FROM computer_component WHERE org_id=? GROUP BY status",
            rs -> { byStatus.put(rs.getString("status"), rs.getLong("cnt")); }, orgId);

        StringBuilder moveJoin = new StringBuilder(" ON m.stock_item_id=si.id AND m.org_id=si.org_id");
        List<Object> itemArgs = new ArrayList<>();
        if (from != null) { moveJoin.append(" AND m.created_at>=?"); itemArgs.add(Timestamp.from(from)); }
        if (to != null) { moveJoin.append(" AND m.created_at<=?"); itemArgs.add(Timestamp.from(to)); }
        itemArgs.add(orgId);

        List<NonSerialStockStat> nonSerial = jdbc.query("""
            SELECT si.id, si.item_code, si.name, si.unit, si.quantity_on_hand, si.minimum_quantity,
                   COALESCE(SUM(CASE WHEN m.movement_type='ISSUE_TO_REPAIR' THEN m.quantity ELSE 0 END), 0) AS issued_qty,
                   COALESCE(SUM(CASE WHEN m.movement_type='CONSUME' THEN m.quantity ELSE 0 END), 0) AS consumed_qty
            FROM stock_item si
            LEFT JOIN stock_movement m""" + moveJoin + """
            WHERE si.org_id=? AND si.is_active=TRUE
            GROUP BY si.id, si.item_code, si.name, si.unit, si.quantity_on_hand, si.minimum_quantity
            ORDER BY si.item_code ASC
            """, (rs, n) -> {
                int qty = rs.getInt("quantity_on_hand");
                int min = rs.getInt("minimum_quantity");
                return new NonSerialStockStat(
                    rs.getString("id"), rs.getString("item_code"), rs.getString("name"),
                    rs.getString("unit"), qty, min, qty < min,
                    rs.getLong("issued_qty"), rs.getLong("consumed_qty"));
            }, itemArgs.toArray());

        return new ComponentStockReportResponse(mostReplaced, byStatus, nonSerial);
    }

    @Transactional(readOnly = true)
    public ApprovedCostReportResponse costReport(
            String orgId, String departmentId, Instant from, Instant to, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        StringBuilder where = new StringBuilder(" WHERE rc.org_id=? AND rc.status='APPROVED'");
        List<Object> args = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(where, args, "e.department_id", "rc.declared_at", departmentId, from, to);

        String fromJoin = """
            FROM repair_cost rc
            JOIN repair_record rr ON rr.id=rc.repair_id AND rr.org_id=rc.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=rc.org_id
            """;

        List<CostAggRow> allApproved = jdbc.query("""
            SELECT rc.id, rc.repair_id, rr.incident_id, e.name AS equipment_name,
                   e.department_id, rc.cost_type, rc.description, rc.amount,
                   rc.declared_by, rc.declared_at, rc.status, rc.decided_by, rc.decided_at, rc.decision_note
            """ + fromJoin + where + " ORDER BY rc.declared_at DESC",
            (rs, n) -> new CostAggRow(
                rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
                rs.getString("equipment_name"), rs.getString("department_id"),
                rs.getString("cost_type"), rs.getString("description"), rs.getBigDecimal("amount"),
                rs.getString("declared_by"), toInstant(rs.getTimestamp("declared_at")),
                rs.getString("status"), rs.getString("decided_by"),
                toInstant(rs.getTimestamp("decided_at")), rs.getString("decision_note")),
            args.toArray());

        BigDecimal totalAmount = BigDecimal.ZERO;
        Map<String, BigDecimal> monthSums = new TreeMap<>();
        Map<String, Long> monthCounts = new TreeMap<>();
        Map<String, BigDecimal> deptSums = new LinkedHashMap<>();
        Map<String, Long> deptCounts = new LinkedHashMap<>();

        for (CostAggRow r : allApproved) {
            totalAmount = totalAmount.add(r.amount());
            if (r.declaredAt() != null) {
                String m = MONTH_FMT.format(r.declaredAt());
                monthSums.merge(m, r.amount(), BigDecimal::add);
                monthCounts.merge(m, 1L, Long::sum);
            }
            String dept = r.departmentId() == null ? "—" : r.departmentId();
            deptSums.merge(dept, r.amount(), BigDecimal::add);
            deptCounts.merge(dept, 1L, Long::sum);
        }

        List<MonthlyCostStat> byMonth = monthSums.entrySet().stream()
            .map(e -> new MonthlyCostStat(e.getKey(), e.getValue(), monthCounts.getOrDefault(e.getKey(), 0L)))
            .toList();
        List<DepartmentCostStat> byDepartment = deptSums.entrySet().stream()
            .map(e -> new DepartmentCostStat(e.getKey(), e.getValue(), deptCounts.getOrDefault(e.getKey(), 0L)))
            .sorted(Comparator.comparing(DepartmentCostStat::totalAmount).reversed())
            .toList();

        Long total = jdbc.queryForObject("SELECT COUNT(*) " + fromJoin + where, Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);

        List<CostAggRow> pagedRaw = jdbc.query("""
            SELECT rc.id, rc.repair_id, rr.incident_id, e.name AS equipment_name,
                   e.department_id, rc.cost_type, rc.description, rc.amount,
                   rc.declared_by, rc.declared_at, rc.status, rc.decided_by, rc.decided_at, rc.decision_note
            """ + fromJoin + where + " ORDER BY rc.declared_at DESC LIMIT ? OFFSET ?",
            (rs, n) -> new CostAggRow(
                rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
                rs.getString("equipment_name"), rs.getString("department_id"),
                rs.getString("cost_type"), rs.getString("description"), rs.getBigDecimal("amount"),
                rs.getString("declared_by"), toInstant(rs.getTimestamp("declared_at")),
                rs.getString("status"), rs.getString("decided_by"),
                toInstant(rs.getTimestamp("decided_at")), rs.getString("decision_note")),
            pageArgs.toArray());

        Set<String> userIds = new LinkedHashSet<>();
        for (CostAggRow r : pagedRaw) {
            if (r.declaredBy() != null) userIds.add(r.declaredBy());
            if (r.decidedBy() != null) userIds.add(r.decidedBy());
        }
        Map<String, String> names = people.userNames(orgId, userIds);
        List<RepairCostResponse> items = pagedRaw.stream().map(r -> new RepairCostResponse(
            r.id(), r.repairId(), r.incidentId(), r.equipmentName(), r.costType(), r.description(),
            r.amount(), r.declaredBy(), names.getOrDefault(r.declaredBy(), r.declaredBy()),
            r.declaredAt(), r.status(), r.decidedBy(),
            r.decidedBy() == null ? null : names.getOrDefault(r.decidedBy(), r.decidedBy()),
            r.decidedAt(), r.decisionNote())).toList();

        return new ApprovedCostReportResponse(totalAmount, byMonth, byDepartment,
            new PageResponse<>(items, safePage, safeSize, total == null ? 0 : total));
    }

    @Transactional(readOnly = true)
    public PageResponse<RepairerPerformanceRow> repairerReport(
            String orgId, String departmentId, Instant from, Instant to, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        StringBuilder where = new StringBuilder(" WHERE i.org_id=? AND i.assigned_to IS NOT NULL AND e.deleted_at IS NULL");
        List<Object> args = new ArrayList<>(List.of(orgId));
        appendDeptAndRange(where, args, "e.department_id", "i.assigned_at", departmentId, from, to);

        List<RepairerIncRow> rows = jdbc.query("""
            SELECT i.assigned_to, i.status, i.started_at, i.resolved_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            """ + where, (rs, n) -> new RepairerIncRow(
                rs.getString("assigned_to"), rs.getString("status"),
                toInstant(rs.getTimestamp("started_at")), toInstant(rs.getTimestamp("resolved_at"))),
            args.toArray());

        Map<String, RepairerAcc> accMap = new LinkedHashMap<>();
        for (RepairerIncRow r : rows) {
            RepairerAcc acc = accMap.computeIfAbsent(r.assignedTo(), k -> new RepairerAcc());
            switch (r.status()) {
                case "assigned" -> acc.assigned++;
                case "in_progress" -> acc.inProgress++;
                case "resolved" -> {
                    acc.completed++;
                    if (r.startedAt() != null && r.resolvedAt() != null && !r.resolvedAt().isBefore(r.startedAt())) {
                        acc.resolveMinutesSum += Duration.between(r.startedAt(), r.resolvedAt()).toMinutes();
                        acc.resolveMinutesCount++;
                    }
                }
                case "unresolved" -> acc.unrepairable++;
                default -> {}
            }
        }

        List<String> allRepairerIds = new ArrayList<>(accMap.keySet());
        Map<String, String> names = people.userNames(orgId, allRepairerIds);
        List<RepairerPerformanceRow> sorted = accMap.entrySet().stream()
            .map(e -> {
                RepairerAcc a = e.getValue();
                String uid = e.getKey();
                return new RepairerPerformanceRow(uid, names.getOrDefault(uid, uid),
                    a.assigned, a.inProgress, a.completed, a.unrepairable,
                    avg(a.resolveMinutesSum, a.resolveMinutesCount));
            })
            .sorted(Comparator.comparingLong((RepairerPerformanceRow r) ->
                r.completedCount() + r.inProgressCount() + r.assignedCount() + r.unrepairableCount()).reversed())
            .toList();

        int fromIdx = Math.min(safePage * safeSize, sorted.size());
        int toIdx = Math.min(fromIdx + safeSize, sorted.size());
        return new PageResponse<>(sorted.subList(fromIdx, toIdx), safePage, safeSize, sorted.size());
    }

    private void appendDeptAndRange(StringBuilder where, List<Object> args,
                                    String deptCol, String timeCol,
                                    String departmentId, Instant from, Instant to) {
        if (departmentId != null && !departmentId.isBlank()) {
            where.append(" AND ").append(deptCol).append("=?");
            args.add(departmentId.trim());
        }
        if (from != null) {
            where.append(" AND ").append(timeCol).append(">=?");
            args.add(Timestamp.from(from));
        }
        if (to != null) {
            where.append(" AND ").append(timeCol).append("<=?");
            args.add(Timestamp.from(to));
        }
    }

    private Double avg(long sum, long count) {
        return count == 0 ? null : Math.round((sum * 10.0) / count) / 10.0;
    }

    private Instant toInstant(Timestamp ts) {
        return ts == null ? null : ts.toInstant();
    }

    private record IncidentStatRow(String id, String status, String roomId, String roomName,
                                   Instant createdAt, Instant assignedAt, Instant startedAt,
                                   Instant resolvedAt, int escalationLevel, int failedAutoCount) {}
    private record CostAggRow(String id, String repairId, String incidentId, String equipmentName,
                              String departmentId, String costType, String description, BigDecimal amount,
                              String declaredBy, Instant declaredAt, String status, String decidedBy,
                              Instant decidedAt, String decisionNote) {}
    private record RepairerIncRow(String assignedTo, String status, Instant startedAt, Instant resolvedAt) {}
    private static class RepairerAcc {
        long assigned, inProgress, completed, unrepairable, resolveMinutesSum, resolveMinutesCount;
    }
}
