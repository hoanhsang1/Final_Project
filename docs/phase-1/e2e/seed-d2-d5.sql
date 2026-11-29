-- =====================================================================
-- MEMS - Seed bo sung cho backlog D2-D5 (mon hoc/CTDT, ghi danh, thong bao)
-- =====================================================================
-- CHI chay tren 4 schema mems_e2e_* (mems_e2e_identity_db, mems_e2e_people_db,
-- mems_e2e_schedule_db, mems_e2e_facility_db). KHONG chay tren mems_* that.
-- Phai chay SAU docs/phase-1/e2e/seed-e2e.sql (seed co ban da co org, tai
-- khoan, 6 mon, 10 lop, 95 hoc sinh, phong hoc, ca hoc).
--
-- Idempotent: chay lai nhieu lan khong loi, khong tao trung.
-- Id tien to rieng, de don dep bang rollback-d2-d5.sql:
--   eeeeeeee-c111-4c11-8c11-...  curriculum
--   eeeeeeee-999a-499a-899a-...  student moi
--   eeeeeeee-bbbb-4bbb-8bbb-...011/012  school_class (10Y/10W)
--   eeeeeeee-d111-4d11-8d11-...  notification
-- =====================================================================
-- Cot kieu varchar cua e2e dung utf8mb4_unicode_ci; khai bao ro de bien @... khong bi
-- mac dinh utf8mb4_0900_ai_ci (MySQL 8) gay loi "Illegal mix of collations".
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------- Hang so (phai khop seed-e2e.sql) ----------
SET @org1  := 'eeeeeeee-0000-4000-8000-000000000001';
SET @owner := 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa01';
SET @t1    := 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa11';
SET @self  := 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa05';

-- 6 mon da co trong seed-e2e.sql
SET @sTOAN := 'eeeeeeee-5555-4555-8555-000000000001';
SET @sVAN  := 'eeeeeeee-5555-4555-8555-000000000002';
SET @sLY   := 'eeeeeeee-5555-4555-8555-000000000003';
SET @sANH  := 'eeeeeeee-5555-4555-8555-000000000004';
SET @sTIN  := 'eeeeeeee-5555-4555-8555-000000000005';

-- Lop moi de test D3 (khong dung ten/lop cua kich ban xep lich D5)
SET @cSrc := 'eeeeeeee-bbbb-4bbb-8bbb-000000000011'; -- 10Y: co 3 HS, dung de chuyen di
SET @cDst := 'eeeeeeee-bbbb-4bbb-8bbb-000000000012'; -- 10W: lop dich, dang trong

-- CTDT moi (D2)
SET @cu1 := 'eeeeeeee-c111-4c11-8c11-000000000001'; -- E2E-CURR-TOAN
SET @cu2 := 'eeeeeeee-c111-4c11-8c11-000000000002'; -- E2E-CURR-TIN
SET @cu3 := 'eeeeeeee-c111-4c11-8c11-000000000003'; -- E2E-CURR-ANH (khong hoat dong)

-- =====================================================================
-- 0) Bat module STUDENT_MANAGEMENT cho org 1
-- seed-e2e.sql chi bat SCHEDULE_MANAGEMENT + FACILITY_MANAGEMENT. neu khong
-- co dong nay, D2/D3 bi chan boi OrganizationModuleGuard (MODULE_NOT_ENABLED).
-- =====================================================================
INSERT INTO mems_e2e_identity_db.organization_module(org_id,module_code,status)
VALUES (@org1,'STUDENT_MANAGEMENT','active')
ON DUPLICATE KEY UPDATE status='active', disabled_at=NULL;

-- =====================================================================
-- D2) Chuong trinh dao tao + danh sach mon trong CTDT
-- =====================================================================
INSERT INTO mems_e2e_people_db.curriculum
  (id,org_id,code,name,description,grade_level,major_code,is_active,version,created_by,created_at)
VALUES
  (@cu1,@org1,'E2E-CURR-TOAN','CTDT Toan co ban','Chuong trinh mau de test man hinh CTDT','10','TOAN',1,0,@owner,NOW(3)),
  (@cu2,@org1,'E2E-CURR-TIN','CTDT Tin hoc','Co mon bat buoc phong may tinh','10','TIN',1,0,@owner,NOW(3)),
  (@cu3,@org1,'E2E-CURR-ANH','CTDT Tieng Anh (ngung dung)','De test loc trang thai Ngung dung','10','ANH',0,0,@owner,NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description),
  grade_level=VALUES(grade_level), major_code=VALUES(major_code),
  is_active=VALUES(is_active), updated_by=@owner, updated_at=NOW(3);

INSERT IGNORE INTO mems_e2e_people_db.curriculum_subject
  (curriculum_id,subject_id,sequence_no,required_sessions,session_minutes,theory_hours,practice_hours,is_required,notes)
VALUES
  (@cu1,@sTOAN,1,30,45,30,10,1,'Mon chinh, uu tien xep lich'),
  (@cu1,@sLY  ,2,20,45,15, 5,1,NULL),
  (@cu1,@sVAN ,3,20,45,20, 0,0,'Mon tu chon'),
  (@cu2,@sTIN ,1,30,90,15,20,1,'Bat buoc phong may tinh'),
  (@cu2,@sTOAN,2,15,45,10, 5,1,NULL),
  (@cu3,@sANH ,1,20,45,20, 0,1,NULL);

