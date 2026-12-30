-- Migration 70: Chuẩn hóa mô hình Học kỳ, Khoa quản lý (faculty_department_id) và Tiến độ chuyển học kỳ.
-- Additive & idempotent (MySQL 8.0). Bảo toàn toàn bộ dữ liệu lớp học, CTĐT và lịch học hiện tại.

USE mems_people_db;

DELIMITER $$
DROP PROCEDURE IF EXISTS mems_m70_add_col$$
CREATE PROCEDURE mems_m70_add_col(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_ddl VARCHAR(500))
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

CALL mems_m70_add_col('curriculum', 'faculty_department_id', '`faculty_department_id` CHAR(36) NULL AFTER `org_id`');

CREATE TABLE IF NOT EXISTS curriculum_semester (
    id CHAR(36) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    curriculum_id CHAR(36) NOT NULL,
    semester_no INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL,
    UNIQUE KEY uq_curriculum_semester (curriculum_id, semester_no),
    KEY idx_cs_org_curriculum (org_id, curriculum_id),
    CONSTRAINT chk_curriculum_semester_no CHECK (semester_no >= 1),
    CONSTRAINT fk_cs_curriculum FOREIGN KEY (curriculum_id)
        REFERENCES curriculum(id) ON DELETE CASCADE
);

CALL mems_m70_add_col('curriculum_subject', 'semester_no', '`semester_no` INT NOT NULL DEFAULT 1 AFTER `sequence_no`');

CALL mems_m70_add_col('school_class', 'faculty_department_id', '`faculty_department_id` CHAR(36) NULL AFTER `org_id`');
CALL mems_m70_add_col('school_class', 'current_semester_no', '`current_semester_no` INT NOT NULL DEFAULT 1 AFTER `academic_year`');

CALL mems_m70_add_col('class_subject', 'semester_no', '`semester_no` INT NOT NULL DEFAULT 1 AFTER `stage_no`');
CALL mems_m70_add_col('class_subject', 'executed_sessions', '`executed_sessions` INT NOT NULL DEFAULT 0 AFTER `planned_sessions`');
CALL mems_m70_add_col('class_subject', 'evaluation_status', '`evaluation_status` VARCHAR(20) NOT NULL DEFAULT ''NOT_REQUIRED'' AFTER `status`');

DROP PROCEDURE IF EXISTS mems_m70_add_col;

CREATE TABLE IF NOT EXISTS class_semester_progress (
    id CHAR(36) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    class_id CHAR(36) NOT NULL,
    semester_no INT NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'IN_PROGRESS',
    completion_note VARCHAR(1000) NULL,
    confirmed_by CHAR(36) NULL,
    confirmed_at TIMESTAMP NULL,
    scheduling_requested_by CHAR(36) NULL,
    scheduling_requested_at TIMESTAMP NULL,
    published_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL,
    UNIQUE KEY uq_class_semester_progress (class_id, semester_no),
    KEY idx_csp_org_status (org_id, status),
    CONSTRAINT chk_csp_semester_no CHECK (semester_no >= 1),
    CONSTRAINT chk_csp_status CHECK (status IN (
        'IN_PROGRESS',
        'COMPLETION_REVIEW',
        'READY_FOR_NEXT_SEMESTER',
        'SCHEDULING_REQUESTED',
        'SCHEDULING_IN_PROGRESS',
        'SCHEDULE_DRAFT_PENDING_FACULTY',
        'SCHEDULE_REVISION_REQUIRED',
        'SCHEDULE_APPROVED',
        'PUBLISHED',
        'COMPLETED'
    )),
    CONSTRAINT fk_csp_class FOREIGN KEY (class_id)
        REFERENCES school_class(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS semester_transition_log (
    id CHAR(36) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    class_id CHAR(36) NOT NULL,
    semester_no INT NOT NULL,
    from_status VARCHAR(40) NULL,
    to_status VARCHAR(40) NOT NULL,
    actor_id CHAR(36) NOT NULL,
    actor_name VARCHAR(200) NULL,
    reason VARCHAR(500) NULL,
    note VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_stl_class_sem (org_id, class_id, semester_no, created_at)
);

INSERT IGNORE INTO curriculum_semester (id, org_id, curriculum_id, semester_no, name, description, created_at)
SELECT UUID(), c.org_id, c.id, 1, 'Học kỳ 1', 'Khởi tạo mặc định từ dữ liệu hiện có', NOW()
FROM curriculum c;

INSERT IGNORE INTO class_semester_progress (id, org_id, class_id, semester_no, status, created_at)
SELECT UUID(), sc.org_id, sc.id, GREATEST(1, COALESCE(sc.current_semester_no, 1)), 'IN_PROGRESS', NOW()
FROM school_class sc
WHERE sc.deleted_at IS NULL;
