-- =============================================================================
-- MEMS Facility DB — Migration 60: phân công xử lý sự cố thiết bị.
-- Target: MySQL 8.0+, database mems_facility_db.
-- Additive + idempotent: chạy được cả khi `incident_report` đã có cột (bootstrap
-- bù cột từ test schema) lẫn khi còn nguyên DDL gốc `04_facility_db.sql`.
-- Không sửa dữ liệu cũ; sự cố đang mở chỉ chưa có người được phân công.
-- =============================================================================
USE mems_facility_db;

-- assigned_to: người được phân công xử lý (tham chiếu mềm Identity account).
SET @has_col := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'incident_report'
    AND column_name = 'assigned_to');
SET @ddl := IF(@has_col = 0,
  'ALTER TABLE incident_report ADD COLUMN assigned_to CHAR(36) NULL AFTER reported_by',
  'SELECT 1');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- assigned_at: thời điểm phân công.
SET @has_col := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'incident_report'
    AND column_name = 'assigned_at');
SET @ddl := IF(@has_col = 0,
  'ALTER TABLE incident_report ADD COLUMN assigned_at DATETIME(3) NULL AFTER assigned_to',
  'SELECT 1');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- resolved_by: người bấm "Đã xử lý" (khác reported_by).
SET @has_col := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'incident_report'
    AND column_name = 'resolved_by');
SET @ddl := IF(@has_col = 0,
  'ALTER TABLE incident_report ADD COLUMN resolved_by CHAR(36) NULL AFTER resolved_at',
  'SELECT 1');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Hàng đợi "Việc của tôi" + lọc theo người được phân công.
SET @has_idx := (SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'incident_report'
    AND index_name = 'idx_incident_assignee');
SET @ddl := IF(@has_idx = 0,
  'CREATE INDEX idx_incident_assignee ON incident_report (org_id, assigned_to, status)',
  'SELECT 1');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
