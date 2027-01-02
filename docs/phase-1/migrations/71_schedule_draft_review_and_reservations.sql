-- Migration 71: Quy trình Phòng Giáo vụ tạo Draft -> Khoa duyệt -> Công bố & Cơ chế giữ chỗ tài nguyên (Reservation).
-- Additive & idempotent (MySQL 8.0). Không xóa hoặc sửa dữ liệu bảng `session` hiện tại.

USE mems_schedule_db;

DELIMITER $$
DROP PROCEDURE IF EXISTS mems_m71_add_col$$
CREATE PROCEDURE mems_m71_add_col(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_ddl VARCHAR(500))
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

DROP PROCEDURE IF EXISTS mems_m71_refresh_chk$$
CREATE PROCEDURE mems_m71_refresh_chk()
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'schedule_draft' AND constraint_name = 'chk_schedule_draft_status'
    ) THEN
        ALTER TABLE schedule_draft DROP CHECK chk_schedule_draft_status;
    END IF;
    ALTER TABLE schedule_draft
        MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'DRAFT',
        ADD CONSTRAINT chk_schedule_draft_status CHECK (status IN (
            'DRAFT',
            'PENDING_FACULTY_REVIEW',
            'REVISION_REQUIRED',
            'FACULTY_APPROVED',
            'PUBLISHED',
            'CONFIRMED',
            'REJECTED',
            'DISCARDED',
            'EXPIRED'
        ));
END$$
DELIMITER ;

CALL mems_m71_add_col('schedule_draft', 'faculty_department_id', '`faculty_department_id` CHAR(36) NULL AFTER `department_id`');
CALL mems_m71_add_col('schedule_draft', 'semester_no', '`semester_no` INT NOT NULL DEFAULT 1 AFTER `faculty_department_id`');
CALL mems_m71_add_col('schedule_draft', 'review_note', '`review_note` VARCHAR(1000) NULL AFTER `summary`');
CALL mems_m71_add_col('schedule_draft', 'submitted_by', '`submitted_by` CHAR(36) NULL AFTER `created_by`');
CALL mems_m71_add_col('schedule_draft', 'submitted_at', '`submitted_at` TIMESTAMP NULL AFTER `submitted_by`');
CALL mems_m71_add_col('schedule_draft', 'reviewed_by', '`reviewed_by` CHAR(36) NULL AFTER `submitted_at`');
CALL mems_m71_add_col('schedule_draft', 'reviewed_at', '`reviewed_at` TIMESTAMP NULL AFTER `reviewed_by`');
CALL mems_m71_add_col('schedule_draft', 'published_by', '`published_by` CHAR(36) NULL AFTER `reviewed_at`');
CALL mems_m71_add_col('schedule_draft', 'published_at', '`published_at` TIMESTAMP NULL AFTER `published_by`');
CALL mems_m71_add_col('schedule_draft', 'expires_at', '`expires_at` TIMESTAMP NULL AFTER `published_at`');
CALL mems_m71_add_col('schedule_draft', 'reminder_sent_at', '`reminder_sent_at` TIMESTAMP NULL AFTER `expires_at`');

CALL mems_m71_refresh_chk();

CALL mems_m71_add_col('schedule_draft_item', 'review_note', '`review_note` VARCHAR(500) NULL AFTER `is_manual_edit`');
CALL mems_m71_add_col('schedule_draft_item', 'revision_requested', '`revision_requested` BOOLEAN NOT NULL DEFAULT FALSE AFTER `review_note`');

DROP PROCEDURE IF EXISTS mems_m71_add_col;
DROP PROCEDURE IF EXISTS mems_m71_refresh_chk;

CREATE TABLE IF NOT EXISTS schedule_draft_history (
    id CHAR(36) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    draft_id CHAR(36) NOT NULL,
    from_status VARCHAR(40) NULL,
    to_status VARCHAR(40) NOT NULL,
    actor_id CHAR(36) NOT NULL,
    actor_name VARCHAR(200) NULL,
    action VARCHAR(60) NOT NULL,
    reason VARCHAR(500) NULL,
    note VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_sdh_draft (draft_id, created_at),
    CONSTRAINT fk_sdh_draft FOREIGN KEY (draft_id) REFERENCES schedule_draft(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS schedule_resource_reservation (
    id CHAR(36) PRIMARY KEY,
    org_id CHAR(36) NOT NULL,
    draft_id CHAR(36) NOT NULL,
    draft_item_id CHAR(36) NOT NULL,
    resource_type VARCHAR(20) NOT NULL,
    resource_id CHAR(36) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    released_at TIMESTAMP NULL,
    KEY idx_srr_lookup (org_id, status, resource_type, resource_id, start_time, end_time),
    KEY idx_srr_draft (draft_id, status),
    CONSTRAINT chk_srr_resource_type CHECK (resource_type IN ('TEACHER', 'ROOM')),
    CONSTRAINT chk_srr_status CHECK (status IN ('ACTIVE', 'RELEASED', 'CONVERTED')),
    CONSTRAINT chk_srr_time CHECK (end_time > start_time),
    CONSTRAINT fk_srr_draft FOREIGN KEY (draft_id) REFERENCES schedule_draft(id) ON DELETE CASCADE
);
