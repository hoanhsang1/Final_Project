-- =====================================================================
-- MEMS - Gỡ dữ liệu mẫu D2-D5 (đối ứng với seed-d2-d5.sql)
-- =====================================================================
-- CHỈ chạy trên 4 schema mems_e2e_*; KHÔNG chạy trên mems_* thật.
-- Xóa đúng id tiền tố riêng, không đụng dữ liệu của seed-e2e.sql
-- (auto-schedule); riêng dòng organization_module bật thêm cho D2/D3 được trả về baseline.
-- Chạy trước khi nạp lại seed, hoặc khi muốn về baseline D5.
-- =====================================================================
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Tra lai trang thai module nhu baseline seed-e2e.sql (org 1 khong co dong nay)
DELETE FROM mems_e2e_identity_db.organization_module
 WHERE org_id='eeeeeeee-0000-4000-8000-000000000001'
   AND module_code='STUDENT_MANAGEMENT';

-- D3: bỏ ghi danh trước, rồi mới xóa học sinh/lớp
DELETE FROM mems_e2e_people_db.class_student
 WHERE student_id LIKE 'eeeeeeee-999a-%';

-- D4: thông báo mẫu
DELETE FROM mems_e2e_people_db.notification
 WHERE id LIKE 'eeeeeeee-d111-%';

-- D2: xóa môn trong CTĐT trước, rồi tới CTĐT
DELETE FROM mems_e2e_people_db.curriculum_subject
 WHERE curriculum_id LIKE 'eeeeeeee-c111-%';
DELETE FROM mems_e2e_people_db.curriculum
 WHERE id LIKE 'eeeeeeee-c111-%';

DELETE FROM mems_e2e_people_db.student
 WHERE id LIKE 'eeeeeeee-999a-%';
DELETE FROM mems_e2e_people_db.school_class
 WHERE id IN ('eeeeeeee-bbbb-4bbb-8bbb-000000000011',
              'eeeeeeee-bbbb-4bbb-8bbb-000000000012');

SELECT 'curriculum'      AS entity, COUNT(*) AS n FROM mems_e2e_people_db.curriculum      WHERE id LIKE 'eeeeeeee-c111-%'
UNION ALL SELECT 'curriculum_subject', COUNT(*) FROM mems_e2e_people_db.curriculum_subject WHERE curriculum_id LIKE 'eeeeeeee-c111-%'
UNION ALL SELECT 'student_moi',        COUNT(*) FROM mems_e2e_people_db.student            WHERE id LIKE 'eeeeeeee-999a-%'
UNION ALL SELECT 'lop_10Y_10W',        COUNT(*) FROM mems_e2e_people_db.school_class       WHERE id IN ('eeeeeeee-bbbb-4bbb-8bbb-000000000011','eeeeeeee-bbbb-4bbb-8bbb-000000000012')
UNION ALL SELECT 'class_student_moi',  COUNT(*) FROM mems_e2e_people_db.class_student      WHERE student_id LIKE 'eeeeeeee-999a-%'
UNION ALL SELECT 'notification',       COUNT(*) FROM mems_e2e_people_db.notification       WHERE id LIKE 'eeeeeeee-d111-%';
