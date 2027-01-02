package com.mems.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CurriculumUpdateRequest(
    @NotBlank(message = "CODE_REQUIRED") @Size(max = 50, message = "CODE_TOO_LONG") String code,
    @NotBlank(message = "NAME_REQUIRED") @Size(max = 200, message = "NAME_TOO_LONG") String name,
    @Size(max = 1000, message = "DESCRIPTION_TOO_LONG") String description,
    @Size(max = 50) String gradeLevel,
    @Size(max = 50) String majorCode,
    @NotNull(message = "VERSION_REQUIRED") @Min(value = 0, message = "VERSION_INVALID") Integer version,
    @Size(max = 36) String facultyDepartmentId,
    @Size(max = 300) String admissionTarget,
    @Size(max = 100) String durationText,
    @PositiveOrZero Double totalCredits,
    @PositiveOrZero Double totalHours
) {
    public CurriculumUpdateRequest(String code, String name, String description,
                                   String gradeLevel, String majorCode, Integer version) {
        this(code, name, description, gradeLevel, majorCode, version, null, null, null, null, null);
    }

    public CurriculumUpdateRequest(String code, String name, String description,
                                   String gradeLevel, String majorCode, Integer version,
                                   String facultyDepartmentId) {
        this(code, name, description, gradeLevel, majorCode, version, facultyDepartmentId, null, null, null, null);
    }
}
