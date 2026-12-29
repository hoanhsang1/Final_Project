-- Migration 69: Bổ sung stage_no cho curriculum_subject để hỗ trợ lộ trình học theo hàng song song.
-- Bảo toàn dữ liệu cũ: gán stage_no = sequence_no cho các chương trình đào tạo hiện có.

ALTER TABLE mems_people_db.curriculum_subject
    ADD COLUMN stage_no INT NOT NULL DEFAULT 1 AFTER sequence_no;

UPDATE mems_people_db.curriculum_subject
SET stage_no = GREATEST(1, sequence_no);
