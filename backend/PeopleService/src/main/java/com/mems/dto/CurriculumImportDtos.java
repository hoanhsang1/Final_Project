package com.mems.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

/**
 * DTO phục vụ xem trước (Preview) và xác nhận lưu (Confirm) khi nhập Chương trình đào tạo
 * từ file Word (.docx) hoặc Excel (.xlsx) với cơ chế ghép cột linh hoạt.
 */
public final class CurriculumImportDtos {

    private CurriculumImportDtos() {
    }

    public record ImportedSubjectItem(
        int sequenceNo,
        String subjectCode,
        String subjectName,
        int semesterNo,
        int stageNo,
        String knowledgeBlock,
        Double credits,
        Double totalHours,
        Double theoryHours,
        Double practiceHours,
        Double enterpriseHours,
        Double examHours,
        String roomRequirement,
        int requiredSessions,
        int sessionsPerWeek,
        int sessionMinutes,
        String existingSubjectId,
        String examOrganizer,
        String notes
    ) {}

    public record RawImportRow(
        List<String> cells,
        String detectedKnowledgeBlock
    ) {}

    public record CurriculumImportPreviewResponse(
        String fileType,
        String suggestedCode,
        String suggestedName,
        String majorCode,
        String gradeLevel,
        String admissionTarget,
        String durationText,
        Double totalCredits,
        Double totalHours,
        Double totalTheoryHours,
        Double totalPracticeHours,
        Double totalEnterpriseHours,
        Double totalExamHours,
        int semesterCount,
        int defaultSessionMinutes,
        List<String> warnings,
        List<ImportedSubjectItem> subjects,
        List<String> detectedColumns,
        Map<Integer, String> suggestedMapping,
        List<RawImportRow> rawRows
    ) {
        public CurriculumImportPreviewResponse(
            String suggestedCode,
            String suggestedName,
            String majorCode,
            String gradeLevel,
            String admissionTarget,
            String durationText,
            Double totalCredits,
            Double totalHours,
            Double totalTheoryHours,
            Double totalPracticeHours,
            Double totalEnterpriseHours,
            Double totalExamHours,
            int semesterCount,
            int defaultSessionMinutes,
            List<String> warnings,
            List<ImportedSubjectItem> subjects
        ) {
            this("DOCX", suggestedCode, suggestedName, majorCode, gradeLevel, admissionTarget, durationText,
                totalCredits, totalHours, totalTheoryHours, totalPracticeHours, totalEnterpriseHours, totalExamHours,
                semesterCount, defaultSessionMinutes, warnings, subjects, List.of(), Map.of(), List.of());
        }
    }

    public record ImportedSubjectConfirmItem(
        @Min(1) int sequenceNo,
        @Size(max = 50) String subjectCode,
        @NotBlank(message = "SUBJECT_NAME_REQUIRED") @Size(max = 200) String subjectName,
        @Min(1) int semesterNo,
        @Min(1) Integer stageNo,
        @Size(max = 40) String knowledgeBlock,
        @PositiveOrZero Double credits,
        @PositiveOrZero Double totalHours,
        @PositiveOrZero Double theoryHours,
        @PositiveOrZero Double practiceHours,
        @PositiveOrZero Double enterpriseHours,
        @PositiveOrZero Double examHours,
        String roomRequirement,
        @Min(0) int requiredSessions,
        @Min(1) Integer sessionsPerWeek,
        @Min(1) Integer sessionMinutes,
        @Size(max = 500) String notes
    ) {}

    public record CurriculumImportConfirmRequest(
        @NotBlank(message = "CODE_REQUIRED") @Size(max = 50) String code,
        @NotBlank(message = "NAME_REQUIRED") @Size(max = 200) String name,
        @Size(max = 1000) String description,
        @Size(max = 50) String gradeLevel,
        @Size(max = 50) String majorCode,
        @Size(max = 36) String facultyDepartmentId,
        @Size(max = 300) String admissionTarget,
        @Size(max = 100) String durationText,
        @Min(1) Integer defaultSessionMinutes,
        @NotEmpty(message = "SUBJECTS_REQUIRED") @Valid List<ImportedSubjectConfirmItem> subjects
    ) {}
}
