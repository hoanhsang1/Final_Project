CREATE TABLE IF NOT EXISTS classroom (
 id VARCHAR(36) PRIMARY KEY, org_id VARCHAR(36),department_id VARCHAR(36),
 code VARCHAR(50),name VARCHAR(200),building VARCHAR(100),floor VARCHAR(20),
 capacity INT,room_type VARCHAR(20),status VARCHAR(20),deleted_at TIMESTAMP,
 created_at TIMESTAMP,updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS equipment (
 id VARCHAR(36) PRIMARY KEY,org_id VARCHAR(36),department_id VARCHAR(36),room_id VARCHAR(36),
 asset_code VARCHAR(50),serial_number VARCHAR(100),name VARCHAR(200),equipment_type VARCHAR(100),purchase_date DATE,
 status VARCHAR(20),deleted_at TIMESTAMP,created_at TIMESTAMP,updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS incident_report (
 id VARCHAR(36) PRIMARY KEY,org_id VARCHAR(36),equipment_id VARCHAR(36),reported_by VARCHAR(36),
 description VARCHAR(2000),photo_url VARCHAR(500),status VARCHAR(20),
 assigned_to VARCHAR(36),assigned_at TIMESTAMP,started_at TIMESTAMP,
 escalation_level INT DEFAULT 0,last_escalated_at TIMESTAMP,
 resolved_at TIMESTAMP,created_at TIMESTAMP,updated_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS equipment_status_log (
 id VARCHAR(36) PRIMARY KEY,equipment_id VARCHAR(36),incident_report_id VARCHAR(36),
 changed_by VARCHAR(36),old_status VARCHAR(20),new_status VARCHAR(20),reason VARCHAR(500),
 changed_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS outbox_event (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 event_id VARCHAR(36) NOT NULL,
 aggregate_type VARCHAR(40) NOT NULL,
 aggregate_id VARCHAR(36) NOT NULL,
 aggregate_version BIGINT,
 event_type VARCHAR(80) NOT NULL,
 event_version INT NOT NULL DEFAULT 1,
 organization_id VARCHAR(36) NOT NULL,
 correlation_id VARCHAR(36),
 payload LONGTEXT NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
 attempts INT NOT NULL DEFAULT 0,
 next_attempt_at TIMESTAMP NOT NULL,
 locked_until TIMESTAMP,
 last_error VARCHAR(1000),
 replayed_at TIMESTAMP,
 replayed_by VARCHAR(36),
 created_at TIMESTAMP NOT NULL,
 published_at TIMESTAMP,
 UNIQUE (event_id)
);

-- Migration 60: linh kiện máy tính, kho, sửa chữa, chi phí, leo thang, nhật ký sự kiện.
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
