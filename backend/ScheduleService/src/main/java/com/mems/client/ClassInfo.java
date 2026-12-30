package com.mems.client;

import java.time.LocalDate;

/** Bản sao tối thiểu từ PeopleService `GET /internal/classes/{id}`. */
public record ClassInfo(String id, String orgId, String classCode, String name, String status,
                        String closeState, String teacherId, String teacherName,
                        LocalDate startDate, LocalDate endDate, String subjectId, String subjectName,
                        int studentCount, String facultyDepartmentId, int currentSemesterNo) {
    public ClassInfo(String id, String orgId, String classCode, String name, String status,
                     String closeState, String teacherId, String teacherName,
                     LocalDate startDate, LocalDate endDate, String subjectName, int studentCount) {
        this(id, orgId, classCode, name, status, closeState, teacherId, teacherName, startDate, endDate, null, subjectName, studentCount, null, 1);
    }

    public ClassInfo(String id, String orgId, String classCode, String name, String status,
                     String closeState, String teacherId, String teacherName,
                     LocalDate startDate, LocalDate endDate, String subjectId, String subjectName, int studentCount) {
        this(id, orgId, classCode, name, status, closeState, teacherId, teacherName, startDate, endDate, subjectId, subjectName, studentCount, null, 1);
    }
}
