package com.mems.controller;

import com.mems.dto.*;
import com.mems.dto.CurriculumImportDtos.CurriculumImportConfirmRequest;
import com.mems.dto.CurriculumImportDtos.CurriculumImportPreviewResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.CurriculumDocxImportService;
import com.mems.service.CurriculumService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/curricula")
public class CurriculumController {

    private static final String READ = "hasRole('OWNER') or hasAnyAuthority('curriculum.view','curriculum.manage')";
    private static final String WRITE = "hasRole('OWNER') or hasAuthority('curriculum.manage')";

    private final CurriculumService service;
    private final CurriculumDocxImportService importService;

    public CurriculumController(CurriculumService service,
                                CurriculumDocxImportService importService) {
        this.service = service;
        this.importService = importService;
    }

    @GetMapping
    @PreAuthorize(READ)
    public PageResponse<CurriculumResponse> list(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) Boolean isActive,
        @RequestParam(required = false) String facultyDepartmentId,
        @RequestParam(defaultValue = "1") int page,
        @RequestParam(defaultValue = "20") int size) {
        return service.list(q, isActive, facultyDepartmentId, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize(READ)
    public CurriculumResponse get(@PathVariable String id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize(WRITE)
    public ResponseEntity<CurriculumResponse> create(@Valid @RequestBody CurriculumRequest request) {
        CurriculumResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/curricula/" + created.id())).body(created);
    }

    @PostMapping(value = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(WRITE)
    public CurriculumImportPreviewResponse previewImport(
        @RequestPart("file") MultipartFile file,
        @RequestParam(required = false) Integer sessionMinutes) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng chọn file Word (.docx) chương trình đào tạo");
        }
        try {
            return importService.preview(file.getOriginalFilename(), file.getInputStream(), sessionMinutes);
        } catch (IOException ex) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Không thể đọc dữ liệu file tải lên");
        }
    }

    @PostMapping("/import/confirm")
    @PreAuthorize(WRITE)
    public ResponseEntity<CurriculumResponse> confirmImport(
        @Valid @RequestBody CurriculumImportConfirmRequest request) {
        CurriculumResponse created = importService.confirmImport(request);
        return ResponseEntity.created(URI.create("/curricula/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize(WRITE)
    public CurriculumResponse update(@PathVariable String id,
                                     @Valid @RequestBody CurriculumUpdateRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize(WRITE)
    public CurriculumResponse setActive(@PathVariable String id,
                                        @Valid @RequestBody CurriculumStatusRequest request) {
        return service.setActive(id, request.active());
    }

    @GetMapping("/{id}/subjects")
    @PreAuthorize(READ)
    public List<CurriculumSubjectResponse> listSubjects(@PathVariable String id) {
        return service.listSubjects(id);
    }

    @PostMapping("/{id}/subjects")
    @PreAuthorize(WRITE)
    public CurriculumSubjectResponse addSubject(@PathVariable String id,
                                                @Valid @RequestBody CurriculumSubjectRequest request) {
        return service.addSubject(id, request);
    }

    @PutMapping("/{id}/subjects/{subjectId}")
    @PreAuthorize(WRITE)
    public CurriculumSubjectResponse updateSubject(@PathVariable String id,
                                                   @PathVariable String subjectId,
                                                   @Valid @RequestBody CurriculumSubjectUpdateRequest request) {
        return service.updateSubject(id, subjectId, request);
    }

    @DeleteMapping("/{id}/subjects/{subjectId}")
    @PreAuthorize(WRITE)
    public ResponseEntity<Void> removeSubject(@PathVariable String id,
                                              @PathVariable String subjectId) {
        service.removeSubject(id, subjectId);
        return ResponseEntity.noContent().build();
    }
}
