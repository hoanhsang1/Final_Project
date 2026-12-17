-- =============================================================================
-- DRAFT ONLY — DO NOT RUN AUTOMATICALLY.
-- MEMS People DB — Migration 61: bổ sung 4 quyền quản trị CSVC (Plan 1 Facility).
-- Target: MySQL 8.0.16+, database mems_people_db.
-- Additive and idempotent. Does NOT drop columns or data.
--
-- Cấp 4 mã facility.stock.manage / facility.repair.assign /
-- facility.repair.approve_cost / facility.repair.settings cho các chức danh
-- đã seed trước đó: Trưởng phòng (DEPT_HEAD), "Trưởng phòng"/"Trưởng phòng ban"
-- và Quản trị viên tổ chức.
--
-- Ghi chú:
--   * Tổ chức seed MỚI không cần migration này: DefaultPositionSeeder đã chứa 4 mã.
--   * Nhân viên CSVC nhận 4 mã vận hành qua bundle FACILITY_MANAGEMENT do
--     IdentityService làm mới mỗi lần khởi động, không cần migration.
--   * position_permission có PK (position_id, permission_code) nên
--     ON DUPLICATE KEY UPDATE giữ câu lệnh chạy lại nhiều lần không lỗi.
-- =============================================================================
USE mems_people_db;

DELIMITER $
DROP PROCEDURE IF EXISTS mems_people_facility_permissions_migration$
CREATE PROCEDURE mems_people_facility_permissions_migration()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema=DATABASE() AND table_name='position' AND column_name='system_code') THEN
    ALTER TABLE `position` ADD COLUMN system_code VARCHAR(50) NULL AFTER name;
  END IF;

  UPDATE `position`
  SET system_code='DEPT_HEAD'
  WHERE deleted_at IS NULL AND system_code IS NULL
    AND scope='DEPARTMENT'
    AND name IN ('Trưởng phòng','Trưởng phòng ban');
END$
CALL mems_people_facility_permissions_migration()$
DROP PROCEDURE mems_people_facility_permissions_migration$
DELIMITER ;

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
