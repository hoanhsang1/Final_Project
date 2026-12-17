# Facility — Plan 1: Nền tảng, quyền, máy tính và kho

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng nền móng cho đợt "quản lý phòng máy, linh kiện, sự cố và sửa chữa": schema đầy đủ, quyền mới, xác thực Trưởng phòng phụ trách cơ sở vật chất, máy tính theo serial, linh kiện gắn máy và kho dùng chung.

**Architecture:** Tiếp tục mô hình hiện có của FacilityService — một service JdbcTemplate, controller kiểm quyền theo mã + phạm vi, module guard gọi Identity, mọi truy vấn lọc `org_id` lấy từ JWT. Phần "ai là Trưởng phòng phụ trách CSVC" tái dùng đúng cơ chế `department_module` + chức danh `DEPT_HEAD` của `ClassApprovalPolicy`, nhưng đặt trong PeopleService và gọi qua endpoint nội bộ.

**Tech Stack:** Java 17, Spring Boot 3.1.8, JdbcTemplate, MySQL 8 (live) / H2 MODE=MySQL (test), React 19 + Vite (Plan 4).

**Spec:** `D:\User\documents\Đặc_tả_FacilityService_đã_cập_nhật.md` (mục 3, 4, 5, 6, 7.5, 11 bước 1–5, 12).

## Chuỗi plan

Spec được tách thành 4 plan theo lựa chọn ngày 2026-12-11. Plan này là **Plan 1**; các plan sau chỉ được viết sau khi Plan 1 xong:

1. **Plan 1 (tài liệu này):** migration schema, quyền, xác thực Trưởng phòng CSVC, serial máy tính, linh kiện có serial, kho phụ kiện, nhập kho, sổ nhập xuất.
2. **Plan 2:** sự cố `assigned`, sửa `resolveIssue`, báo sự cố cấp tổ chức, tự giao việc, giao tay, start/complete/unrepairable, yêu cầu xuất kho, chi phí, thông báo.
3. **Plan 3:** leo thang (2 cấp 60'/240', chỉ thông báo trong hệ thống) và báo cáo thống kê.
4. **Plan 4:** frontend React tích hợp vào ứng dụng hiện có.

## Quyết định đã chốt (2026-12-11)

- Tách 4 plan.
- Yêu cầu linh kiện có serial: người sửa **chọn đúng serial** đang `IN_STOCK`.
- Leo thang mặc định: **2 cấp, 60 phút và 240 phút**, chỉ thông báo trong hệ thống.
- Trưởng phòng CSVC = người giữ `DEPT_HEAD`/“Trưởng phòng”/“Trưởng phòng ban” ACTIVE tại phòng ban được gán module `FACILITY_MANAGEMENT` trong `department_module`.
- Diễn giải §5: 4 mã quản trị (`facility.stock.manage`, `facility.repair.assign`, `facility.repair.approve_cost`, `facility.repair.settings`) **không** nằm trong bundle `FACILITY_MANAGEMENT`; chúng gắn vào chức danh Trưởng phòng và backend vẫn kiểm tra đúng người là Trưởng phòng CSVC. Như vậy “Nhân viên cơ sở vật chất” không có các mã này.

## Global Constraints

- `org_id` luôn lấy từ JWT (`Actor.orgId()`), không nhận từ client; mọi truy vấn lọc `org_id`.
- Mọi thao tác ghi gọi `OrganizationModuleGuard.requireModuleForWrite(orgId, "FACILITY_MANAGEMENT")`; đọc gọi `requireModuleReadable`.
- API mới phải khai báo `authenticated()` trong `SecurityConfig` (Facility đang `anyRequest().denyAll()`).
- Thao tác nhiều bước nằm trong `@Transactional`; khóa tồn kho bằng `SELECT ... FOR UPDATE`.
- Serial máy và linh kiện không trùng trong tổ chức; trả lỗi nghiệp vụ, không để 500.
- `quantity_on_hand` không âm, không xuất vượt tồn.
- Migration đánh số tiếp theo: **60** (Facility DB), **61** (People DB). Không sửa migration 01–59.
- Mỗi service build/test bằng Maven offline: `./mvnw -o` (mirror hiện tại không tải được plugin).
- **Không commit/push** trừ khi chủ dự án yêu cầu rõ trong chat. Các bước commit dưới đây là lệnh chờ duyệt.
- Toàn bộ nội dung hướng dẫn/comment trong code: tiếng Việt, ngắn.

---

## File Structure

**Tạo mới**

- `docs/phase-1/migrations/60_facility_repair_stock.sql` — toàn bộ bảng/cột mục 4.
- `docs/phase-1/migrations/61_people_facility_permissions.sql` — gán 4 mã quản trị cho chức danh Trưởng phòng hiện có.
- `backend/PeopleService/src/main/java/com/mems/service/FacilityHeadPolicy.java`
- `backend/PeopleService/src/main/java/com/mems/controller/InternalFacilityController.java`
- `backend/FacilityService/src/main/java/com/mems/security/PeopleFacilityClient.java`
- `backend/FacilityService/src/main/java/com/mems/security/FacilityHeadGuard.java`
- `backend/FacilityService/src/main/java/com/mems/service/StockService.java`
- `backend/FacilityService/src/main/java/com/mems/controller/FacilityStockController.java`
- `backend/FacilityService/src/main/java/com/mems/controller/FacilityContextController.java`
- DTO mới: `ComputerResponse`, `ComputerDetailResponse`, `ComponentResponse`, `ComponentRegistrationRequest`, `ComponentUpdateRequest`, `StockItemRequest`, `StockItemResponse`, `StockItemImportRequest`, `ComponentImportRequest`, `ImportComponentItem`, `StockMovementResponse`, `StockSummaryResponse`, `PageResponse` (tất cả trong `com.mems.dto`).
- Test: `FacilityStockServiceTest`, `FacilityHeadGuardTest`, `FacilityHeadPolicyTest`, `FacilityPermissionCatalogTest`.

**Chỉnh sửa**

- `backend/IdentityService/.../PermissionCatalog.java`
- `backend/PeopleService/.../DefaultPositionSeeder.java`
- `backend/FacilityService/.../ErrorCode.java`
- `backend/FacilityService/.../SecurityConfig.java`
- `backend/FacilityService/.../EquipmentRequest.java`, `EquipmentResponse.java`, `RoomResponse.java`
- `backend/FacilityService/.../FacilityService.java`
- `backend/FacilityService/.../DepartmentFacilityController.java`
- `backend/FacilityService/src/test/resources/facility-test-schema.sql`
- `backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java`
- `backend/APIGateway/src/main/resources/application.yml`

---

### Task 1: Migration schema 60 và test schema

**Files:**
- Create: `docs/phase-1/migrations/60_facility_repair_stock.sql`
- Modify: `backend/FacilityService/src/test/resources/facility-test-schema.sql`
- Test: `backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java` (chạy lại, không sửa)

**Interfaces:**
- Produces: các bảng `computer_component`, `stock_item`, `stock_movement`, `stock_issue_request`, `stock_issue_request_item`, `repair_record`, `repair_replacement`, `repair_cost`, `repair_escalation_rule`, `incident_event_log`; cột `equipment.serial_number`; trạng thái `equipment.status='out_of_service'`; `incident_report.status='assigned'` + các cột giao việc.

- [ ] **Step 1: Viết migration 60**

Tạo `docs/phase-1/migrations/60_facility_repair_stock.sql`:

