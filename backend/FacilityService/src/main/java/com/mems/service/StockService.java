package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class StockService {
    private static final Set<String> COMPONENT_TYPES = Set.of(
        "CPU", "RAM", "STORAGE", "GPU", "MAINBOARD", "PSU",
        "MONITOR", "KEYBOARD", "MOUSE", "OTHER");

    private final JdbcTemplate jdbc;

    public StockService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<ComponentResponse> listComponents(String orgId, String status, String type, String query) {
        StringBuilder sql = new StringBuilder("""
            SELECT id, equipment_id, component_type, brand, model, serial_number, status, installed_at
            FROM computer_component WHERE org_id=?
            """);
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (status != null && !status.isBlank()) { sql.append(" AND status=?"); args.add(status); }
        if (type != null && !type.isBlank()) { sql.append(" AND component_type=?"); args.add(type); }
        if (query != null && !query.isBlank()) {
            sql.append(" AND (serial_number LIKE ? OR model LIKE ?)");
            args.add("%" + query.trim() + "%");
            args.add("%" + query.trim() + "%");
        }
        sql.append(" ORDER BY serial_number");
        return jdbc.query(sql.toString(), (rs, n) -> new ComponentResponse(rs.getString("id"),
            rs.getString("equipment_id"), rs.getString("component_type"), rs.getString("brand"),
            rs.getString("model"), rs.getString("serial_number"), rs.getString("status"),
            rs.getTimestamp("installed_at") == null ? null : rs.getTimestamp("installed_at").toInstant()),
            args.toArray());
    }

    @Transactional(readOnly = true)
    public List<StockItemResponse> listItems(String orgId) {
        return jdbc.query("""
            SELECT id, item_code, name, category, brand, model, unit, quantity_on_hand,
                   minimum_quantity, is_active
            FROM stock_item WHERE org_id=? ORDER BY item_code
            """, (rs, n) -> mapItem(rs), orgId);
    }

    @Transactional
    public StockItemResponse createItem(String orgId, StockItemRequest request) {
        Integer duplicates = jdbc.queryForObject(
            "SELECT COUNT(*) FROM stock_item WHERE org_id=? AND item_code=?",
            Integer.class, orgId, request.itemCode().trim());
        if (duplicates != null && duplicates > 0) throw new AppException(ErrorCode.STOCK_ITEM_CODE_DUPLICATE);
        String id = UUID.randomUUID().toString();
        Timestamp now = Timestamp.from(Instant.now());
        try {
            jdbc.update("""
                INSERT INTO stock_item(id, org_id, item_code, name, category, brand, model, unit,
                                       quantity_on_hand, minimum_quantity, is_active, created_at, updated_at)
                VALUES (?,?,?,?,?,?,?,?,0,?,TRUE,?,?)
                """, id, orgId, request.itemCode().trim(), request.name().trim(), trim(request.category()),
                trim(request.brand()), trim(request.model()), request.unit().trim(),
                request.minimumQuantity(), now, now);
        } catch (DuplicateKeyException e) {
            throw new AppException(ErrorCode.STOCK_ITEM_CODE_DUPLICATE);
        }
        return requireItem(orgId, id);
    }

    @Transactional
    public StockItemResponse updateItem(String orgId, String itemId, StockItemRequest request) {
        StockItemResponse existing = requireItem(orgId, itemId);
        if (!existing.itemCode().equals(request.itemCode().trim())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        int updated = jdbc.update("""
            UPDATE stock_item SET name=?, category=?, brand=?, model=?, unit=?,
                                  minimum_quantity=?, updated_at=?
            WHERE id=? AND org_id=?
            """, request.name().trim(), trim(request.category()), trim(request.brand()),
            trim(request.model()), request.unit().trim(), request.minimumQuantity(),
            Timestamp.from(Instant.now()), itemId, orgId);
        if (updated == 0) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
        return requireItem(orgId, itemId);
    }

    @Transactional
    public int importComponents(String orgId, String actorId, List<ImportComponentItem> items) {
        List<String> serials = new ArrayList<>();
        List<String> types = new ArrayList<>();
        for (ImportComponentItem item : items) {
            String serial = item.serialNumber() == null ? "" : item.serialNumber().trim();
            if (serial.isBlank()) throw new AppException(ErrorCode.SERIAL_REQUIRED);
            String type = item.componentType() == null ? "" : item.componentType().trim().toUpperCase(Locale.ROOT);
            if (!COMPONENT_TYPES.contains(type)) throw new AppException(ErrorCode.VALIDATION_ERROR);
            serials.add(serial);
            types.add(type);
        }
        if (new HashSet<>(serials).size() != serials.size()) {
            throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        }
        String placeholders = String.join(",", Collections.nCopies(serials.size(), "?"));
        List<Object> duplicateArgs = new ArrayList<>();
        duplicateArgs.add(orgId);
        duplicateArgs.addAll(serials);
        Integer duplicates = jdbc.queryForObject(
            "SELECT COUNT(*) FROM computer_component WHERE org_id=? AND serial_number IN (" + placeholders + ")",
            Integer.class, duplicateArgs.toArray());
        if (duplicates != null && duplicates > 0) throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        Timestamp now = Timestamp.from(Instant.now());
        for (int i = 0; i < items.size(); i++) {
            String type = types.get(i);
            ImportComponentItem item = items.get(i);
            String id = UUID.randomUUID().toString();
            try {
                jdbc.update("""
                    INSERT INTO computer_component(id, org_id, equipment_id, component_type, brand, model,
                                                   serial_number, status, created_at, updated_at)
                    VALUES (?,?,NULL,?,?,?,?,'IN_STOCK',?,?)
                    """, id, orgId, type, trim(item.brand()), trim(item.model()), serials.get(i), now, now);
            } catch (DuplicateKeyException e) {
                throw new AppException(ErrorCode.SERIAL_DUPLICATE);
            }
            logMovement(orgId, id, null, "IMPORT", 1, null, actorId);
        }
        return items.size();
    }

    @Transactional
    public StockItemResponse importItem(String orgId, String itemId, int quantity,
                                        String note, String actorId) {
        if (quantity <= 0) throw new AppException(ErrorCode.QUANTITY_INVALID);
        requireItemForUpdate(orgId, itemId);
        jdbc.update("""
            UPDATE stock_item SET quantity_on_hand=quantity_on_hand+?, updated_at=?
            WHERE id=? AND org_id=?
            """, quantity, Timestamp.from(Instant.now()), itemId, orgId);
        logMovement(orgId, null, itemId, "IMPORT", quantity, note, actorId);
        return requireItem(orgId, itemId);
    }

    @Transactional(readOnly = true)
    public StockSummaryResponse summary(String orgId) {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        jdbc.query("""
            SELECT status, COUNT(*) AS total FROM computer_component
            WHERE org_id=? GROUP BY status ORDER BY status
            """, rs -> {
                byStatus.put(rs.getString("status"), rs.getLong("total"));
            }, orgId);
        List<StockItemResponse> below = jdbc.query("""
            SELECT id, item_code, name, category, brand, model, unit, quantity_on_hand,
                   minimum_quantity, is_active
            FROM stock_item
            WHERE org_id=? AND is_active=TRUE AND quantity_on_hand < minimum_quantity
            ORDER BY item_code
            """, (rs, n) -> mapItem(rs), orgId);
        return new StockSummaryResponse(byStatus, below);
    }

    @Transactional(readOnly = true)
    public PageResponse<StockMovementResponse> movements(String orgId, String componentId,
                                                         String stockItemId, Instant from, Instant to,
                                                         int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        StringBuilder where = new StringBuilder(" WHERE m.org_id=?");
        List<Object> args = new ArrayList<>(List.of(orgId));
        if (componentId != null && !componentId.isBlank()) {
            where.append(" AND m.component_id=?"); args.add(componentId);
        }
        if (stockItemId != null && !stockItemId.isBlank()) {
            where.append(" AND m.stock_item_id=?"); args.add(stockItemId);
        }
        if (from != null) { where.append(" AND m.created_at>=?"); args.add(Timestamp.from(from)); }
        if (to != null) { where.append(" AND m.created_at<=?"); args.add(Timestamp.from(to)); }
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM stock_movement m" + where,
            Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add(safePage * safeSize);
        List<StockMovementResponse> rows = jdbc.query("""
            SELECT m.id, m.component_id, m.stock_item_id, m.movement_type, m.quantity,
                   m.repair_id, m.stock_issue_request_id, m.note, m.created_by, m.created_at
            FROM stock_movement m
            """ + where + " ORDER BY m.created_at DESC, m.id DESC LIMIT ? OFFSET ?",
            (rs, n) -> new StockMovementResponse(rs.getString("id"), rs.getString("component_id"),
            rs.getString("stock_item_id"), rs.getString("movement_type"), rs.getInt("quantity"),
            rs.getString("repair_id"), rs.getString("stock_issue_request_id"), rs.getString("note"),
            rs.getString("created_by"), rs.getTimestamp("created_at").toInstant()),
            pageArgs.toArray());
        return new PageResponse<>(rows, safePage, safeSize, total == null ? 0 : total);
    }

    private void logMovement(String orgId, String componentId, String stockItemId, String type,
                             int quantity, String note, String actorId) {
        jdbc.update("""
            INSERT INTO stock_movement(id, org_id, component_id, stock_item_id, movement_type,
                                       quantity, note, created_by, created_at)
            VALUES (?,?,?,?,?,?,?,?,?)
            """, UUID.randomUUID().toString(), orgId, componentId, stockItemId, type, quantity,
            trim(note), actorId, Timestamp.from(Instant.now()));
    }

    private StockItemResponse requireItemForUpdate(String orgId, String itemId) {
        List<StockItemResponse> rows = jdbc.query("""
            SELECT id, item_code, name, category, brand, model, unit, quantity_on_hand,
                   minimum_quantity, is_active
            FROM stock_item WHERE id=? AND org_id=? FOR UPDATE
            """, (rs, n) -> mapItem(rs), itemId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
        return rows.get(0);
    }

    private StockItemResponse requireItem(String orgId, String itemId) {
        List<StockItemResponse> rows = jdbc.query("""
            SELECT id, item_code, name, category, brand, model, unit, quantity_on_hand,
                   minimum_quantity, is_active
            FROM stock_item WHERE id=? AND org_id=?
            """, (rs, n) -> mapItem(rs), itemId, orgId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.STOCK_ITEM_NOT_FOUND);
        return rows.get(0);
    }

    private StockItemResponse mapItem(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new StockItemResponse(rs.getString("id"), rs.getString("item_code"),
            rs.getString("name"), rs.getString("category"), rs.getString("brand"),
            rs.getString("model"), rs.getString("unit"), rs.getInt("quantity_on_hand"),
            rs.getInt("minimum_quantity"), rs.getBoolean("is_active"));
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }
}
