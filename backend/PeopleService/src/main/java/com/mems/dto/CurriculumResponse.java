package com.mems.dto;

import java.time.Instant;

public record CurriculumResponse(
    String id,
    String orgId,
    String facultyDepartmentId,
    String facultyDepartmentName,
    String code,
    String name,
    String description,
    String gradeLevel,
    String majorCode,
    String admissionTarget,
    String durationText,
    Double totalCredits,
    Double totalHours,
    int semesterCount,
    boolean isActive,
    int version,
    int subjectCount,
    Instant createdAt,
    Instant updatedAt
) {
    public CurriculumResponse(String id, String orgId, String code, String name, String description,
                              String gradeLevel, String majorCode, boolean isActive, int version,
                              int subjectCount, Instant createdAt, Instant updatedAt) {
        this(id, orgId, null, null, code, name, description, gradeLevel, majorCode,
            null, null, null, null, 1, isActive, version, subjectCount, createdAt, updatedAt);
    }

    public CurriculumResponse(String id, String orgId, String facultyDepartmentId, String facultyDepartmentName,
                              String code, String name, String description, String gradeLevel, String majorCode,
                              boolean isActive, int version, int subjectCount, Instant createdAt, Instant updatedAt) {
        this(id, orgId, facultyDepartmentId, facultyDepartmentName, code, name, description,
            gradeLevel, majorCode, null, null, null, null, 1, isActive, version, subjectCount, createdAt, updatedAt);
    }
}