```sql
-- Plan 1 Facility: serial máy, out_of_service, kho, sửa chữa, chi phí, leo thang.
-- Idempotent: chạy lại nhiều lần không lỗi.
USE mems_facility_db;
DELIMITER $
DROP PROCEDURE IF EXISTS mems_facility_repair_stock_migration$
CREATE PROCEDURE mems_facility_repair_stock_migration()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='equipment' AND column_name='serial_number') THEN
    ALTER TABLE equipment ADD COLUMN serial_number VARCHAR(100) NULL AFTER asset_code;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics
      WHERE table_schema=DATABASE() AND table_name='equipment' AND index_name='uq_equipment_org_serial') THEN
    CREATE UNIQUE INDEX uq_equipment_org_serial ON equipment(org_id, serial_number);
  END IF;

  IF (SELECT COLUMN_TYPE FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='equipment' AND column_name='status')
      NOT LIKE '%out_of_service%' THEN
    ALTER TABLE equipment MODIFY COLUMN status
      ENUM('in_use','broken','maintenance','in_storage','retired','out_of_service')
      NOT NULL DEFAULT 'in_use';
  END IF;

  IF (SELECT COLUMN_TYPE FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='equipment_status_log' AND column_name='new_status')
      NOT LIKE '%out_of_service%' THEN
    ALTER TABLE equipment_status_log MODIFY COLUMN old_status
      ENUM('in_use','broken','maintenance','in_storage','retired','out_of_service') NULL;
    ALTER TABLE equipment_status_log MODIFY COLUMN new_status
      ENUM('in_use','broken','maintenance','in_storage','retired','out_of_service') NOT NULL;
  END IF;

  IF (SELECT COLUMN_TYPE FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='incident_report' AND column_name='status')
      NOT LIKE '%assigned%' THEN
    ALTER TABLE incident_report MODIFY COLUMN status
      ENUM('open','assigned','in_progress','resolved','unresolved') NOT NULL DEFAULT 'open';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='incident_report' AND column_name='assigned_to') THEN
    ALTER TABLE incident_report
      ADD COLUMN assigned_to CHAR(36) NULL,
      ADD COLUMN assigned_at DATETIME(3) NULL,
      ADD COLUMN started_at DATETIME(3) NULL,
      ADD COLUMN escalation_level INT NOT NULL DEFAULT 0,
      ADD COLUMN last_escalated_at DATETIME(3) NULL;
    CREATE INDEX idx_incident_assigned ON incident_report(org_id, status, assigned_to);
  END IF;

  CREATE TABLE IF NOT EXISTS computer_component (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    equipment_id CHAR(36) NULL,
    component_type ENUM('CPU','RAM','STORAGE','GPU','MAINBOARD','PSU','MONITOR','KEYBOARD','MOUSE','OTHER') NOT NULL,
    brand VARCHAR(100) NULL, model VARCHAR(100) NULL,
    serial_number VARCHAR(100) NOT NULL,
    installed_at DATETIME(3) NULL,
    status ENUM('IN_USE','IN_STOCK','ISSUED','FAULTY_STOCK','WARRANTY','SCRAPPED')
      NOT NULL DEFAULT 'IN_STOCK',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_component_org_serial (org_id, serial_number),
    UNIQUE KEY uq_component_id_org (id, org_id),
    INDEX idx_component_equipment (equipment_id, status),
    INDEX idx_component_org_status (org_id, status),
    CONSTRAINT fk_component_equipment FOREIGN KEY (equipment_id, org_id)
      REFERENCES equipment(id, org_id) ON DELETE RESTRICT
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS stock_item (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    item_code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100) NULL,
    brand VARCHAR(100) NULL,
    model VARCHAR(100) NULL,
    unit VARCHAR(30) NOT NULL DEFAULT 'cái',
    quantity_on_hand INT NOT NULL DEFAULT 0,
    minimum_quantity INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_stock_item_org_code (org_id, item_code),
    UNIQUE KEY uq_stock_item_id_org (id, org_id),
    CONSTRAINT chk_stock_item_qty CHECK (quantity_on_hand >= 0),
    CONSTRAINT chk_stock_item_min CHECK (minimum_quantity >= 0)
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS repair_record (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    incident_id CHAR(36) NOT NULL,
    equipment_id CHAR(36) NOT NULL,
    repaired_by CHAR(36) NOT NULL,
    started_at DATETIME(3) NULL,
    finished_at DATETIME(3) NULL,
    result ENUM('REPAIRED','UNREPAIRABLE') NULL,
    work_description TEXT NULL,
    unrepairable_reason TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_repair_incident (incident_id),
    UNIQUE KEY uq_repair_id_org (id, org_id),
    CONSTRAINT fk_repair_equipment FOREIGN KEY (equipment_id, org_id)
      REFERENCES equipment(id, org_id) ON DELETE RESTRICT
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS repair_replacement (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    repair_id CHAR(36) NOT NULL,
    equipment_id CHAR(36) NOT NULL,
    old_component_id CHAR(36) NOT NULL,
    new_component_id CHAR(36) NOT NULL,
    old_disposition ENUM('SCRAPPED','FAULTY_STOCK','WARRANTY') NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_replacement_repair (repair_id),
    CONSTRAINT fk_replacement_repair FOREIGN KEY (repair_id) REFERENCES repair_record(id) ON DELETE RESTRICT
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS stock_issue_request (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    repair_id CHAR(36) NOT NULL,
    requested_by CHAR(36) NOT NULL,
    status ENUM('PENDING_APPROVAL','APPROVED','REJECTED','CANCELLED')
      NOT NULL DEFAULT 'PENDING_APPROVAL',
    note VARCHAR(500) NULL,
    decided_by CHAR(36) NULL,
    decided_at DATETIME(3) NULL,
    decision_note VARCHAR(500) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_issue_request_status (org_id, status),
    CONSTRAINT fk_issue_request_repair FOREIGN KEY (repair_id) REFERENCES repair_record(id) ON DELETE RESTRICT
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS stock_issue_request_item (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    request_id CHAR(36) NOT NULL,
    component_id CHAR(36) NULL,
    stock_item_id CHAR(36) NULL,
    quantity INT NOT NULL,
    CONSTRAINT chk_issue_item_qty CHECK (quantity > 0),
    CONSTRAINT chk_issue_item_one_kind CHECK ((component_id IS NULL) + (stock_item_id IS NULL) = 1),
    CONSTRAINT fk_issue_item_request FOREIGN KEY (request_id) REFERENCES stock_issue_request(id) ON DELETE CASCADE
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS stock_movement (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    component_id CHAR(36) NULL,
    stock_item_id CHAR(36) NULL,
    movement_type ENUM('IMPORT','ISSUE_TO_REPAIR','RETURN_TO_STOCK','CONSUME',
                       'RETURN_FAULTY','SEND_WARRANTY','SCRAP','ADJUSTMENT') NOT NULL,
    quantity INT NOT NULL,
    repair_id CHAR(36) NULL,
    stock_issue_request_id CHAR(36) NULL,
    note VARCHAR(500) NULL,
    created_by CHAR(36) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT chk_movement_qty CHECK (quantity > 0),
    CONSTRAINT chk_movement_one_kind CHECK ((component_id IS NULL) + (stock_item_id IS NULL) = 1),
    INDEX idx_movement_org_created (org_id, created_at),
    INDEX idx_movement_component (component_id),
    INDEX idx_movement_item (stock_item_id)
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS repair_cost (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    repair_id CHAR(36) NOT NULL,
    cost_type ENUM('PURCHASED_PART','EXTERNAL_REPAIR') NOT NULL,
    description VARCHAR(500) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    declared_by CHAR(36) NOT NULL,
    declared_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    status ENUM('PENDING_APPROVAL','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING_APPROVAL',
    decided_by CHAR(36) NULL,
    decided_at DATETIME(3) NULL,
    decision_note VARCHAR(500) NULL,
    INDEX idx_cost_status (org_id, status),
    CONSTRAINT chk_cost_amount CHECK (amount >= 0),
    CONSTRAINT fk_cost_repair FOREIGN KEY (repair_id) REFERENCES repair_record(id) ON DELETE RESTRICT
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS repair_escalation_rule (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    level INT NOT NULL,
    after_minutes INT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_escalation_org_level (org_id, level),
    CONSTRAINT chk_escalation_minutes CHECK (after_minutes > 0)
  ) ENGINE=InnoDB;

  CREATE TABLE IF NOT EXISTS incident_event_log (
    id CHAR(36) NOT NULL DEFAULT (UUID()) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    incident_id CHAR(36) NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    actor_id CHAR(36) NULL,
    detail JSON NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_event_incident (incident_id, created_at)
  ) ENGINE=InnoDB;

  INSERT INTO repair_escalation_rule (org_id, level, after_minutes, enabled)
  SELECT DISTINCT e.org_id, 1, 60, TRUE FROM equipment e
  WHERE NOT EXISTS (SELECT 1 FROM repair_escalation_rule r WHERE r.org_id=e.org_id AND r.level=1);
  INSERT INTO repair_escalation_rule (org_id, level, after_minutes, enabled)
  SELECT DISTINCT e.org_id, 2, 240, TRUE FROM equipment e
  WHERE NOT EXISTS (SELECT 1 FROM repair_escalation_rule r WHERE r.org_id=e.org_id AND r.level=2);
END$
CALL mems_facility_repair_stock_migration()$
DROP PROCEDURE mems_facility_repair_stock_migration$
DELIMITER ;
```

- [ ] **Step 2: Đồng bộ test schema H2**

Sửa `backend/FacilityService/src/test/resources/facility-test-schema.sql`:

1. Trong `equipment`, thêm cột `serial_number VARCHAR(100)` ngay sau `asset_code`.
2. Trong `incident_report`, thêm các cột:
   `assigned_to VARCHAR(36), assigned_at TIMESTAMP, started_at TIMESTAMP, escalation_level INT DEFAULT 0, last_escalated_at TIMESTAMP`.
