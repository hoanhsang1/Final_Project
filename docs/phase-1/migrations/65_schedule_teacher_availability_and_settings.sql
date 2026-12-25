-- Migration 65: Org schedule settings, availability approval workflow & ad-hoc unavailability
-- (ScheduleService / mems_schedule_db)
--
-- Rollback (nếu cần):
--   DROP TABLE IF EXISTS teacher_unavailable_time;
--   DROP TABLE IF EXISTS org_schedule_setting;
--   ALTER TABLE teacher_availability
--     DROP CHECK chk_teacher_availability_status,
--     DROP INDEX idx_teacher_availability_status,
--     DROP COLUMN reject_reason,
--     DROP COLUMN approved_at,
--     DROP COLUMN approved_by,
--     DROP COLUMN requested_by,
--     DROP COLUMN reason,
--     DROP COLUMN status;

USE mems_schedule_db;

-- 1. Cài đặt thời gian học cấp tổ chức (mặc định T2–T7, ca Sáng < 12:00, Chiều < 18:00, Tối >= 18:00)
CREATE TABLE IF NOT EXISTS org_schedule_setting (
  org_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  allowed_weekdays VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1,2,3,4,5,6',
  morning_end_time TIME NOT NULL DEFAULT '12:00:00',
  afternoon_end_time TIME NOT NULL DEFAULT '18:00:00',
  updated_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_oss_shift_order CHECK (morning_end_time < afternoon_end_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Mở rộng teacher_availability thêm cột duyệt (dữ liệu cũ mặc định APPROVED)
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teacher_availability' AND COLUMN_NAME = 'status'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE teacher_availability
     ADD COLUMN status VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''APPROVED'' AFTER kind,
     ADD COLUMN reason VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL AFTER status,
     ADD COLUMN requested_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL AFTER reason,
     ADD COLUMN approved_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL AFTER requested_by,
     ADD COLUMN approved_at DATETIME(3) NULL AFTER approved_by,
     ADD COLUMN reject_reason VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL AFTER approved_at',
  'SELECT ''teacher_availability approval columns already exist'' AS info'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @chk_exists := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teacher_availability'
    AND CONSTRAINT_NAME = 'chk_teacher_availability_status'
);
SET @sql := IF(@chk_exists = 0,
  'ALTER TABLE teacher_availability ADD CONSTRAINT chk_teacher_availability_status CHECK (status IN (''PENDING'', ''APPROVED'', ''REJECTED''))',
  'SELECT ''chk_teacher_availability_status already exists'' AS info'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teacher_availability'
    AND INDEX_NAME = 'idx_teacher_availability_status'
);
SET @sql := IF(@idx_exists = 0,
  'CREATE INDEX idx_teacher_availability_status ON teacher_availability (org_id, status, teacher_id)',
  'SELECT ''idx_teacher_availability_status already exists'' AS info'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3. Lịch bận đột xuất theo ngày/giờ cụ thể
CREATE TABLE IF NOT EXISTS teacher_unavailable_time (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  org_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  teacher_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  start_at DATETIME(3) NOT NULL,
  end_at DATETIME(3) NOT NULL,
  reason VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  status VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  requested_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  approved_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  approved_at DATETIME(3) NULL,
  reject_reason VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_tut_lookup (org_id, teacher_id, status, start_at, end_at),
  KEY idx_tut_status (org_id, status),
  CONSTRAINT chk_tut_range CHECK (end_at > start_at),
  CONSTRAINT chk_tut_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed mặc định T2–T7 cho tổ chức hiện có (idempotent)
INSERT IGNORE INTO org_schedule_setting (org_id, allowed_weekdays, morning_end_time, afternoon_end_time)
SELECT id, '1,2,3,4,5,6', '12:00:00', '18:00:00' FROM mems_identity_db.organization;
