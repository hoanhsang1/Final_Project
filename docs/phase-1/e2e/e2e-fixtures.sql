-- Fixture e2e, áp SAU seed-e2e.sql (bootstrap-e2e.sh đã tạo position "Giao vu" cho 2 org).
-- Vì sao cần: clone schema chỉ copy cấu trúc nên role/permission trống; ScheduleService
-- chặn role OWNER nên cần tài khoản giáo vụ cho cả 2 org (T9 kiểm cách ly chéo org).

-- 1) Giáo vụ org2. Tên e2e2_* để không lọt vào phép đếm `username LIKE 'e2e\_%'` của T1.
INSERT IGNORE INTO mems_e2e_identity_db.account(id,org_id,username,email,password_hash,status,created_at,updated_at)
VALUES ('eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa32','eeeeeeee-0000-4000-8000-000000000002','e2e2_staff',
 'e2e2_staff@e2e.local','$2a$10$Ses5R5yp7tEifYd3bwbLV.vRv2O6hx3PGtHiJDX8A2WTsLpew7fBa','active',NOW(3),NOW(3));

-- 2) Role STAFF do DepartmentAccessSeeder tạo lúc service khởi động, mà fixture chạy trước đó.
INSERT IGNORE INTO mems_e2e_identity_db.role(code,name,scope,description)
VALUES ('STAFF','STAFF','organization','Department access: STAFF');

-- 3) account_role: seed trỏ role_id cứng 9/10/11/35 (bảng role chỉ có 1..7) → map theo code.
DELETE FROM mems_e2e_identity_db.account_role;
INSERT INTO mems_e2e_identity_db.account_role(account_id, role_id, assigned_at)
SELECT a.id, r.id, NOW(3) FROM mems_e2e_identity_db.account a
JOIN mems_identity_db.role r ON r.code = CASE
  WHEN a.username='e2e_student' THEN 'STUDENT'
  WHEN a.username IN ('e2e_teacher1','e2e_teacher2','e2e_teacher3','e2e_teacher4') THEN 'TEACHER'
  WHEN a.username IN ('e2e_giao_vu','e2e2_staff') THEN 'ACADEMIC_STAFF'
  ELSE 'ORG_OWNER' END
WHERE a.username LIKE 'e2e%';

-- Giáo vụ phải có thêm role STAFF: AccessProfileService chỉ lấy quyền theo chức vụ
-- (PeopleService) khi roles chứa MANAGER/STAFF; thiếu thì token chỉ có bộ quyền UPPER
-- của role_permission và thiếu class.view/student.view.
INSERT IGNORE INTO mems_e2e_identity_db.account_role(account_id, role_id, assigned_at)
SELECT a.id, r.id, NOW(3) FROM mems_e2e_identity_db.account a
JOIN mems_e2e_identity_db.role r ON r.code='STAFF'
WHERE a.username IN ('e2e_giao_vu','e2e2_staff');

-- 4) Quyền cho role (role_permission chép từ live chỉ có bộ quyền cũ).
INSERT IGNORE INTO mems_e2e_identity_db.role_permission(role_id, permission_id)
SELECT r.id, p.id FROM mems_e2e_identity_db.role r JOIN mems_e2e_identity_db.permission p
WHERE r.code IN ('ORG_OWNER','ORG_ADMIN');

INSERT IGNORE INTO mems_e2e_identity_db.role_permission(role_id, permission_id)
SELECT r.id, p.id FROM mems_e2e_identity_db.role r JOIN mems_e2e_identity_db.permission p
WHERE r.code='TEACHER' AND p.code IN ('schedule.self_view','class.self_view');

INSERT IGNORE INTO mems_e2e_identity_db.role_permission(role_id, permission_id)
SELECT r.id, p.id FROM mems_e2e_identity_db.role r JOIN mems_e2e_identity_db.permission p
WHERE r.code='STUDENT' AND p.code IN ('student.self_view','class.self_view','schedule.self_view');

-- 5) Chuỗi bắt buộc của org2 (org2 chưa có phòng ban nào): department → department_member
-- → staff_profile → member_position. Thiếu department_member thì member_position bị FK chặn.
INSERT IGNORE INTO mems_e2e_people_db.department(id,org_id,name,description,created_at)
VALUES ('eeeeeeee-dddd-4ddd-8ddd-ddddddddddd2','eeeeeeee-0000-4000-8000-000000000002',
 'To Hoc vu org2','To phu trach xep lich org2',NOW(3));

INSERT IGNORE INTO mems_e2e_people_db.department_member
 (user_id,org_id,department_id,role,appointed_by,appointed_at,username,status)
VALUES ('eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa32','eeeeeeee-0000-4000-8000-000000000002',
 'eeeeeeee-dddd-4ddd-8ddd-ddddddddddd2','STAFF','eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa21',
 NOW(3),'e2e2_staff','ACTIVE');

INSERT IGNORE INTO mems_e2e_people_db.staff_profile(org_id,user_id,staff_code,full_name,full_name_unaccented,email,created_by,created_at)
VALUES ('eeeeeeee-0000-4000-8000-000000000002','eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa32',
 'E2E-GV2','Giao vu org2','Giao vu org2','e2e2_staff@e2e.local','eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa21',NOW(3));

INSERT IGNORE INTO mems_e2e_people_db.member_position(user_id,position_id,org_id)
VALUES ('eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa32','eeeeeeee-7777-4777-8777-000000000002','eeeeeeee-0000-4000-8000-000000000002');

-- 6) Quyền hiệu lực đọc từ bảng `assignment` (EffectivePermissionsService), không phải
-- member_position. Seed chỉ tạo assignment cho giáo vụ org1 → org2 cần dòng riêng.
INSERT IGNORE INTO mems_e2e_people_db.assignment
 (id,org_id,user_id,position_id,scope_type,department_id,effective_from,effective_to,
  status,assigned_by,created_at,reason)
VALUES ('eeeeeeee-1234-4abc-9def-000000000032','eeeeeeee-0000-4000-8000-000000000002',
 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa32','eeeeeeee-7777-4777-8777-000000000002',
 'ORGANIZATION',NULL,NOW(3),NULL,'ACTIVE','eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa21',
 NOW(3),'E2E giao vu org2');

-- 7) Hash bcrypt trong db.sql không khớp `Sample@123456` → ghi lại cho mọi account e2e.
UPDATE mems_e2e_identity_db.account
SET password_hash='$2a$10$Ses5R5yp7tEifYd3bwbLV.vRv2O6hx3PGtHiJDX8A2WTsLpew7fBa'
WHERE username LIKE 'e2e%';
