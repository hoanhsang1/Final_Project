-- Migration 68: Cho phép nhân sự chưa thuộc phòng ban (department_id NULL)
-- và tiếp nhận nhân sự chưa thuộc phòng ban qua transfer_request (from_department_id NULL),
-- đồng thời bỏ bước EMPLOYEE xác nhận đang chờ (nếu có).

ALTER TABLE mems_people_db.department_member
    MODIFY COLUMN department_id CHAR(36) NULL;

ALTER TABLE mems_people_db.transfer_request
    MODIFY COLUMN from_department_id CHAR(36) NULL;

DELETE FROM mems_people_db.transfer_approval
WHERE step = 'EMPLOYEE' AND decision = 'PENDING';
