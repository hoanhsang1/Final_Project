package com.mems.dto;

import java.time.LocalDate;

/** Thông tin lớp tối thiểu cho ScheduleService (gọi nội bộ, không lộ dữ liệu nhạy cảm). */
public record ClassScheduleInfo(String id, String orgId, String classCode, String name,
                                String status, String closeState, String teacherId, String teacherName,
                                LocalDate startDate, LocalDate endDate, String subjectId, String subjectName,
                                int studentCount, String facultyDepartmentId, int currentSemesterNo) {
    public ClassScheduleInfo(String id, String orgId, String classCode, String name,
                             String status, String closeState, String teacherId, String teacherName,
                             LocalDate startDate, LocalDate endDate, String subjectName,
                             int studentCount) {
        this(id, orgId, classCode, name, status, closeState, teacherId, teacherName, startDate, endDate, null, subjectName, studentCount, null, 1);
    }

    public ClassScheduleInfo(String id, String orgId, String classCode, String name,
                             String status, String closeState, String teacherId, String teacherName,
                             LocalDate startDate, LocalDate endDate, String subjectId, String subjectName,
                             int studentCount) {
        this(id, orgId, classCode, name, status, closeState, teacherId, teacherName, startDate, endDate, subjectId, subjectName, studentCount, null, 1);
    }
}
