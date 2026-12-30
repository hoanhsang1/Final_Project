-- Migration 72: Gói quyền linh hoạt (Permission Package) & Việt hóa Permission Catalog.
-- Additive & idempotent (MySQL 8.0). Giữ nguyên permission code, không làm mất quyền hiện có.

USE mems_identity_db;

DELIMITER $$
DROP PROCEDURE IF EXISTS mems_m72_add_col$$
CREATE PROCEDURE mems_m72_add_col(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_ddl VARCHAR(500))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_col
    ) THEN
        SET @sql = CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN ', p_ddl);
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

CALL mems_m72_add_col('permission', 'name_vi', '`name_vi` VARCHAR(200) NULL AFTER `description`');
CALL mems_m72_add_col('permission', 'is_active', '`is_active` BOOLEAN NOT NULL DEFAULT TRUE AFTER `allowed_scopes`');

CALL mems_m72_add_col('permission_bundle', 'org_id', '`org_id` CHAR(36) NULL AFTER `id`');
CALL mems_m72_add_col('permission_bundle', 'scope_type', '`scope_type` VARCHAR(20) NOT NULL DEFAULT ''DEPARTMENT'' AFTER `allowed_scopes`');
CALL mems_m72_add_col('permission_bundle', 'is_active', '`is_active` BOOLEAN NOT NULL DEFAULT TRUE AFTER `scope_type`');
CALL mems_m72_add_col('permission_bundle', 'is_system', '`is_system` BOOLEAN NOT NULL DEFAULT FALSE AFTER `is_active`');
CALL mems_m72_add_col('permission_bundle', 'created_by', '`created_by` CHAR(36) NULL AFTER `is_system`');
CALL mems_m72_add_col('permission_bundle', 'updated_by', '`updated_by` CHAR(36) NULL AFTER `created_by`');
CALL mems_m72_add_col('permission_bundle', 'updated_at', '`updated_at` TIMESTAMP NULL AFTER `created_at`');

DROP PROCEDURE IF EXISTS mems_m72_add_col;

UPDATE permission_bundle
SET is_system = TRUE,
    is_active = TRUE,
    scope_type = CASE WHEN code = 'ACADEMIC_MANAGEMENT' THEN 'ORGANIZATION' ELSE 'DEPARTMENT' END
WHERE code IN ('HR_MANAGEMENT', 'ACADEMIC_MANAGEMENT', 'SCHEDULE_MANAGEMENT', 'FACILITY_MANAGEMENT');
