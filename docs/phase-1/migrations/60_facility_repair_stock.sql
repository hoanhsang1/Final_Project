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
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics
      WHERE table_schema=DATABASE() AND table_name='incident_report' AND index_name='idx_incident_assigned') THEN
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
