package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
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
 * Yêu cầu xuất kho cho sửa chữa, duyệt/từ chối bởi Trưởng phòng CSVC, xuất kho trực tiếp và trả kho.
 */
@Service
public class StockIssueService {
    private final JdbcTemplate jdbc;
    private final RepairWorkflowService repairs;
    private final PeopleFacilityClient people;
    private final IncidentEventLogger eventLog;
    @Nullable
    private final TransactionTemplate tx;

    @Autowired
    public StockIssueService(JdbcTemplate jdbc, RepairWorkflowService repairs,
                             PeopleFacilityClient people, IncidentEventLogger eventLog,
                             @Nullable TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.repairs = repairs;
        this.people = people;
        this.eventLog = eventLog;
        this.tx = tx;
    }

    public StockIssueRequestResponse createIssueRequest(String orgId, String userId,
                                                        CreateStockIssueRequest request) {
        CreatedRequest created = tx != null
            ? tx.execute(status -> createIssueRequestInTx(orgId, userId, request))
            : createIssueRequestInTx(orgId, userId, request);
        if (created == null) {
            throw new IllegalStateException("Failed to create stock issue request");
        }
        people.notifyFacilityHeads(orgId, "FACILITY_STOCK_REQUEST_CREATED",
            "Yêu cầu xuất kho mới chờ duyệt",
            "Có yêu cầu xuất kho cho thiết bị " + created.equipmentName() + " đang chờ Trưởng phòng duyệt.",
            "FACILITY_STOCK_REQUEST", created.requestId());
        return requireIssueRequest(orgId, created.requestId());
    }

