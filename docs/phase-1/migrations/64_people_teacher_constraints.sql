-- Migration 64: Teacher constraints & subject priority (PeopleService / mems_people_db)
-- Mục đích:
--   1. Bổ sung cột priority (1 = Chính / ưu tiên cao, 2 = Phụ / có thể dạy thay) vào teacher_subject.
--   2. Tạo bảng teacher_workload_default (định mức mặc định theo CO_HUU / THINH_GIANG của tổ chức).
--   3. Tạo bảng teacher_constraint (ghi đè định mức riêng cho từng giáo viên).
--
-- Rollback (nếu cần):
--   DROP TABLE IF EXISTS teacher_constraint;
--   DROP TABLE IF EXISTS teacher_workload_default;
--   ALTER TABLE teacher_subject DROP CHECK chk_teacher_subject_priority;
--   ALTER TABLE teacher_subject DROP COLUMN priority;

USE mems_people_db;

-- 1. Thêm cột priority vào teacher_subject (idempotent)
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teacher_subject' AND COLUMN_NAME = 'priority'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE teacher_subject ADD COLUMN priority TINYINT NOT NULL DEFAULT 1 AFTER source',
  'SELECT ''teacher_subject.priority already exists'' AS info'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @chk_exists := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teacher_subject'
    AND CONSTRAINT_NAME = 'chk_teacher_subject_priority'
);
SET @sql := IF(@chk_exists = 0,
  'ALTER TABLE teacher_subject ADD CONSTRAINT chk_teacher_subject_priority CHECK (priority IN (1, 2))',
  'SELECT ''chk_teacher_subject_priority already exists'' AS info'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Bảng định mức mặc định theo loại hợp đồng
CREATE TABLE IF NOT EXISTS teacher_workload_default (
  org_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  contract_type VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  max_periods_per_day INT NOT NULL,
  max_periods_per_week INT NOT NULL,
  max_consecutive_periods INT NOT NULL,
  min_break_minutes INT NOT NULL,
  updated_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (org_id, contract_type),
  CONSTRAINT chk_twd_contract CHECK (contract_type IN ('CO_HUU', 'THINH_GIANG')),
  CONSTRAINT chk_twd_max_day CHECK (max_periods_per_day BETWEEN 1 AND 16),
  CONSTRAINT chk_twd_max_week CHECK (max_periods_per_week >= max_periods_per_day AND max_periods_per_week <= 80),
  CONSTRAINT chk_twd_max_consec CHECK (max_consecutive_periods BETWEEN 1 AND max_periods_per_day),
  CONSTRAINT chk_twd_min_break CHECK (min_break_minutes BETWEEN 0 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng ghi đè định mức riêng cho từng giáo viên
CREATE TABLE IF NOT EXISTS teacher_constraint (
  user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  org_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  max_periods_per_day INT NULL,
  max_periods_per_week INT NULL,
  max_consecutive_periods INT NULL,
  min_break_minutes INT NULL,
  note VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  updated_by CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, org_id),
  CONSTRAINT fk_teacher_constraint_profile
    FOREIGN KEY (user_id, org_id) REFERENCES teacher_profile (user_id, org_id) ON DELETE CASCADE,
  CONSTRAINT chk_tc_max_day CHECK (max_periods_per_day IS NULL OR (max_periods_per_day BETWEEN 1 AND 16)),
  CONSTRAINT chk_tc_max_week CHECK (
    max_periods_per_week IS NULL OR (max_periods_per_week BETWEEN 1 AND 80)
  ),
  CONSTRAINT chk_tc_week_ge_day CHECK (
    max_periods_per_day IS NULL OR max_periods_per_week IS NULL OR max_periods_per_week >= max_periods_per_day
  ),
  CONSTRAINT chk_tc_max_consec CHECK (
    max_consecutive_periods IS NULL OR (max_consecutive_periods BETWEEN 1 AND 16)
  ),
  CONSTRAINT chk_tc_min_break CHECK (
    min_break_minutes IS NULL OR (min_break_minutes BETWEEN 0 AND 180)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed định mức mặc định cho tổ chức hiện có (idempotent)
INSERT IGNORE INTO teacher_workload_default
  (org_id, contract_type, max_periods_per_day, max_periods_per_week, max_consecutive_periods, min_break_minutes)
SELECT id, 'CO_HUU', 6, 20, 4, 15 FROM mems_identity_db.organization;

INSERT IGNORE INTO teacher_workload_default
  (org_id, contract_type, max_periods_per_day, max_periods_per_week, max_consecutive_periods, min_break_minutes)
SELECT id, 'THINH_GIANG', 4, 12, 3, 15 FROM mems_identity_db.organization;