-- =====================================================================
-- D3) Hoc sinh chua co lop + 2 lop nguon/dich de test ghi danh/chuyen lop
-- =====================================================================
INSERT INTO mems_e2e_people_db.school_class
  (id,org_id,class_code,name,academic_year,status,created_by,created_at,start_date,end_date,subject_id,version,close_state,cancel_state,needs_reassignment)
VALUES
  (@cSrc,@org1,'10Y','Lop 10Y (nguon chuyen lop)','2026-2027','DANG_DIEN_RA',@owner,NOW(3),'2026-12-01','2027-01-31',@sTOAN,0,'NONE','NONE',0),
  (@cDst,@org1,'10W','Lop 10W (dich chuyen lop)','2026-2027','DANG_DIEN_RA',@owner,NOW(3),'2026-12-01','2027-01-31',@sVAN ,0,'NONE','NONE',0)
ON DUPLICATE KEY UPDATE name=VALUES(name), status='DANG_DIEN_RA',
  start_date=VALUES(start_date), end_date=VALUES(end_date),
  subject_id=VALUES(subject_id), close_state='NONE', cancel_state='NONE';

-- 12 hoc sinh moi: 01-08 va 12 chua co lop (de test Ghi danh), 09-11 o 10Y (de test Chuyen lop)
INSERT IGNORE INTO mems_e2e_people_db.student
  (id,org_id,student_code,full_name,date_of_birth,status,created_by,created_at)
SELECT CONCAT('eeeeeeee-999a-499a-899a-',LPAD(n,12,'0')), @org1,
       CONCAT('E2EN',LPAD(n,3,'0')), CONCAT('HS moi ',n), '2010-01-01','active',@owner,NOW(3)
FROM (WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<12) SELECT n FROM seq) s;

INSERT IGNORE INTO mems_e2e_people_db.class_student(class_id,student_id,org_id,enrolled_at)
SELECT @cSrc, CONCAT('eeeeeeee-999a-499a-899a-',LPAD(n,12,'0')), @org1, NOW(3)
FROM (WITH RECURSIVE seq(n) AS (SELECT 9 UNION ALL SELECT n+1 FROM seq WHERE n<11) SELECT n FROM seq) s;

-- =====================================================================
-- D4) Thong bao in-app mau (danh sach, badge so chua doc, doc 1 / doc tat ca)
-- type/title khop IdentityService: ORG_APPROVED, ORG_REJECTED, PASSWORD_RESET
-- =====================================================================
INSERT IGNORE INTO mems_e2e_people_db.notification
  (id,org_id,user_id,type,title,body,entity_type,entity_id,read_at,created_at)
VALUES
  ('eeeeeeee-d111-4d11-8d11-000000000001',@org1,@owner,'ORG_APPROVED','To chuc duoc duyet','To chuc E2E Xep lich da duoc duyet.','ORGANIZATION','eeeeeeee-0000-4000-8000-000000000001',NULL,'2026-11-28 09:00:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000002',@org1,@owner,'PASSWORD_RESET','Mat khau da duoc dat lai','Mat khau cua ban da duoc admin dat lai.','ACCOUNT',@owner,NULL,'2026-11-28 08:30:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000003',@org1,@owner,'ORG_REJECTED','To chuc bi tu choi','To chuc khac da bi tu choi. Ly do: test mau.','ORGANIZATION','eeeeeeee-0000-4000-8000-000000000002','2026-11-28 07:00:00.000','2026-11-28 07:30:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000004',@org1,@owner,'ORG_APPROVED','To chuc duoc duyet','Thong bao cu da doc.','ORGANIZATION','eeeeeeee-0000-4000-8000-000000000001','2026-11-27 16:00:00.000','2026-11-27 16:10:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000005',@org1,@t1,'PASSWORD_RESET','Mat khau da duoc dat lai','Mat khau cua ban da duoc admin dat lai.','ACCOUNT',@t1,NULL,'2026-11-28 08:35:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000006',@org1,@t1,'ORG_APPROVED','To chuc duoc duyet','Thong bao cu da doc.','ORGANIZATION','eeeeeeee-0000-4000-8000-000000000001','2026-11-27 15:00:00.000','2026-11-27 15:10:00.000'),
  ('eeeeeeee-d111-4d11-8d11-000000000007',@org1,@self,'PASSWORD_RESET','Mat khau da duoc dat lai','Mat khau cua ban da duoc admin dat lai.','ACCOUNT',@self,NULL,'2026-11-28 08:40:00.000');

-- =====================================================================
-- Kiem tra nhanh: doi chieu so luong sau khi nap
-- =====================================================================
SELECT 'curriculum'       AS entity, COUNT(*) AS n FROM mems_e2e_people_db.curriculum       WHERE id LIKE 'eeeeeeee-c111-%'
UNION ALL SELECT 'curriculum_subject', COUNT(*) FROM mems_e2e_people_db.curriculum_subject WHERE curriculum_id LIKE 'eeeeeeee-c111-%'
UNION ALL SELECT 'student_moi',        COUNT(*) FROM mems_e2e_people_db.student             WHERE id LIKE 'eeeeeeee-999a-%'
UNION ALL SELECT 'lop_10Y_10W',        COUNT(*) FROM mems_e2e_people_db.school_class        WHERE id = @cSrc OR id = @cDst
UNION ALL SELECT 'class_student_moi',  COUNT(*) FROM mems_e2e_people_db.class_student       WHERE student_id LIKE 'eeeeeeee-999a-%'
UNION ALL SELECT 'notification',       COUNT(*) FROM mems_e2e_people_db.notification        WHERE id LIKE 'eeeeeeee-d111-%';
