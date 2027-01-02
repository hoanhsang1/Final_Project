-- Migration 73: Chuẩn hóa Chương trình đào tạo chuẩn GDNN (5 cột giờ, Tín chỉ, Khối kiến thức, Chế độ phòng học)
-- Additive & idempotent (MySQL 8.0). Bảo toàn 100% dữ liệu CTĐT, môn học và lớp học hiện tại.

USE mems_people_db;

DELIMITER $$
DROP PROCEDURE IF EXISTS mems_m73_add_col$$
CREATE PROCEDURE mems_m73_add_col(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_ddl VARCHAR(500))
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

DROP PROCEDURE IF EXISTS mems_m73_update_room_req_check$$
CREATE PROCEDURE mems_m73_update_room_req_check()
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE()
          AND table_name = 'subject'
          AND constraint_name = 'chk_subject_room_requirement'
          AND constraint_type = 'CHECK'
    ) THEN
        ALTER TABLE `subject` DROP CHECK `chk_subject_room_requirement`;
    END IF;
    ALTER TABLE `subject`
        ADD CONSTRAINT `chk_subject_room_requirement`
        CHECK (`room_requirement` IN ('ANY', 'THEORY', 'COMPUTER', 'OFF_CAMPUS'));
END$$
DELIMITER ;

-- 1. Metadata chuẩn GDNN trên bảng curriculum
CALL mems_m73_add_col('curriculum', 'admission_target', '`admission_target` VARCHAR(300) NULL AFTER `major_code`');
CALL mems_m73_add_col('curriculum', 'duration_text', '`duration_text` VARCHAR(100) NULL AFTER `admission_target`');
CALL mems_m73_add_col('curriculum', 'total_credits', '`total_credits` DOUBLE NULL AFTER `duration_text`');
CALL mems_m73_add_col('curriculum', 'total_hours', '`total_hours` DOUBLE NULL AFTER `total_credits`');

-- 2. Tín chỉ, Khối kiến thức và Cơ cấu 5 cột giờ trên curriculum_subject
CALL mems_m73_add_col('curriculum_subject', 'credits', '`credits` DOUBLE NULL AFTER `stage_no`');
CALL mems_m73_add_col('curriculum_subject', 'knowledge_block', '`knowledge_block` VARCHAR(40) NOT NULL DEFAULT ''SPECIALIZED'' AFTER `credits`');
CALL mems_m73_add_col('curriculum_subject', 'total_hours', '`total_hours` DOUBLE NULL AFTER `session_minutes`');
CALL mems_m73_add_col('curriculum_subject', 'enterprise_hours', '`enterprise_hours` DOUBLE NULL DEFAULT 0 AFTER `practice_hours`');
CALL mems_m73_add_col('curriculum_subject', 'exam_hours', '`exam_hours` DOUBLE NULL DEFAULT 0 AFTER `enterprise_hours`');

-- 3. Snapshot tín chỉ & giờ đào tạo trên class_subject để phục vụ Xếp lịch tự động và Xét hoàn thành học kỳ
CALL mems_m73_add_col('class_subject', 'credits', '`credits` DOUBLE NULL AFTER `semester_no`');
CALL mems_m73_add_col('class_subject', 'knowledge_block', '`knowledge_block` VARCHAR(40) NULL AFTER `credits`');
CALL mems_m73_add_col('class_subject', 'total_hours', '`total_hours` DOUBLE NULL AFTER `knowledge_block`');
CALL mems_m73_add_col('class_subject', 'theory_hours', '`theory_hours` DOUBLE NULL AFTER `total_hours`');
CALL mems_m73_add_col('class_subject', 'practice_hours', '`practice_hours` DOUBLE NULL AFTER `theory_hours`');
CALL mems_m73_add_col('class_subject', 'enterprise_hours', '`enterprise_hours` DOUBLE NULL AFTER `practice_hours`');
CALL mems_m73_add_col('class_subject', 'exam_hours', '`exam_hours` DOUBLE NULL AFTER `enterprise_hours`');

-- 4. Mở rộng CHECK constraint room_requirement trên subject ('ANY', 'THEORY', 'COMPUTER', 'OFF_CAMPUS')
CALL mems_m73_update_room_req_check();

DROP PROCEDURE IF EXISTS mems_m73_add_col;
DROP PROCEDURE IF EXISTS mems_m73_update_room_req_check;

-- 5. Backfill tổng giờ cho các môn trong CTĐT cũ đã có giờ lý thuyết / thực hành
UPDATE curriculum_subject
SET total_hours = COALESCE(theory_hours, 0) + COALESCE(practice_hours, 0) + COALESCE(enterprise_hours, 0) + COALESCE(exam_hours, 0)
WHERE total_hours IS NULL AND (theory_hours IS NOT NULL OR practice_hours IS NOT NULL);
