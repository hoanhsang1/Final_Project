-- 62_single_org_setup.sql
-- Chuyển MEMS sang mô hình Single Organization Deployment + Setup Process + Module Configuration.
-- Chạy trên database: mems_identity_db

-- 1. Bổ sung thông tin tổ chức (địa chỉ) và trạng thái hoàn tất cài đặt (Setup Process)
ALTER TABLE `organization`
  ADD COLUMN `address` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `contact_phone`,
  ADD COLUMN `setup_completed` tinyint(1) NOT NULL DEFAULT 0 AFTER `status`,
  ADD COLUMN `setup_completed_at` datetime(3) DEFAULT NULL AFTER `setup_completed`;

-- 2. Cho phép OWNER bật/tắt tất cả các module chuẩn trong quá trình cài đặt & cấu hình
UPDATE `module` SET `is_core` = 0;

-- 3. Chỉ giữ 4 module chuẩn được hỗ trợ thực thi bởi các service hiện tại
UPDATE `module`
SET `is_active` = 0
WHERE `code` NOT IN (
  'STUDENT_MANAGEMENT',
  'SCHEDULE_MANAGEMENT',
  'FACILITY_MANAGEMENT',
  'TEACHER_ASSIGNMENT'
);