3. Thêm các bảng sau (dùng `VARCHAR` cho enum, không FK):

```sql
CREATE TABLE IF NOT EXISTS computer_component (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), equipment_id VARCHAR(36),
 component_type VARCHAR(30), brand VARCHAR(100), model VARCHAR(100),
 serial_number VARCHAR(100), installed_at TIMESTAMP, status VARCHAR(20),
 created_at TIMESTAMP, updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS stock_item (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), item_code VARCHAR(50), name VARCHAR(200),
 category VARCHAR(100), brand VARCHAR(100), model VARCHAR(100), unit VARCHAR(30),
 quantity_on_hand INT DEFAULT 0, minimum_quantity INT DEFAULT 0,
 is_active BOOLEAN DEFAULT TRUE, created_at TIMESTAMP, updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS stock_movement (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), component_id VARCHAR(36),
 stock_item_id VARCHAR(36), movement_type VARCHAR(30), quantity INT,
 repair_id VARCHAR(36), stock_issue_request_id VARCHAR(36), note VARCHAR(500),
 created_by VARCHAR(36), created_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS stock_issue_request (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), repair_id VARCHAR(36),
 requested_by VARCHAR(36), status VARCHAR(30), note VARCHAR(500),
 decided_by VARCHAR(36), decided_at TIMESTAMP, decision_note VARCHAR(500),
 created_at TIMESTAMP, updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS stock_issue_request_item (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), request_id VARCHAR(36), component_id VARCHAR(36),
 stock_item_id VARCHAR(36), quantity INT
);
CREATE TABLE IF NOT EXISTS repair_record (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), incident_id VARCHAR(36),
 equipment_id VARCHAR(36), repaired_by VARCHAR(36), started_at TIMESTAMP,
 finished_at TIMESTAMP, result VARCHAR(20), work_description VARCHAR(2000),
 unrepairable_reason VARCHAR(2000), created_at TIMESTAMP, updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS repair_replacement (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), repair_id VARCHAR(36),
 equipment_id VARCHAR(36), old_component_id VARCHAR(36), new_component_id VARCHAR(36),
 old_disposition VARCHAR(20), created_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS repair_cost (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), repair_id VARCHAR(36),
 cost_type VARCHAR(30), description VARCHAR(500), amount DECIMAL(14,2),
 declared_by VARCHAR(36), declared_at TIMESTAMP, status VARCHAR(30),
 decided_by VARCHAR(36), decided_at TIMESTAMP, decision_note VARCHAR(500)
);
CREATE TABLE IF NOT EXISTS repair_escalation_rule (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), level INT, after_minutes INT,
 enabled BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS incident_event_log (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36), incident_id VARCHAR(36),
 event_type VARCHAR(40), actor_id VARCHAR(36), detail VARCHAR(4000), created_at TIMESTAMP
);
```

- [ ] **Step 3: Chạy lại test hiện có**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityServiceTest test`
Expected: PASS toàn bộ (schema mở rộng không phá test cũ).

- [ ] **Step 4: (Thủ công) Kiểm tra migration trên MySQL scratch**

Chạy 2 lần liên tiếp trên một DB scratch hoặc DB E2E, xác nhận lần 2 không lỗi và:

```sql
SHOW COLUMNS FROM equipment LIKE 'serial_number';
SELECT COLUMN_TYPE FROM information_schema.columns
WHERE table_schema='mems_facility_db' AND table_name='incident_report' AND column_name='status';
```

Expected: có `serial_number`; status chứa `assigned`.

- [ ] **Step 5: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add docs/phase-1/migrations/60_facility_repair_stock.sql backend/FacilityService/src/test/resources/facility-test-schema.sql
git commit -m "feat(facility): schema kho, linh kien va sua chua"
```

---

### Task 2: Quyền mới trong PermissionCatalog

**Files:**
- Modify: `backend/IdentityService/src/main/java/com/mems/service/PermissionCatalog.java`
- Test: `backend/IdentityService/src/test/java/com/mems/service/FacilityPermissionCatalogTest.java` (tạo mới)

**Interfaces:**
- Produces: 8 mã quyền mới; bundle `FACILITY_MANAGEMENT` có 4 mã không dành riêng Trưởng phòng.

- [ ] **Step 1: Viết test đỏ**

```java
package com.mems.service;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class FacilityPermissionCatalogTest {
    private static Map<String, PermissionCatalog.PermissionDefinition> byCode() {
        return PermissionCatalog.ENTRIES.stream()
            .collect(Collectors.toMap(PermissionCatalog.PermissionDefinition::code, d -> d));
    }

    @Test
    void catalogContainsRepairAndStockPermissions() {
        Map<String, PermissionCatalog.PermissionDefinition> codes = byCode();
        assertThat(codes).containsKeys(
            "facility.computer.manage", "facility.computer.repair",
            "facility.stock.view", "facility.stock.manage",
            "facility.repair.assign", "facility.repair.approve_cost",
            "facility.repair.settings", "facility.report.view");
        assertThat(codes.get("facility.stock.manage").moduleCode()).isEqualTo("FACILITY_MANAGEMENT");
    }

    @Test
    void bundleGrantsOperationalPermissionsButNotHeadOnlyOnes() {
        var bundle = PermissionCatalog.BUNDLES.stream()
            .filter(b -> b.code().equals("FACILITY_MANAGEMENT")).findFirst().orElseThrow();
        assertThat(bundle.permissions()).contains(
            "facility.computer.manage", "facility.computer.repair",
            "facility.stock.view", "facility.report.view");
        assertThat(bundle.permissions()).doesNotContain(
            "facility.stock.manage", "facility.repair.assign",
            "facility.repair.approve_cost", "facility.repair.settings");
    }

    @Test
    void newCodesAllowOrganizationAndDepartmentScopes() {
        Map<String, PermissionCatalog.PermissionDefinition> codes = byCode();
        for (String code : List.of(
                "facility.computer.manage", "facility.computer.repair",
                "facility.stock.view", "facility.stock.manage",
                "facility.repair.assign", "facility.repair.approve_cost",
                "facility.repair.settings", "facility.report.view")) {
            assertThat(codes.get(code).allowedScopes())
                .as(code)
                .containsExactlyInAnyOrder("ORGANIZATION", "DEPARTMENT");
        }
    }
}
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/IdentityService && ./mvnw -o -q -Dtest=FacilityPermissionCatalogTest test`
Expected: FAIL vì chưa có mã quyền.

- [ ] **Step 3: Thêm mã quyền**

Trong `PermissionCatalog.ENTRIES`, ngay sau `facility.issue.resolve`:

```java
orgAndDept("facility.computer.manage", "Manage computers and serialised components", "FACILITY_MANAGEMENT"),
orgAndDept("facility.computer.repair", "Receive and perform computer repairs", "FACILITY_MANAGEMENT"),
orgAndDept("facility.stock.view", "View stock, quantities and movements", "FACILITY_MANAGEMENT"),
orgAndDept("facility.stock.manage", "Import stock, issue stock and approve issue requests", "FACILITY_MANAGEMENT"),
orgAndDept("facility.repair.assign", "Assign repair work manually", "FACILITY_MANAGEMENT"),
orgAndDept("facility.repair.approve_cost", "Approve repair costs", "FACILITY_MANAGEMENT"),
orgAndDept("facility.repair.settings", "Configure escalation rules", "FACILITY_MANAGEMENT"),
orgAndDept("facility.report.view", "View facility statistics", "FACILITY_MANAGEMENT"),
```

Trong bundle `FACILITY_MANAGEMENT`, thêm 4 mã vận hành:

```java
"facility.computer.manage", "facility.computer.repair",
"facility.stock.view", "facility.report.view",
```

Không thêm 4 mã quản trị vào bundle (quyết định ngày 2026-12-11).

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `cd backend/IdentityService && ./mvnw -o -q -Dtest=FacilityPermissionCatalogTest,PermissionCatalogTest test`
Expected: PASS cả hai.

