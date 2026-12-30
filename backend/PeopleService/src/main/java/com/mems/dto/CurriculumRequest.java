package com.mems.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CurriculumRequest(
    @NotBlank(message = "CODE_REQUIRED") @Size(max = 50, message = "CODE_TOO_LONG") String code,
    @NotBlank(message = "NAME_REQUIRED") @Size(max = 200, message = "NAME_TOO_LONG") String name,
    @Size(max = 1000, message = "DESCRIPTION_TOO_LONG") String description,
    @Size(max = 50) String gradeLevel,
    @Size(max = 50) String majorCode,
    @Size(max = 36) String facultyDepartmentId,
    @Size(max = 300) String admissionTarget,
    @Size(max = 100) String durationText,
    @PositiveOrZero Double totalCredits,
    @PositiveOrZero Double totalHours
) {
    public CurriculumRequest(String code, String name, String description, String gradeLevel, String majorCode) {
        this(code, name, description, gradeLevel, majorCode, null, null, null, null, null);
    }

    public CurriculumRequest(String code, String name, String description, String gradeLevel,
                             String majorCode, String facultyDepartmentId) {
        this(code, name, description, gradeLevel, majorCode, facultyDepartmentId, null, null, null, null);
    }
}
