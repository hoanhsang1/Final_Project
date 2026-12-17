package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@JdbcTest
class FacilityStockServiceTest {
    @Autowired
    private JdbcTemplate jdbc;

    private StockService service;

    @BeforeEach
    void setUp() {
        service = new StockService(jdbc);
    }

    private ImportComponentItem item(String serial) {
        return new ImportComponentItem("RAM", "Kingston", "Fury", serial);
    }

    @Test
    @DisplayName("Nhập linh kiện serial tạo IN_STOCK và movement IMPORT")
    void importComponentsCreatesStockAndMovements() {
        int created = service.importComponents("org-1", "admin-1",
            List.of(item("SN-R1"), item("SN-R2")));

        assertThat(created).isEqualTo(2);
        assertThat(jdbc.queryForObject("""
            SELECT COUNT(*) FROM computer_component
            WHERE org_id='org-1' AND status='IN_STOCK'
            """, Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForObject("""
            SELECT COUNT(*) FROM stock_movement
            WHERE org_id='org-1' AND movement_type='IMPORT'
            """, Integer.class)).isEqualTo(2);
    }

    @Test
    @DisplayName("Trùng serial trong cùng lần nhập bị từ chối, không ghi gì")
    void duplicateSerialInImportWritesNothing() {
        assertThatThrownBy(() -> service.importComponents("org-1", "admin-1",
            List.of(item("SN-R1"), item("SN-R1"))))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("SERIAL_DUPLICATE"));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM computer_component",
            Integer.class)).isZero();
    }

    @Test
    @DisplayName("Loại linh kiện sai giữa lô không ghi bản ghi nào")
    void invalidTypeMidBatchWritesNothing() {
        assertThatThrownBy(() -> service.importComponents("org-1", "admin-1", List.of(
            item("SN-R1"), new ImportComponentItem("RAMX", null, null, "SN-R2"))))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("VALIDATION_ERROR"));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM computer_component",
            Integer.class)).isZero();
    }

    @Test
    @DisplayName("Cập nhật không được đổi mã mặt hàng")
    void updateItemRejectsItemCodeChange() {
        StockItemResponse item = service.createItem("org-1", new StockItemRequest(
            "ACC-001", "Chuột quang", "Phụ kiện", null, null, "cái", 0));

        assertThatThrownBy(() -> service.updateItem("org-1", item.id(), new StockItemRequest(
            "ACC-002", "Chuột quang", "Phụ kiện", null, null, "cái", 0)))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("Nhập phụ kiện tăng tồn và ghi movement")
    void importItemIncreasesQuantity() {
        StockItemResponse item = service.createItem("org-1", new StockItemRequest(
            "ACC-001", "Chuột quang", "Phụ kiện", "Logitech", "M100", "cái", 5));

        StockItemResponse updated = service.importItem("org-1", item.id(), 10, "Nhập đầu kỳ", "admin-1");

        assertThat(updated.quantityOnHand()).isEqualTo(10);
        assertThat(jdbc.queryForObject("""
            SELECT quantity FROM stock_movement WHERE org_id='org-1' AND stock_item_id=?
            """, Integer.class, item.id())).isEqualTo(10);
    }

    @Test
    @DisplayName("Số lượng nhập phải dương")
    void importItemRejectsNonPositiveQuantity() {
        StockItemResponse item = service.createItem("org-1", new StockItemRequest(
            "ACC-001", "Chuột quang", "Phụ kiện", null, null, "cái", 0));

        assertThatThrownBy(() -> service.importItem("org-1", item.id(), 0, null, "admin-1"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("QUANTITY_INVALID"));
    }

    @Test
    @DisplayName("Tổng hợp nêu mặt hàng dưới ngưỡng tối thiểu")
    void summaryListsItemsBelowMinimum() {
        service.createItem("org-1", new StockItemRequest(
            "ACC-001", "Chuột quang", "Phụ kiện", null, null, "cái", 5));

        StockSummaryResponse summary = service.summary("org-1");

        assertThat(summary.itemsBelowMinimum())
            .extracting(StockItemResponse::itemCode).containsExactly("ACC-001");
    }

    @Test
    @DisplayName("Sổ nhập xuất lọc theo mặt hàng")
    void movementsFilterByStockItem() {
        StockItemResponse item = service.createItem("org-1", new StockItemRequest(
            "ACC-001", "Chuột quang", "Phụ kiện", null, null, "cái", 0));
        service.importItem("org-1", item.id(), 3, null, "admin-1");
        service.importComponents("org-1", "admin-1", List.of(item("SN-R1")));

        PageResponse<StockMovementResponse> page = service.movements(
            "org-1", null, item.id(), null, null, 0, 20);

        assertThat(page.total()).isEqualTo(1);
        assertThat(page.content().get(0).stockItemId()).isEqualTo(item.id());
    }
}