- [ ] **Step 5: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/IdentityService/src/main/java/com/mems/service/PermissionCatalog.java backend/IdentityService/src/test/java/com/mems/service/FacilityPermissionCatalogTest.java
git commit -m "feat(identity): quyen quan ly may tinh, kho va sua chua"
```

---

### Task 3: PeopleService — chức danh Trưởng phòng, policy và endpoint nội bộ

**Files:**
- Modify: `backend/PeopleService/src/main/java/com/mems/service/DefaultPositionSeeder.java`
- Create: `backend/PeopleService/src/main/java/com/mems/service/FacilityHeadPolicy.java`
- Create: `backend/PeopleService/src/main/java/com/mems/controller/InternalFacilityController.java`
- Create: `docs/phase-1/migrations/61_people_facility_permissions.sql`
- Test: `backend/PeopleService/src/test/java/com/mems/service/FacilityHeadPolicyTest.java` (tạo mới)

**Interfaces:**
- Produces: `FacilityHeadPolicy.responsibleHeadIds(String orgId): Set<String>`; `GET /internal/facility/heads?orgId=`: `{"userIds": ["..."]}`.

- [ ] **Step 1: Viết test đỏ cho policy**

```java
package com.mems.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FacilityHeadPolicyTest {
    private JdbcTemplate jdbc;
    private FacilityHeadPolicy policy;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        policy = new FacilityHeadPolicy(jdbc);
    }

    private void stubHeads(String... ids) {
        when(jdbc.queryForList(contains("FROM assignment"), eq(String.class),
                eq("org-1"), eq(FacilityHeadPolicy.MODULE_CODE),
                eq("Trưởng phòng"), eq("Trưởng phòng ban"), any(), any()))
            .thenReturn(List.of(ids));
    }

    @Test
    void returnsHeadsOfFacilityDepartment() {
        stubHeads("head-1");
        assertThat(policy.responsibleHeadIds("org-1")).containsExactly("head-1");
    }

    @Test
    void isHeadRequiresExactIdentifiedUser() {
        stubHeads("head-1");
        assertThat(policy.isHead("org-1", "head-1")).isTrue();
        assertThat(policy.isHead("org-1", "head-2")).isFalse();
        assertThat(policy.isHead("org-1", null)).isFalse();
    }
}
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/PeopleService && ./mvnw -o -q -Dtest=FacilityHeadPolicyTest test`
Expected: FAIL `FacilityHeadPolicy` chưa tồn tại.

- [ ] **Step 3: Viết FacilityHeadPolicy và controller**

`FacilityHeadPolicy.java`:

```java
package com.mems.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** Xác định Trưởng phòng ban phụ trách module cơ sở vật chất của tổ chức. */
@Service
public class FacilityHeadPolicy {
    public static final String MODULE_CODE = "FACILITY_MANAGEMENT";
    public static final List<String> HEAD_POSITION_NAMES = ClassApprovalPolicy.HEAD_POSITION_NAMES;

    private final JdbcTemplate jdbc;

    public FacilityHeadPolicy(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Set<String> responsibleHeadIds(String orgId) {
        Timestamp now = Timestamp.from(Instant.now());
        List<Object> params = new ArrayList<>(List.of(orgId, MODULE_CODE));
        params.addAll(HEAD_POSITION_NAMES);
        params.add(now);
        params.add(now);
        return new TreeSet<>(jdbc.queryForList("""
            SELECT DISTINCT a.user_id
            FROM assignment a
            JOIN `position` p ON p.id=a.position_id AND p.org_id=a.org_id AND p.deleted_at IS NULL
            JOIN department_module dm ON dm.department_id=a.department_id AND dm.org_id=a.org_id
            WHERE a.org_id=? AND dm.module_code=? AND a.status='ACTIVE'
              AND a.scope_type='DEPARTMENT'
              AND p.scope='DEPARTMENT'
              AND (p.system_code='DEPT_HEAD' OR p.name IN (?,?))
              AND a.effective_from<=? AND (a.effective_to IS NULL OR a.effective_to>=?)
            """, String.class, params.toArray()));
    }

    public boolean isHead(String orgId, String userId) {
        return userId != null && responsibleHeadIds(orgId).contains(userId);
    }
}
```

`InternalFacilityController.java`:

```java
package com.mems.controller;

import com.mems.service.FacilityHeadPolicy;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Tra cứu nội bộ (X-Internal-Api-Key): Trưởng phòng phụ trách cơ sở vật chất. */
@RestController
@RequestMapping("/internal/facility")
public class InternalFacilityController {
    private final FacilityHeadPolicy policy;

    public InternalFacilityController(FacilityHeadPolicy policy) {
        this.policy = policy;
    }

