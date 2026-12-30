package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record SchoolClassRequest(
    @NotBlank(message = "CODE_REQUIRED")
    @Size(max = 100, message = "CODE_TOO_LONG") String classCode,
    @NotBlank(message = "NAME_REQUIRED")
    @Size(max = 200, message = "NAME_TOO_LONG") String name,
    @Size(max = 50, message = "ACADEMIC_YEAR_TOO_LONG") String academicYear,
    @Size(max = 36, message = "ID_TOO_LONG") String subjectId,
    @Size(max = 36, message = "ID_TOO_LONG") String curriculumId,
    LocalDate startDate,
    LocalDate endDate,
    @Pattern(regexp = "active|inactive|archived", message = "STATUS_INVALID") String status,
    @Size(max = 36, message = "ID_TOO_LONG") String facultyDepartmentId
) {
    public SchoolClassRequest(String classCode, String name, String academicYear,
                              LocalDate startDate, LocalDate endDate, String status) {
        this(classCode, name, academicYear, null, null, startDate, endDate, status, null);
    }

    public SchoolClassRequest(String classCode, String name, String academicYear,
                              String subjectId, String curriculumId,
                              LocalDate startDate, LocalDate endDate, String status) {
        this(classCode, name, academicYear, subjectId, curriculumId, startDate, endDate, status, null);
    }
}
