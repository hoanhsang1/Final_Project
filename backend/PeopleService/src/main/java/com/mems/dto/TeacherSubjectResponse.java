package com.mems.dto;

/**
 * Môn giáo viên đủ điều kiện dạy; reason = CATEGORY (cùng danh mục) hoặc EXCEPTION (ngoại lệ).
 * priority: 1 = Chính / ưu tiên cao, 2 = Phụ / có thể dạy thay.
 */
public record TeacherSubjectResponse(String subjectId, String subjectCode, String subjectName,
                                     String reason, int priority) {
    public TeacherSubjectResponse(String subjectId, String subjectCode, String subjectName, String reason) {
        this(subjectId, subjectCode, subjectName, reason, 1);
    }
}