    @GetMapping("/heads")
    public Map<String, Object> heads(@RequestParam String orgId) {
        return Map.of("userIds", policy.responsibleHeadIds(orgId));
    }
}
```

- [ ] **Step 4: Cấp 4 mã quản trị cho chức danh Trưởng phòng**

Trong `DefaultPositionSeeder`:

1. Thêm hằng số:

```java
private static final Set<String> FACILITY_HEAD_PERMISSIONS = Set.of(
    "facility.stock.manage", "facility.repair.assign",
    "facility.repair.approve_cost", "facility.repair.settings");
```

2. Thêm 4 mã trên vào `ORG_ADMIN_PERMISSIONS` (nhóm Facility).
3. Trong định nghĩa `"Trưởng phòng ban"`, bổ sung 4 mã trên vào danh sách quyền:

```java
new DefaultPosition("Trưởng phòng ban", PositionSystemCodes.DEPT_HEAD,
    "Phê duyệt đóng lớp và điều phối cơ sở vật chất trong phòng ban", "GENERAL",
    "DEPARTMENT", union(Set.of("employee.view", "department.view",
        "class.view", "class.approve_close", "class.reopen",
        "class.self_view", "schedule.view", "schedule.self_view"),
        FACILITY_HEAD_PERMISSIONS), Set.of()),
```

4. Thêm helper:

```java
private static Set<String> union(Set<String> base, Set<String> extra) {
    Set<String> result = new TreeSet<>(base);
    result.addAll(extra);
    return result;
}
```

- [ ] **Step 5: Migration 61 cho tổ chức đã seed**

Tạo `docs/phase-1/migrations/61_people_facility_permissions.sql`:

```sql
-- Bổ sung 4 quyền quản trị CSVC cho chức danh Trưởng phòng đã tồn tại.
-- Chạy trên mems_people_db. Idempotent nhờ khóa chính (position_id, permission_code).
USE mems_people_db;
INSERT INTO position_permission (position_id, permission_code)
SELECT p.id, q.code
FROM `position` p
JOIN (SELECT 'facility.stock.manage' AS code
      UNION ALL SELECT 'facility.repair.assign'
      UNION ALL SELECT 'facility.repair.approve_cost'
      UNION ALL SELECT 'facility.repair.settings') q
WHERE p.deleted_at IS NULL
  AND (p.system_code='DEPT_HEAD'
       OR p.name IN ('Trưởng phòng','Trưởng phòng ban','Quản trị viên tổ chức'))
ON DUPLICATE KEY UPDATE permission_code=VALUES(permission_code);
```

Ghi chú: tổ chức đã seed cần chạy migration 61 để chức danh Trưởng phòng và Quản trị viên tổ chức (không phải owner, không có quyền bypass) nhận 4 mã quản trị. Nhân viên CSVC nhận 4 mã vận hành qua bundle `FACILITY_MANAGEMENT` được Identity làm mới mỗi lần khởi động, không cần migration.

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `cd backend/PeopleService && ./mvnw -o -q -Dtest=FacilityHeadPolicyTest test`
Expected: PASS.

- [ ] **Step 7: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/PeopleService/src/main/java/com/mems/service/FacilityHeadPolicy.java backend/PeopleService/src/main/java/com/mems/controller/InternalFacilityController.java backend/PeopleService/src/main/java/com/mems/service/DefaultPositionSeeder.java backend/PeopleService/src/test/java/com/mems/service/FacilityHeadPolicyTest.java docs/phase-1/migrations/61_people_facility_permissions.sql
git commit -m "feat(people): xac dinh truong phong CSVC va cap quyen quan tri"
```

---

### Task 4: Facility — client People, head guard, mã lỗi, định tuyến

**Files:**
- Create: `backend/FacilityService/src/main/java/com/mems/security/PeopleFacilityClient.java`
- Create: `backend/FacilityService/src/main/java/com/mems/security/FacilityHeadGuard.java`
- Create: `backend/FacilityService/src/main/java/com/mems/controller/FacilityContextController.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/exception/ErrorCode.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/security/SecurityConfig.java`
- Modify: `backend/APIGateway/src/main/resources/application.yml`
- Test: `backend/FacilityService/src/test/java/com/mems/security/FacilityHeadGuardTest.java` (tạo mới)

**Interfaces:**
- Consumes: `GET /internal/facility/heads?orgId=` (Task 3).
- Produces: `FacilityHeadGuard.requireFacilityHead(String orgId)`, `FacilityHeadGuard.isFacilityHead(String orgId)`, `GET /facility/me/facility-head` → `{"isFacilityHead": true|false}`.

- [ ] **Step 1: Viết test đỏ cho guard**

```java
package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FacilityHeadGuardTest {
    private PeopleFacilityClient people;
    private Actor actor;
    private FacilityHeadGuard guard;

    @BeforeEach
    void setUp() {
        people = mock(PeopleFacilityClient.class);
        actor = mock(Actor.class);
        guard = new FacilityHeadGuard(people, actor);
        when(people.facilityHeadIds("org-1")).thenReturn(Set.of("head-1"));
    }

    @Test
    void headPasses() {
        when(actor.userId()).thenReturn("head-1");
        guard.requireFacilityHead("org-1");
    }

    @Test
    void nonHeadIsForbidden() {
        when(actor.userId()).thenReturn("staff-1");
        assertThatThrownBy(() -> guard.requireFacilityHead("org-1"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode())
                .isEqualTo(ErrorCode.FACILITY_HEAD_REQUIRED.name()));
    }

    @Test
    void ownerBypassesLookup() {
        when(actor.owner()).thenReturn(true);
        guard.requireFacilityHead("org-1");
        assertThat(guard.isFacilityHead("org-1")).isTrue();
    }
}
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityHeadGuardTest test`
Expected: FAIL vì chưa có class/mã lỗi.

- [ ] **Step 3: Thêm mã lỗi**

Trong `ErrorCode`, sau `INVALID_ROOM_TYPE(4108, ...)`:

```java
FACILITY_HEAD_REQUIRED(4109, HttpStatus.FORBIDDEN, "Only the facility head can perform this action"),
SERIAL_REQUIRED(4110, HttpStatus.BAD_REQUEST, "Serial number is required for computers"),
SERIAL_DUPLICATE(4111, HttpStatus.CONFLICT, "Serial number already exists in this organization"),
COMPONENT_NOT_FOUND(4112, HttpStatus.NOT_FOUND, "Computer component not found"),
COMPONENT_NOT_IN_STOCK(4113, HttpStatus.CONFLICT, "Component is not available in stock"),
STOCK_ITEM_NOT_FOUND(4114, HttpStatus.NOT_FOUND, "Stock item not found"),
STOCK_ITEM_CODE_DUPLICATE(4115, HttpStatus.CONFLICT, "Stock item code already exists"),
COMPUTER_NOT_FOUND(4116, HttpStatus.NOT_FOUND, "Computer not found"),
QUANTITY_INVALID(4117, HttpStatus.BAD_REQUEST, "Quantity must be greater than zero"),
PEOPLE_UNAVAILABLE(4118, HttpStatus.SERVICE_UNAVAILABLE, "People service is unavailable");
```

- [ ] **Step 4: Viết client và guard**

`PeopleFacilityClient.java`:

```java
package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;

/** Gọi PeopleService nội bộ để biết ai là Trưởng phòng phụ trách CSVC. */
@Component
public class PeopleFacilityClient {
    private record CacheEntry(Set<String> ids, long expiresAt) {}

    private final RestTemplate http;
    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public PeopleFacilityClient(RestTemplateBuilder builder, Environment env) {
        http = builder
            .rootUri(env.getProperty("PEOPLE_SERVICE_URL", "http://localhost:8082"))
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    public Set<String> facilityHeadIds(String orgId) {
        CacheEntry hit = cache.get(orgId);
        if (hit != null && hit.expiresAt() > System.currentTimeMillis()) return hit.ids();
        try {
            var response = http.exchange("/internal/facility/heads?orgId={orgId}", HttpMethod.GET,
                null, new ParameterizedTypeReference<Map<String, List<String>>>() {}, orgId);
            List<String> ids = response.getBody() == null ? null : response.getBody().get("userIds");
            Set<String> result = ids == null ? Set.of() : new TreeSet<>(ids);
            cache.put(orgId, new CacheEntry(result, System.currentTimeMillis() + 30_000));
            return result;
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.PEOPLE_UNAVAILABLE);
        }
    }
}
```

`FacilityHeadGuard.java`:

```java
package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.stereotype.Component;

/** Kiểm tra người đang đăng nhập là Trưởng phòng ban phụ trách cơ sở vật chất. */
@Component
public class FacilityHeadGuard {
    private final PeopleFacilityClient people;
    private final Actor actor;

    public FacilityHeadGuard(PeopleFacilityClient people, Actor actor) {
        this.people = people;
        this.actor = actor;
    }

    public boolean isFacilityHead(String orgId) {
        return actor.owner() || people.facilityHeadIds(orgId).contains(actor.userId());
    }

    public void requireFacilityHead(String orgId) {
        if (!isFacilityHead(orgId)) throw new AppException(ErrorCode.FACILITY_HEAD_REQUIRED);
    }
}
```

`FacilityContextController.java`:

```java
package com.mems.controller;

import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Thông tin ngữ cảnh cho frontend (không thay thế kiểm tra quyền ở backend). */
@RestController
@RequestMapping("/facility")
@PreAuthorize("isAuthenticated()")
public class FacilityContextController {
    private final FacilityHeadGuard heads;
    private final Actor actor;

    public FacilityContextController(FacilityHeadGuard heads, Actor actor) {
        this.heads = heads;
        this.actor = actor;
    }

    @GetMapping("/me/facility-head")
    public Map<String, Boolean> facilityHead() {
        return Map.of("isFacilityHead", heads.isFacilityHead(actor.orgId()));
    }
}
```

- [ ] **Step 5: Định tuyến**

`SecurityConfig` (Facility), cạnh các matcher hiện có:

```java
.requestMatchers("/facility", "/facility/**").authenticated()
```

`application.yml` (Gateway), sau route `facility-department-api`:

```yaml
        - id: facility-org-api
          uri: ${FACILITY_SERVICE_URL:http://localhost:8084}
          predicates:
            - Path=/api/facility/**
          filters:
            - StripPrefix=1
```

`docker-compose.yml` (repo root), service `facility-service`, khối `environment` (dòng ~108–116, ngay sau `IDENTITY_SERVICE_URL`): thêm

```yaml
      PEOPLE_SERVICE_URL: http://people-service:8082
```

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityHeadGuardTest,FacilityServiceTest test`
Expected: PASS.

- [ ] **Step 7: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/FacilityService/src/main/java/com/mems/security/PeopleFacilityClient.java backend/FacilityService/src/main/java/com/mems/security/FacilityHeadGuard.java backend/FacilityService/src/main/java/com/mems/controller/FacilityContextController.java backend/FacilityService/src/main/java/com/mems/exception/ErrorCode.java backend/FacilityService/src/main/java/com/mems/security/SecurityConfig.java backend/APIGateway/src/main/resources/application.yml docker-compose.yml backend/FacilityService/src/test/java/com/mems/security/FacilityHeadGuardTest.java
git commit -m "feat(facility): xac thuc truong phong CSVC va dinh tuyen /facility"
```

---

### Task 5: Máy tính theo serial và danh sách/chi tiết máy

**Files:**
- Modify: `backend/FacilityService/src/main/java/com/mems/dto/EquipmentRequest.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/dto/EquipmentResponse.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/dto/RoomResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComputerResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComputerDetailResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComponentResponse.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/service/FacilityService.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java`
- Test: `backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java`

**Interfaces:**
- Produces: `listRoomComputers(orgId, departmentId, roomId)`, `getComputer(orgId, departmentId, computerId)`, `listComponents(orgId, departmentId, computerId)`; `RoomResponse.computerCount()`; `EquipmentRequest.serialNumber()`.

- [ ] **Step 1: Viết test đỏ**

Thêm vào `FacilityServiceTest`:

```java
private EquipmentResponse createComputer(String roomId, String asset, String serial) {
    return service.createEquipment("org-1", "dept-1",
        new EquipmentRequest(asset, "Máy " + asset, "computer", roomId, "in_use", null, serial));
}

@Test
@DisplayName("Máy tính bắt buộc serial")
void computerRequiresSerial() {
    RoomResponse room = room("R1");
    assertThatThrownBy(() -> service.createEquipment("org-1", "dept-1",
        new EquipmentRequest("PC-1", "Máy 1", "computer", room.id(), "in_use", null, null)))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("SERIAL_REQUIRED"));
}

@Test
@DisplayName("Serial trùng trong tổ chức bị từ chối")
void duplicateSerialIsRejected() {
    RoomResponse room = room("R1");
    createComputer(room.id(), "PC-1", "SN-1");
    assertThatThrownBy(() -> createComputer(room.id(), "PC-2", "SN-1"))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("SERIAL_DUPLICATE"));
}

@Test
@DisplayName("Danh sách phòng trả số máy không retired")
void roomListCountsComputers() {
    RoomResponse room = room("R1");
    createComputer(room.id(), "PC-1", "SN-1");
    createComputer(room.id(), "PC-2", "SN-2");
    service.createEquipment("org-1", "dept-1",
        new EquipmentRequest("PJ-1", "Máy chiếu", "projector", room.id(), "in_use", null, null));

    assertThat(service.listRooms("org-1", "dept-1").get(0).computerCount()).isEqualTo(2);
}

@Test
@DisplayName("Danh sách máy trong phòng chỉ gồm equipment_type=computer")
void roomComputersOnlyContainComputers() {
    RoomResponse room = room("R1");
    createComputer(room.id(), "PC-1", "SN-1");
    service.createEquipment("org-1", "dept-1",
        new EquipmentRequest("PJ-1", "Máy chiếu", "projector", room.id(), "in_use", null, null));

    assertThat(service.listRoomComputers("org-1", "dept-1", room.id()))
        .extracting(ComputerResponse::assetCode).containsExactly("PC-1");
}

@Test
@DisplayName("Chi tiết máy không lộ dữ liệu tổ chức khác")
void computerDetailIsOrganizationScoped() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");
    assertThatThrownBy(() -> service.getComputer("org-2", "dept-1", pc.id()))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("COMPUTER_NOT_FOUND"));
}
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityServiceTest test`
Expected: FAIL compile (7-arg `EquipmentRequest`, `computerCount`, `listRoomComputers` chưa có).

- [ ] **Step 3: Mở rộng DTO (giữ constructor cũ)**

`EquipmentRequest.java`:

```java
public record EquipmentRequest(@NotBlank @Size(max = 50) String assetCode,
                               @NotBlank @Size(max = 200) String name,
                               @Size(max = 100) String equipmentType,
                               String roomId,
                               String status,
                               LocalDate purchaseDate,
                               @Size(max = 100) String serialNumber) {
    public EquipmentRequest(String assetCode, String name, String equipmentType,
                            String roomId, String status, LocalDate purchaseDate) {
        this(assetCode, name, equipmentType, roomId, status, purchaseDate, null);
    }
}
```

`EquipmentResponse.java`:

```java
public record EquipmentResponse(String id, String assetCode, String name, String equipmentType,
                                String roomId, String roomName, String status,
                                LocalDate purchaseDate, String serialNumber) {
    public EquipmentResponse(String id, String assetCode, String name, String equipmentType,
                             String roomId, String roomName, String status, LocalDate purchaseDate) {
        this(id, assetCode, name, equipmentType, roomId, roomName, status, purchaseDate, null);
    }
}
```

`RoomResponse.java`:

```java
public record RoomResponse(String id, String code, String name, String building, String floor,
                           int capacity, String roomType, String status, long computerCount) {
    public RoomResponse(String id, String code, String name, String building, String floor,
                        int capacity, String roomType, String status) {
        this(id, code, name, building, floor, capacity, roomType, status, 0);
    }
}
```

`ComputerResponse.java`:

```java
package com.mems.dto;

public record ComputerResponse(String id, String assetCode, String name, String serialNumber,
                               String roomId, String status, long componentCount) {}
```

`ComponentResponse.java`:

```java
package com.mems.dto;

import java.time.Instant;

public record ComponentResponse(String id, String equipmentId, String componentType,
                                String brand, String model, String serialNumber,
                                String status, Instant installedAt) {}
```

`ComputerDetailResponse.java`:

```java
package com.mems.dto;

import java.time.LocalDate;
import java.util.List;

public record ComputerDetailResponse(ComputerResponse computer, LocalDate purchaseDate,
                                     List<ComponentResponse> components) {}
```

- [ ] **Step 4: Sửa FacilityService cho serial + đếm máy**

1. Thay `listRooms` SQL bằng:

```java
SELECT c.id, c.code, c.name, c.building, c.floor, c.capacity, c.room_type, c.status,
       (SELECT COUNT(*) FROM equipment e
         WHERE e.room_id=c.id AND e.org_id=c.org_id AND e.deleted_at IS NULL
           AND e.status<>'retired' AND LOWER(e.equipment_type)='computer') AS computer_count
FROM classroom c
WHERE c.org_id=? AND c.department_id=? AND c.deleted_at IS NULL
ORDER BY c.name
```

mapper dùng `rs.getLong("computer_count")`.

2. `createEquipment`: thêm `serial_number` (sau `asset_code`) và gọi kiểm tra:

```java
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
```

3. `updateEquipment`: dùng giá trị hiệu lực để kiểm tra và ghi (PUT không gửi serial/loại thì giữ nguyên bản ghi cũ):

```java
String effectiveType = (request.equipmentType() == null || request.equipmentType().isBlank())
    ? before.equipmentType() : request.equipmentType();
String requestedSerial = (request.serialNumber() == null || request.serialNumber().isBlank())
    ? before.serialNumber() : request.serialNumber();
String serial = validateSerial(orgId, equipmentId, effectiveType, requestedSerial);
```

UPDATE ghi `equipment_type=?` bằng `effectiveType` (không phải `request.equipmentType()`) và `serial_number=?` bằng `serial`; vẫn 11 tham số.

4. Thêm helper:

```java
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
```

Serial rỗng phải trả `null`, không trả `''`: unique index MySQL coi nhiều chuỗi rỗng là trùng.

5. Thêm `e.serial_number` vào SELECT của `listEquipment` và `requireEquipment`, truyền vào constructor 9 tham số.

6. Thêm các phương thức:

```java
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
            equipment.serialNumber(), equipment.roomId(), equipment.status(), componentCount(computerId, orgId)),
        equipment.purchaseDate(), listComponents(orgId, departmentId, computerId));
}

@Transactional(readOnly = true)
public List<ComponentResponse> listComponents(String orgId, String departmentId, String computerId) {
    requireComputer(orgId, departmentId, computerId);
    return components(orgId, computerId);
}
```

Helper nội bộ:

```java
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
```

- [ ] **Step 5: Thêm endpoint vào DepartmentFacilityController**

```java
private static final Set<String> COMPUTER_VIEW = Set.of(
    "facility.computer.manage", "facility.equipment.view", "facility.view", "facility.manage");
private static final Set<String> COMPUTER_MANAGE = Set.of(
    "facility.computer.manage", "facility.equipment.update", "facility.manage");
```

```java
@GetMapping("/rooms/{roomId}/computers")
public List<ComputerResponse> roomComputers(@PathVariable String departmentId,
                                            @PathVariable String roomId) {
    authorizeRead(COMPUTER_VIEW, departmentId);
    return facilities.listRoomComputers(actor.orgId(), departmentId, roomId);
}

@GetMapping("/computers/{computerId}")
public ComputerDetailResponse computer(@PathVariable String departmentId,
                                       @PathVariable String computerId) {
    authorizeRead(COMPUTER_VIEW, departmentId);
    return facilities.getComputer(actor.orgId(), departmentId, computerId);
}

@GetMapping("/computers/{computerId}/components")
public List<ComponentResponse> components(@PathVariable String departmentId,
                                          @PathVariable String computerId) {
    authorizeRead(COMPUTER_VIEW, departmentId);
    return facilities.listComponents(actor.orgId(), departmentId, computerId);
}
```

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityServiceTest test`
Expected: PASS toàn bộ (kể cả test cũ dùng constructor 6 tham số).

- [ ] **Step 7: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/FacilityService/src/main/java/com/mems/dto backend/FacilityService/src/main/java/com/mems/service/FacilityService.java backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java
git commit -m "feat(facility): serial may tinh va danh sach/chi tiet may"
```

---

### Task 6: Linh kiện gắn máy (đăng ký mới và lắp từ kho)

**Files:**
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComponentRegistrationRequest.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComponentUpdateRequest.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/service/FacilityService.java`
- Modify: `backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java`
- Test: `backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java`

**Interfaces:**
- Produces: `registerComponent(orgId, departmentId, computerId, request, actorId)`, `updateComponent(orgId, departmentId, computerId, componentId, request)`; `POST/PUT .../components`.

- [ ] **Step 1: Viết test đỏ**

```java
@Test
@DisplayName("Đăng ký linh kiện mới gắn thẳng vào máy")
void registerComponentAttachesToComputer() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");