    private CreatedRequest createIssueRequestInTx(String orgId, String userId, CreateStockIssueRequest request) {
        List<IncidentSummary> incidents = jdbc.query("""
            SELECT i.id, i.equipment_id, e.name AS equipment_name, i.assigned_to, i.status, i.started_at
            FROM incident_report i
            JOIN equipment e ON e.id=i.equipment_id AND e.org_id=i.org_id
            WHERE i.id=? AND i.org_id=? AND e.deleted_at IS NULL
            """, (rs, n) -> new IncidentSummary(
                rs.getString("id"), rs.getString("equipment_id"), rs.getString("equipment_name"),
                rs.getString("assigned_to"), rs.getString("status"),
                rs.getTimestamp("started_at")),
            request.incidentId(), orgId);
        if (incidents.isEmpty()) throw new AppException(ErrorCode.ISSUE_NOT_FOUND);
        IncidentSummary inc = incidents.get(0);
        if (!Objects.equals(inc.assignedTo(), userId)) {
            throw new AppException(ErrorCode.NOT_ASSIGNED_REPAIRER);
        }
        if (!"assigned".equals(inc.status()) && !"in_progress".equals(inc.status())) {
            throw new AppException(ErrorCode.INVALID_INCIDENT_STATUS);
        }
        Timestamp now = Timestamp.from(Instant.now());
        String repairId = repairs.ensureRepairRecord(orgId, inc.id(), inc.equipmentId(), userId, inc.startedAt());

        Set<String> seenComponents = new HashSet<>();
        List<ValidatedItem> validated = new ArrayList<>();
        for (StockIssueItemInput item : request.items()) {
            boolean hasComp = item.componentId() != null && !item.componentId().isBlank();
            boolean hasStock = item.stockItemId() != null && !item.stockItemId().isBlank();
            if (hasComp == hasStock) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Each request item must specify either componentId or stockItemId");
            }
            if (hasComp) {
                String compId = item.componentId().trim();
                if (!seenComponents.add(compId)) {
                    throw new AppException(ErrorCode.VALIDATION_ERROR, "Duplicate component in request");
                }
                List<String> statuses = jdbc.query(
                    "SELECT status FROM computer_component WHERE id=? AND org_id=?",
                    (rs, n) -> rs.getString("status"), compId, orgId);
                if (statuses.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
                if (!"IN_STOCK".equals(statuses.get(0))) {
                    throw new AppException(ErrorCode.COMPONENT_NOT_IN_STOCK);
                }
                validated.add(new ValidatedItem(compId, null, 1));
            } else {
                String itemId = item.stockItemId().trim();
                int qty = item.quantity() == null ? 0 : item.quantity();
                if (qty <= 0) throw new AppException(ErrorCode.QUANTITY_INVALID);
                List<Boolean> active = jdbc.query(
                    "SELECT is_active FROM stock_item WHERE id=? AND org_id=?",
                    (rs, n) -> rs.getBoolean("is_active"), itemId, orgId);
                if (active.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
                if (!Boolean.TRUE.equals(active.get(0))) {
                    throw new AppException(ErrorCode.VALIDATION_ERROR, "Stock item is inactive");
                }
                validated.add(new ValidatedItem(null, itemId, qty));
            }
        }

        String requestId = UUID.randomUUID().toString();
        jdbc.update("""
            INSERT INTO stock_issue_request(id, org_id, repair_id, requested_by, status, note, created_at, updated_at)
            VALUES (?,?,?,?,'PENDING_APPROVAL',?,?,?)
            """, requestId, orgId, repairId, userId, trim(request.note()), now, now);

        for (ValidatedItem item : validated) {
            jdbc.update("""
                INSERT INTO stock_issue_request_item(id, org_id, request_id, component_id, stock_item_id, quantity)
                VALUES (?,?,?,?,?,?)
                """, UUID.randomUUID().toString(), orgId, requestId, item.componentId(), item.stockItemId(), item.quantity());
        }

        eventLog.log(orgId, inc.id(), "STOCK_REQUESTED", userId,
            Map.of("requestId", requestId, "itemCount", validated.size()));
        return new CreatedRequest(requestId, inc.equipmentName());
    }

    @Transactional(readOnly = true)
    public List<StockIssueRequestResponse> listIssueRequests(String orgId, String viewerUserId, String viewerDeptId,
                                                             boolean isHeadOrOrgWide, String status,
                                                             String incidentId, boolean mineOnly) {
        StringBuilder where = new StringBuilder(" WHERE r.org_id=?");
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (!isHeadOrOrgWide) {
            if (mineOnly || viewerDeptId == null || viewerDeptId.isBlank()) {
                where.append(" AND r.requested_by=?");
                args.add(viewerUserId);
            } else {
                where.append(" AND (e.department_id=? OR r.requested_by=?)");
                args.add(viewerDeptId);
                args.add(viewerUserId);
            }
        } else if (mineOnly) {
            where.append(" AND r.requested_by=?");
            args.add(viewerUserId);
        }
        if (status != null && !status.isBlank()) {
            where.append(" AND r.status=?");
            args.add(status.trim());
        }
        if (incidentId != null && !incidentId.isBlank()) {
            where.append(" AND rr.incident_id=?");
            args.add(incidentId.trim());
        }
        List<RequestHeaderRow> rows = jdbc.query("""
            SELECT r.id, r.repair_id, rr.incident_id, e.name AS equipment_name, e.asset_code,
                   r.requested_by, r.status, r.note, r.decided_by, r.decided_at,
                   r.decision_note, r.created_at
            FROM stock_issue_request r
            JOIN repair_record rr ON rr.id=r.repair_id AND rr.org_id=r.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=r.org_id
            """ + where + " ORDER BY r.created_at DESC",
            (rs, n) -> mapHeader(rs), args.toArray());
        return hydrateRequests(orgId, rows);
    }

    public StockIssueRequestResponse approveIssueRequest(String orgId, String headUserId,
                                                         String requestId, String note) {
        DecisionOutcome outcome = tx != null
            ? tx.execute(status -> approveInTx(orgId, headUserId, requestId, note))
            : approveInTx(orgId, headUserId, requestId, note);
        if (outcome == null) throw new IllegalStateException("Failed to approve request");
        people.notify(orgId, List.of(outcome.requestedBy()), "FACILITY_STOCK_REQUEST_APPROVED",
            "Yêu cầu xuất kho đã được duyệt",
            "Yêu cầu xuất kho cho thiết bị " + outcome.equipmentName() + " đã được Trưởng phòng duyệt.",
            "FACILITY_STOCK_REQUEST", requestId);
        return requireIssueRequest(orgId, requestId);
    }

    private DecisionOutcome approveInTx(String orgId, String headUserId, String requestId, String note) {
        RequestContext ctx = lockPendingRequest(orgId, requestId);
        List<RawRequestItem> items = jdbc.query("""
            SELECT id, component_id, stock_item_id, quantity
            FROM stock_issue_request_item WHERE request_id=? AND org_id=?
            """, (rs, n) -> new RawRequestItem(
                rs.getString("id"), rs.getString("component_id"),
                rs.getString("stock_item_id"), rs.getInt("quantity")),
            requestId, orgId);

        Timestamp now = Timestamp.from(Instant.now());
        for (RawRequestItem item : items) {
            if (item.componentId() != null) {
                List<String> statuses = jdbc.query(
                    "SELECT status FROM computer_component WHERE id=? AND org_id=? FOR UPDATE",
                    (rs, n) -> rs.getString("status"), item.componentId(), orgId);
                if (statuses.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
                if (!"IN_STOCK".equals(statuses.get(0))) {
                    throw new AppException(ErrorCode.COMPONENT_NOT_IN_STOCK);
                }
                jdbc.update("""
                    UPDATE computer_component SET status='ISSUED', updated_at=? WHERE id=? AND org_id=?
                    """, now, item.componentId(), orgId);
                jdbc.update("""
                    INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                               quantity, repair_id, stock_issue_request_id, note, created_by, created_at)
                    VALUES (?,?,?,NULL,'ISSUE_TO_REPAIR',1,?,?,?,?,?)
                    """, UUID.randomUUID().toString(), orgId, item.componentId(), ctx.repairId(),
                    requestId, trim(note), headUserId, now);
            } else {
                List<Integer> qtys = jdbc.query(
                    "SELECT quantity_on_hand FROM stock_item WHERE id=? AND org_id=? FOR UPDATE",
                    (rs, n) -> rs.getInt("quantity_on_hand"), item.stockItemId(), orgId);
                if (qtys.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
                if (qtys.get(0) < item.quantity()) {
                    throw new AppException(ErrorCode.INSUFFICIENT_STOCK);
                }
                jdbc.update("""
                    UPDATE stock_item SET quantity_on_hand=quantity_on_hand-?, updated_at=?
                    WHERE id=? AND org_id=?
                    """, item.quantity(), now, item.stockItemId(), orgId);
                jdbc.update("""
                    INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                               quantity, repair_id, stock_issue_request_id, note, created_by, created_at)
                    VALUES (?,?,NULL,?,'ISSUE_TO_REPAIR',?,?,?,?,?,?)
                    """, UUID.randomUUID().toString(), orgId, item.stockItemId(), item.quantity(),
                    ctx.repairId(), requestId, trim(note), headUserId, now);
            }
        }

        jdbc.update("""
            UPDATE stock_issue_request SET status='APPROVED', decided_by=?, decided_at=?,
                                           decision_note=?, updated_at=?
            WHERE id=? AND org_id=?
            """, headUserId, now, trim(note), now, requestId, orgId);

        eventLog.log(orgId, ctx.incidentId(), "STOCK_ISSUED", headUserId,
            Map.of("requestId", requestId, "itemCount", items.size()));
        return new DecisionOutcome(ctx.requestedBy(), ctx.equipmentName());
    }

    public StockIssueRequestResponse rejectIssueRequest(String orgId, String headUserId,
                                                        String requestId, String note) {
        DecisionOutcome outcome = tx != null
            ? tx.execute(status -> rejectInTx(orgId, headUserId, requestId, note))
            : rejectInTx(orgId, headUserId, requestId, note);
        if (outcome == null) throw new IllegalStateException("Failed to reject request");
        people.notify(orgId, List.of(outcome.requestedBy()), "FACILITY_STOCK_REQUEST_REJECTED",
            "Yêu cầu xuất kho bị từ chối",
            "Yêu cầu xuất kho cho thiết bị " + outcome.equipmentName() + " đã bị từ chối.",
            "FACILITY_STOCK_REQUEST", requestId);
        return requireIssueRequest(orgId, requestId);
    }

    private DecisionOutcome rejectInTx(String orgId, String headUserId, String requestId, String note) {
        RequestContext ctx = lockPendingRequest(orgId, requestId);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE stock_issue_request SET status='REJECTED', decided_by=?, decided_at=?,
                                           decision_note=?, updated_at=?
            WHERE id=? AND org_id=?
            """, headUserId, now, trim(note), now, requestId, orgId);
        eventLog.log(orgId, ctx.incidentId(), "STOCK_REQUEST_REJECTED", headUserId,
            Map.of("requestId", requestId, "note", note == null ? "" : note.trim()));
        return new DecisionOutcome(ctx.requestedBy(), ctx.equipmentName());
    }

    @Transactional
    public StockIssueRequestResponse cancelIssueRequest(String orgId, String userId, String requestId) {
        RequestContext ctx = lockPendingRequest(orgId, requestId);
        if (!Objects.equals(ctx.requestedBy(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Only the requester can cancel this request");
        }
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("""
            UPDATE stock_issue_request SET status='CANCELLED', updated_at=? WHERE id=? AND org_id=?
            """, now, requestId, orgId);
        return requireIssueRequest(orgId, requestId);
    }

    @Transactional
    public StockMovementResponse directIssue(String orgId, String headUserId, DirectStockIssueRequest request) {
        boolean hasComp = request.componentId() != null && !request.componentId().isBlank();
        boolean hasStock = request.stockItemId() != null && !request.stockItemId().isBlank();
        if (hasComp == hasStock) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Specify either componentId or stockItemId");
        }
        String repairId = trim(request.repairId());
        if (repairId != null && !repairId.isBlank()) {
            Integer rrCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM repair_record WHERE id=? AND org_id=?",
                Integer.class, repairId, orgId);
            if (rrCount == null || rrCount == 0) throw new AppException(ErrorCode.REPAIR_NOT_FOUND);
        } else {
            repairId = null;
        }

        String movementId = UUID.randomUUID().toString();
        String movementType = repairId != null ? "ISSUE_TO_REPAIR" : "ADJUSTMENT";
        String note = "Người nhận: " + request.recipient().trim() + " — Mục đích: " + request.purpose().trim();
        if (note.length() > 500) note = note.substring(0, 500);
        Timestamp now = Timestamp.from(Instant.now());

        if (hasComp) {
            String compId = request.componentId().trim();
            List<String> statuses = jdbc.query(
                "SELECT status FROM computer_component WHERE id=? AND org_id=? FOR UPDATE",
                (rs, n) -> rs.getString("status"), compId, orgId);
            if (statuses.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
            if (!"IN_STOCK".equals(statuses.get(0))) throw new AppException(ErrorCode.COMPONENT_NOT_IN_STOCK);
            jdbc.update("UPDATE computer_component SET status='ISSUED', updated_at=? WHERE id=? AND org_id=?",
                now, compId, orgId);
            jdbc.update("""
                INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                           quantity, repair_id, note, created_by, created_at)
                VALUES (?,?,?,NULL,?,1,?,?,?,?)
                """, movementId, orgId, compId, movementType, repairId, note, headUserId, now);
        } else {
            String itemId = request.stockItemId().trim();
            int qty = request.quantity() == null ? 0 : request.quantity();
            if (qty <= 0) throw new AppException(ErrorCode.QUANTITY_INVALID);
            List<Integer> qtys = jdbc.query(
                "SELECT quantity_on_hand FROM stock_item WHERE id=? AND org_id=? FOR UPDATE",
                (rs, n) -> rs.getInt("quantity_on_hand"), itemId, orgId);
            if (qtys.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
            if (qtys.get(0) < qty) throw new AppException(ErrorCode.INSUFFICIENT_STOCK);
            jdbc.update("""
                UPDATE stock_item SET quantity_on_hand=quantity_on_hand-?, updated_at=?
                WHERE id=? AND org_id=?
                """, qty, now, itemId, orgId);
            jdbc.update("""
                INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                           quantity, repair_id, note, created_by, created_at)
                VALUES (?,?,NULL,?,?,?,?,?,?,?)
                """, movementId, orgId, itemId, movementType, qty, repairId, note, headUserId, now);
        }
        return requireMovement(orgId, movementId);
    }

    @Transactional
    public StockMovementResponse returnToStock(String orgId, String headUserId, StockReturnRequest request) {
        boolean hasComp = request.componentId() != null && !request.componentId().isBlank();
        boolean hasStock = request.stockItemId() != null && !request.stockItemId().isBlank();
        if (hasComp == hasStock) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Specify either componentId or stockItemId");
        }
        String repairId = request.repairId().trim();
        Integer rrCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM repair_record WHERE id=? AND org_id=?",
            Integer.class, repairId, orgId);
        if (rrCount == null || rrCount == 0) throw new AppException(ErrorCode.REPAIR_NOT_FOUND);

        String movementId = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        if (hasComp) {
            String compId = request.componentId().trim();
            List<String> statuses = jdbc.query(
                "SELECT status FROM computer_component WHERE id=? AND org_id=? FOR UPDATE",
                (rs, n) -> rs.getString("status"), compId, orgId);
            if (statuses.isEmpty()) throw new AppException(ErrorCode.COMPONENT_NOT_FOUND);
            if (!"ISSUED".equals(statuses.get(0))) {
                throw new AppException(ErrorCode.COMPONENT_NOT_ISSUED_FOR_REPAIR);
            }
            Integer issuedHere = jdbc.queryForObject("""
                SELECT COUNT(*) FROM stock_movement
                WHERE org_id=? AND component_id=? AND repair_id=? AND movement_type='ISSUE_TO_REPAIR'
                """, Integer.class, orgId, compId, repairId);
            if (issuedHere == null || issuedHere == 0) {
                throw new AppException(ErrorCode.COMPONENT_NOT_ISSUED_FOR_REPAIR);
            }
            jdbc.update("UPDATE computer_component SET status='IN_STOCK', updated_at=? WHERE id=? AND org_id=?",
                now, compId, orgId);
            jdbc.update("""
                INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                           quantity, repair_id, note, created_by, created_at)
                VALUES (?,?,?,NULL,'RETURN_TO_STOCK',1,?,?,?,?)
                """, movementId, orgId, compId, repairId, trim(request.note()), headUserId, now);
        } else {
            String itemId = request.stockItemId().trim();
            int qty = request.quantity() == null ? 0 : request.quantity();
            if (qty <= 0) throw new AppException(ErrorCode.QUANTITY_INVALID);
            List<Integer> qtys = jdbc.query(
                "SELECT quantity_on_hand FROM stock_item WHERE id=? AND org_id=? FOR UPDATE",
                (rs, n) -> rs.getInt("quantity_on_hand"), itemId, orgId);
            if (qtys.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
            int remaining = repairs.issuedStockItemBalances(orgId, repairId).stream()
                .filter(b -> Objects.equals(b.stockItemId(), itemId))
                .mapToInt(IssuedStockItemBalance::remainingQuantity)
                .findFirst().orElse(0);
            if (qty > remaining) {
                throw new AppException(ErrorCode.INSUFFICIENT_STOCK,
                    "Return quantity exceeds remaining issued quantity");
            }
            jdbc.update("""
                UPDATE stock_item SET quantity_on_hand=quantity_on_hand+?, updated_at=?
                WHERE id=? AND org_id=?
                """, qty, now, itemId, orgId);
            jdbc.update("""
                INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                           quantity, repair_id, note, created_by, created_at)
                VALUES (?,?,NULL,?,'RETURN_TO_STOCK',?,?,?,?,?)
                """, movementId, orgId, itemId, qty, repairId, trim(request.note()), headUserId, now);
        }
        return requireMovement(orgId, movementId);
    }

    @Transactional(readOnly = true)
    public StockIssueRequestResponse requireIssueRequest(String orgId, String requestId) {
        List<RequestHeaderRow> rows = jdbc.query("""
            SELECT r.id, r.repair_id, rr.incident_id, e.name AS equipment_name, e.asset_code,
                   r.requested_by, r.status, r.note, r.decided_by, r.decided_at,
                   r.decision_note, r.created_at
            FROM stock_issue_request r
            JOIN repair_record rr ON rr.id=r.repair_id AND rr.org_id=r.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=r.org_id
            WHERE r.id=? AND r.org_id=?
            """, (rs, n) -> mapHeader(rs), requestId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.STOCK_ISSUE_REQUEST_NOT_FOUND);
        return hydrateRequests(orgId, rows).get(0);
    }

    private RequestContext lockPendingRequest(String orgId, String requestId) {
        List<RequestContext> rows = jdbc.query("""
            SELECT r.id, r.repair_id, rr.incident_id, e.name AS equipment_name, r.requested_by, r.status
            FROM stock_issue_request r
            JOIN repair_record rr ON rr.id=r.repair_id AND rr.org_id=r.org_id
            JOIN equipment e ON e.id=rr.equipment_id AND e.org_id=r.org_id
            WHERE r.id=? AND r.org_id=? FOR UPDATE
            """, (rs, n) -> new RequestContext(
                rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
                rs.getString("equipment_name"), rs.getString("requested_by"), rs.getString("status")),
            requestId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.STOCK_ISSUE_REQUEST_NOT_FOUND);
        RequestContext ctx = rows.get(0);
        if (!"PENDING_APPROVAL".equals(ctx.status())) {
            throw new AppException(ErrorCode.INVALID_STOCK_REQUEST_STATUS);
        }
        return ctx;
    }

    private List<StockIssueRequestResponse> hydrateRequests(String orgId, List<RequestHeaderRow> headers) {
        if (headers.isEmpty()) return List.of();
        Set<String> userIds = new LinkedHashSet<>();
        List<String> reqIds = new ArrayList<>();
        for (RequestHeaderRow h : headers) {
            reqIds.add(h.id());
            if (h.requestedBy() != null) userIds.add(h.requestedBy());
            if (h.decidedBy() != null) userIds.add(h.decidedBy());
        }
        Map<String, String> names = people.userNames(orgId, userIds);

        String placeholders = String.join(",", Collections.nCopies(reqIds.size(), "?"));
        List<Object> itemArgs = new ArrayList<>();
        itemArgs.add(orgId);
        itemArgs.addAll(reqIds);
        Map<String, List<StockIssueRequestItemResponse>> itemsByReq = new LinkedHashMap<>();
        jdbc.query("""
            SELECT ri.id, ri.request_id, ri.component_id, cc.component_type, cc.serial_number,
                   cc.brand AS comp_brand, cc.model AS comp_model,
                   ri.stock_item_id, si.item_code, si.name AS item_name, si.unit, ri.quantity
            FROM stock_issue_request_item ri
            LEFT JOIN computer_component cc ON cc.id=ri.component_id AND cc.org_id=ri.org_id
            LEFT JOIN stock_item si ON si.id=ri.stock_item_id AND si.org_id=ri.org_id
            WHERE ri.org_id=? AND ri.request_id IN (""" + placeholders + ") ORDER BY ri.id",
            rs -> {
                String reqId = rs.getString("request_id");
                itemsByReq.computeIfAbsent(reqId, k -> new ArrayList<>())
                    .add(new StockIssueRequestItemResponse(
                        rs.getString("id"), rs.getString("component_id"),
                        rs.getString("component_type"), rs.getString("serial_number"),
                        rs.getString("comp_brand"), rs.getString("comp_model"),
                        rs.getString("stock_item_id"), rs.getString("item_code"),
                        rs.getString("item_name"), rs.getString("unit"), rs.getInt("quantity")));
            }, itemArgs.toArray());

        return headers.stream().map(h -> new StockIssueRequestResponse(
            h.id(), h.repairId(), h.incidentId(), h.equipmentName(), h.assetCode(),
            h.requestedBy(), names.getOrDefault(h.requestedBy(), h.requestedBy()),
            h.status(), h.note(), h.decidedBy(),
            h.decidedBy() == null ? null : names.getOrDefault(h.decidedBy(), h.decidedBy()),
            h.decidedAt(), h.decisionNote(), h.createdAt(),
            itemsByReq.getOrDefault(h.id(), List.of()))).toList();
    }

    private StockMovementResponse requireMovement(String orgId, String movementId) {
        return jdbc.queryForObject("""
            SELECT id, component_id, stock_item_id, movement_type, quantity,
                   repair_id, stock_issue_request_id, note, created_by, created_at
            FROM stock_movement WHERE id=? AND org_id=?
            """, (rs, n) -> new StockMovementResponse(
                rs.getString("id"), rs.getString("component_id"), rs.getString("stock_item_id"),
                rs.getString("movement_type"), rs.getInt("quantity"), rs.getString("repair_id"),
                rs.getString("stock_issue_request_id"), rs.getString("note"),
                rs.getString("created_by"), rs.getTimestamp("created_at").toInstant()),
            movementId, orgId);
    }

    private RequestHeaderRow mapHeader(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new RequestHeaderRow(
            rs.getString("id"), rs.getString("repair_id"), rs.getString("incident_id"),
            rs.getString("equipment_name"), rs.getString("asset_code"), rs.getString("requested_by"),
            rs.getString("status"), rs.getString("note"), rs.getString("decided_by"),
            rs.getTimestamp("decided_at") == null ? null : rs.getTimestamp("decided_at").toInstant(),
            rs.getString("decision_note"), rs.getTimestamp("created_at").toInstant());
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }

    private record IncidentSummary(String id, String equipmentId, String equipmentName,
                                   String assignedTo, String status, Timestamp startedAt) {}
    private record ValidatedItem(String componentId, String stockItemId, int quantity) {}
    private record CreatedRequest(String requestId, String equipmentName) {}
    private record DecisionOutcome(String requestedBy, String equipmentName) {}
    private record RequestContext(String id, String repairId, String incidentId,
                                  String equipmentName, String requestedBy, String status) {}
    private record RawRequestItem(String id, String componentId, String stockItemId, int quantity) {}
    private record RequestHeaderRow(String id, String repairId, String incidentId, String equipmentName,
                                    String assetCode, String requestedBy, String status, String note,
                                    String decidedBy, Instant decidedAt, String decisionNote, Instant createdAt) {}
}