    ComponentResponse component = service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest(null, "RAM", "Kingston", "Fury", "RAM-SN-1"), "user-1");

    assertThat(component.status()).isEqualTo("IN_USE");
    assertThat(component.equipmentId()).isEqualTo(pc.id());
    assertThat(service.listComponents("org-1", "dept-1", pc.id()))
        .extracting(ComponentResponse::serialNumber).containsExactly("RAM-SN-1");
}

@Test
@DisplayName("Lắp linh kiện đang IN_STOCK đổi sang IN_USE")
void installComponentFromStock() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");
    jdbc.update("""
        INSERT INTO computer_component(id, org_id, equipment_id, component_type, serial_number, status)
        VALUES ('c-1','org-1',NULL,'RAM','RAM-SN-9','IN_STOCK')
        """);

    ComponentResponse installed = service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest("c-1", null, null, null, null), "user-1");

    assertThat(installed.status()).isEqualTo("IN_USE");
    assertThat(installed.equipmentId()).isEqualTo(pc.id());
}

@Test
@DisplayName("Không lắp được linh kiện không ở trạng thái IN_STOCK")
void cannotInstallComponentNotInStock() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");
    jdbc.update("""
        INSERT INTO computer_component(id, org_id, equipment_id, component_type, serial_number, status)
        VALUES ('c-1','org-1',NULL,'RAM','RAM-SN-9','SCRAPPED')
        """);

    assertThatThrownBy(() -> service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest("c-1", null, null, null, null), "user-1"))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("COMPONENT_NOT_IN_STOCK"));
}

@Test
@DisplayName("Không lắp được linh kiện của tổ chức khác")
void cannotInstallComponentFromAnotherOrganization() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");
    jdbc.update("""
        INSERT INTO computer_component(id, org_id, equipment_id, component_type, serial_number, status)
        VALUES ('c-2','org-2',NULL,'RAM','RAM-SN-OTHER','IN_STOCK')
        """);

    assertThatThrownBy(() -> service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest("c-2", null, null, null, null), "user-1"))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("COMPONENT_NOT_FOUND"));
}

@Test
@DisplayName("Loại linh kiện phải thuộc danh mục")
void registrationRequiresKnownComponentType() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");

    assertThatThrownBy(() -> service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest(null, "RAMX", "Kingston", "A", "SN-X"), "user-1"))
        .isInstanceOf(AppException.class)
        .satisfies(ex -> assertThat(((AppException) ex).getCode()).isEqualTo("VALIDATION_ERROR"));
}

@Test
@DisplayName("Cập nhật bỏ trống brand/model thì giữ giá trị cũ")
void updateComponentKeepsFieldsWhenOmitted() {
    RoomResponse room = room("R1");
    EquipmentResponse pc = createComputer(room.id(), "PC-1", "SN-1");
    ComponentResponse c = service.registerComponent("org-1", "dept-1", pc.id(),
        new ComponentRegistrationRequest(null, "RAM", "Kingston", "Fury", "RAM-SN-1"), "user-1");

    ComponentResponse updated = service.updateComponent("org-1", "dept-1", pc.id(), c.id(),
        new ComponentUpdateRequest(null, null, null));

    assertThat(updated.brand()).isEqualTo("Kingston");
    assertThat(updated.model()).isEqualTo("Fury");
}
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityServiceTest test`
Expected: FAIL compile.

- [ ] **Step 3: Viết DTO**

```java
package com.mems.dto;

public record ComponentRegistrationRequest(String componentId, String componentType,
                                           String brand, String model, String serialNumber) {}
```

```java
package com.mems.dto;

public record ComponentUpdateRequest(String componentType, String brand, String model) {}
```

- [ ] **Step 4: Viết service**

Thêm hằng số:

```java
private static final Set<String> COMPONENT_TYPES = Set.of(
    "CPU", "RAM", "STORAGE", "GPU", "MAINBOARD", "PSU",
    "MONITOR", "KEYBOARD", "MOUSE", "OTHER");
```

```java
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
```

Helper:

```java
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
```

- [ ] **Step 5: Thêm endpoint**

```java
@PostMapping("/computers/{computerId}/components")
public ResponseEntity<ComponentResponse> addComponent(@PathVariable String departmentId,
                                                      @PathVariable String computerId,
                                                      @Valid @RequestBody ComponentRegistrationRequest request) {
    authorize(COMPUTER_MANAGE, departmentId);
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(facilities.registerComponent(actor.orgId(), departmentId, computerId, request, actor.userId()));
}

@PutMapping("/computers/{computerId}/components/{componentId}")
public ComponentResponse updateComponent(@PathVariable String departmentId,
                                         @PathVariable String computerId,
                                         @PathVariable String componentId,
                                         @Valid @RequestBody ComponentUpdateRequest request) {
    authorize(COMPUTER_MANAGE, departmentId);
    return facilities.updateComponent(actor.orgId(), departmentId, computerId, componentId, request);
}
```

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityServiceTest test`
Expected: PASS.

- [ ] **Step 7: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/FacilityService/src/main/java/com/mems/dto/ComponentRegistrationRequest.java backend/FacilityService/src/main/java/com/mems/dto/ComponentUpdateRequest.java backend/FacilityService/src/main/java/com/mems/service/FacilityService.java backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java backend/FacilityService/src/test/java/com/mems/service/FacilityServiceTest.java
git commit -m "feat(facility): dang ky va lap linh kien theo serial"
```

---

### Task 7: Kho — danh mục phụ kiện, nhập kho, sổ nhập xuất, tổng hợp

**Files:**
- Create: `backend/FacilityService/src/main/java/com/mems/dto/StockItemRequest.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/StockItemResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/StockItemImportRequest.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ComponentImportRequest.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/ImportComponentItem.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/StockMovementResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/StockSummaryResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/dto/PageResponse.java`
- Create: `backend/FacilityService/src/main/java/com/mems/service/StockService.java`
- Create: `backend/FacilityService/src/main/java/com/mems/controller/FacilityStockController.java`
- Test: `backend/FacilityService/src/test/java/com/mems/service/FacilityStockServiceTest.java`

**Interfaces:**
- Consumes: `FacilityHeadGuard` (Task 4), schema (Task 1), quyền `facility.stock.view/manage` (Task 2).
- Produces: `StockService.importComponents`, `importItem`, `createItem`, `updateItem`, `listComponents`, `listItems`, `summary`, `movements`; các route `/facility/stock/**`.

- [ ] **Step 1: Viết test đỏ**

```java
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
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityStockServiceTest test`
Expected: FAIL compile.

- [ ] **Step 3: Viết DTO**

```java
package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StockItemRequest(@NotBlank @Size(max = 50) String itemCode,
                               @NotBlank @Size(max = 200) String name,
                               @Size(max = 100) String category,
                               @Size(max = 100) String brand,
                               @Size(max = 100) String model,
                               @NotBlank @Size(max = 30) String unit,
                               int minimumQuantity) {}
```

```java
package com.mems.dto;

public record StockItemResponse(String id, String itemCode, String name, String category,
                                String brand, String model, String unit, int quantityOnHand,
                                int minimumQuantity, boolean active) {}
```

```java
package com.mems.dto;

public record StockItemImportRequest(int quantity, String note) {}
```

```java
package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record ComponentImportRequest(@NotEmpty List<@Valid ImportComponentItem> items) {}
```

```java
package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ImportComponentItem(@NotBlank String componentType,
                                  @Size(max = 100) String brand,
                                  @Size(max = 100) String model,
                                  @NotBlank @Size(max = 100) String serialNumber) {}
```

```java
package com.mems.dto;

import java.time.Instant;

public record StockMovementResponse(String id, String componentId, String stockItemId,
                                    String movementType, int quantity, String repairId,
                                    String stockIssueRequestId, String note, String createdBy,
                                    Instant createdAt) {}
```

```java
package com.mems.dto;

import java.util.List;
import java.util.Map;

public record StockSummaryResponse(Map<String, Long> componentsByStatus,
                                   List<StockItemResponse> itemsBelowMinimum) {}
```

```java
package com.mems.dto;

import java.util.List;

public record PageResponse<T>(List<T> content, int page, int size, long total) {
    public PageResponse {
        content = content == null ? List.of() : content;
    }
}
```

- [ ] **Step 4: Viết StockService**

```java
package com.mems.service;

import com.mems.dto.*;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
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
        jdbc.update("""
            INSERT INTO stock_item(id, org_id, item_code, name, category, brand, model, unit,
                                   quantity_on_hand, minimum_quantity, is_active, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,0,?,TRUE,?,?)
            """, id, orgId, request.itemCode().trim(), request.name().trim(), trim(request.category()),
            trim(request.brand()), trim(request.model()), request.unit().trim(),
            request.minimumQuantity(), now, now);
        return requireItem(orgId, id);
    }

    @Transactional
    public StockItemResponse updateItem(String orgId, String itemId, StockItemRequest request) {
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
            serials.add(serial);
            types.add(item.componentType() == null ? "" : item.componentType().trim().toUpperCase(Locale.ROOT));
        }
        if (new HashSet<>(serials).size() != serials.size()) {
            throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        }
        for (String serial : serials) {
            Integer duplicates = jdbc.queryForObject(
                "SELECT COUNT(*) FROM computer_component WHERE org_id=? AND serial_number=?",
                Integer.class, orgId, serial);
            if (duplicates != null && duplicates > 0) throw new AppException(ErrorCode.SERIAL_DUPLICATE);
        }
        Timestamp now = Timestamp.from(Instant.now());
        for (int i = 0; i < items.size(); i++) {
            String type = types.get(i);
            if (!COMPONENT_TYPES.contains(type)) throw new AppException(ErrorCode.VALIDATION_ERROR);
            ImportComponentItem item = items.get(i);
            String id = UUID.randomUUID().toString();
            jdbc.update("""
                INSERT INTO computer_component(id, org_id, equipment_id, component_type, brand, model,
                                               serial_number, status, created_at, updated_at)
                VALUES (?,?,NULL,?,?,?,?,'IN_STOCK',?,?)
                """, id, orgId, type, trim(item.brand()), trim(item.model()), serials.get(i), now, now);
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
```

- [ ] **Step 5: Viết controller và định tuyến**

`FacilityStockController.java`:

```java
package com.mems.controller;

import com.mems.dto.*;
import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.StockService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Kho dùng chung: xem cho người có quyền, nhập kho và quản lý danh mục cho Trưởng phòng CSVC. */
@RestController
@RequestMapping("/facility/stock")
@PreAuthorize("isAuthenticated()")
public class FacilityStockController {
    private static final String MODULE = "FACILITY_MANAGEMENT";
    private static final Set<String> STOCK_VIEW = Set.of(
        "facility.stock.view", "facility.manage");

    private final StockService stock;
    private final Actor actor;
    private final OrganizationModuleGuard modules;
    private final FacilityHeadGuard heads;

    public FacilityStockController(StockService stock, Actor actor,
                                   OrganizationModuleGuard modules, FacilityHeadGuard heads) {
        this.stock = stock;
        this.actor = actor;
        this.modules = modules;
        this.heads = heads;
    }

    @GetMapping("/components")
    public List<ComponentResponse> components(@RequestParam(required = false) String status,
                                              @RequestParam(required = false) String type,
                                              @RequestParam(required = false) String q) {
        authorizeRead();
        return stock.listComponents(actor.orgId(), status, type, q);
    }

    @GetMapping("/items")
    public List<StockItemResponse> items() {
        authorizeRead();
        return stock.listItems(actor.orgId());
    }

    @PostMapping("/items")
    public ResponseEntity<StockItemResponse> createItem(@Valid @RequestBody StockItemRequest request) {
        authorizeManage();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(stock.createItem(actor.orgId(), request));
    }

    @PutMapping("/items/{itemId}")
    public StockItemResponse updateItem(@PathVariable String itemId,
                                        @Valid @RequestBody StockItemRequest request) {
        authorizeManage();
        return stock.updateItem(actor.orgId(), itemId, request);
    }

    @PostMapping("/components/import")
    public Map<String, Integer> importComponents(@Valid @RequestBody ComponentImportRequest request) {
        authorizeManage();
        int created = stock.importComponents(actor.orgId(), actor.userId(), request.items());
        return Map.of("created", created);
    }

    @PostMapping("/items/{itemId}/import")
    public StockItemResponse importItem(@PathVariable String itemId,
                                        @Valid @RequestBody StockItemImportRequest request) {
        authorizeManage();
        return stock.importItem(actor.orgId(), itemId, request.quantity(), request.note(), actor.userId());
    }

    @GetMapping("/summary")
    public StockSummaryResponse summary() {
        authorizeRead();
        return stock.summary(actor.orgId());
    }

    @GetMapping("/movements")
    public PageResponse<StockMovementResponse> movements(
            @RequestParam(required = false) String componentId,
            @RequestParam(required = false) String stockItemId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        authorizeRead();
        return stock.movements(actor.orgId(), componentId, stockItemId, from, to, page, size);
    }

    private void authorizeRead() {
        modules.requireModuleReadable(actor.orgId(), MODULE);
        actor.requireAnyPermissionIn(STOCK_VIEW, actor.departmentId());
    }

    private void authorizeManage() {
        modules.requireModuleForWrite(actor.orgId(), MODULE);
        actor.requirePermissionIn("facility.stock.manage", actor.departmentId());
        heads.requireFacilityHead(actor.orgId());
    }
}
```

Route `/facility/**` đã khai báo `authenticated()` ở Task 4.

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `cd backend/FacilityService && ./mvnw -o -q -Dtest=FacilityStockServiceTest,FacilityServiceTest,FacilityHeadGuardTest test`
Expected: PASS.

- [ ] **Step 7: Commit (chỉ khi chủ dự án yêu cầu)**

```bash
git add backend/FacilityService/src/main/java/com/mems/dto backend/FacilityService/src/main/java/com/mems/service/StockService.java backend/FacilityService/src/main/java/com/mems/controller/FacilityStockController.java backend/FacilityService/src/test/java/com/mems/service/FacilityStockServiceTest.java
git commit -m "feat(facility): kho dung chung, nhap kho va so nhap xuat"
```

---

### Task 8: Rà soát cuối Plan 1

**Files:** không tạo mới.

- [ ] **Step 1: Chạy toàn bộ test 3 service**

```bash
(cd backend/FacilityService && ./mvnw -o -q test)
(cd backend/PeopleService && ./mvnw -o -q test)
(cd backend/IdentityService && ./mvnw -o -q test)
```

Expected: BUILD SUCCESS, toàn bộ test PASS. Nếu Identity/People có test cũ hỏng do thiếu DB MySQL, ghi rõ test nào hỏng và lý do — không sửa test để "xanh".

- [ ] **Step 2: Kiểm tra ma trận quyền**

Đối chiếu từng endpoint mới với bảng §5 của spec:

| Endpoint | Quyền | Head guard |
| --- | --- | --- |
| `GET /facility/stock/components`, `/items`, `/summary`, `/movements` | `facility.stock.view` (fallback `facility.manage`) | Không |
| `POST /facility/stock/items`, `PUT /items/{id}` | `facility.stock.manage` | Có |
| `POST /facility/stock/components/import`, `/items/{id}/import` | `facility.stock.manage` | Có |
| `GET/POST/PUT /computers/**` cấp phòng ban | `facility.computer.manage` / view fallback | Không |
| `GET /facility/me/facility-head` | Đăng nhập | — |

Expected: khớp bảng; ghi lại lệch (nếu có) trước khi sang Plan 2.

- [ ] **Step 3: Ghi chú handoff**

Tạo mục ngắn trong PR/chat (không tạo file mới nếu chủ dự án không yêu cầu):

- Đã thêm migration 60 (Facility) và 61 (People) — **chưa chạy trên live**.
- Tổ chức cũ cần chạy 61 để chức danh Trưởng phòng nhận 4 mã quản trị.
- Frontend Plan 4 sẽ dùng `GET /facility/me/facility-head` để ẩn/hiện thao tác Trưởng phòng.

- [ ] **Step 4: Commit (chỉ khi chủ dự án yêu cầu)**

Không có file mới; nếu các bước trước đã commit, không cần commit thêm.

---

## Self-Review (đã chạy)

**Spec coverage — Plan 1 (mục 11 bước 1–5):**
- Bước 1 khảo sát: đã làm trong quá trình soạn plan (migration, People, Schedule, frontend).
- Bước 2 quyền: Task 2 + Task 3.
- Bước 3 schema: Task 1.
- Bước 4 máy + linh kiện serial: Task 5 + Task 6.
- Bước 5 kho: Task 7.
- Các mục 6–15 và frontend thuộc Plan 2–4 (đã ghi trong “Chuỗi plan”), không phải thiếu của Plan 1.

**Placeholder scan:** không còn “TBD/TODO/tương tự Task N”; mọi step có code/lệnh cụ thể.

**Type consistency:**
- `ComputerResponse`, `ComponentResponse`, `StockItemResponse`, `PageResponse` dùng thống nhất giữa service/controller/test.
- `EquipmentRequest` giữ constructor 6 tham số để test cũ biên dịch; constructor 7 tham số dùng cho serial.
- `RoomResponse` giữ constructor 8 tham số (computerCount=0) để các call site cũ không vỡ.
- `StockSummaryResponse.itemsBelowMinimum()` khớp test Task 7.

**Rủi ro đã biết (ghi để Plan 2 xử lý):**
- Notification chưa có ở Plan 1 (thuộc Plan 2).
- Yêu cầu xuất kho, duyệt kho, chi phí, leo thang chưa có API (Plan 2–3), dù bảng đã tạo ở Task 1.
- `equipment.department_id` có trên DB live (migration 37) nhưng không có trong file DDL gốc; code hiện tại đã dựa vào cột này, không thay đổi.
