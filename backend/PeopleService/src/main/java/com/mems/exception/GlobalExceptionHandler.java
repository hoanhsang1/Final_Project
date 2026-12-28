package com.mems.exception;

import com.mems.dto.ApiResponse;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<ApiResponse<Void>> methodNotSupported(HttpRequestMethodNotSupportedException ex) {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
            .body(ApiResponse.failure("METHOD_NOT_ALLOWED", ex.getMessage()));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<ApiResponse<Void>> missingParam(MissingServletRequestParameterException ex) {
        return ResponseEntity.badRequest()
            .body(ApiResponse.failure(ErrorCode.VALIDATION_ERROR.name(), ex.getMessage()));
    }

    @ExceptionHandler(AppException.class)
    ResponseEntity<ApiResponse<Void>> business(AppException ex) {
        return ResponseEntity.status(ex.getStatus())
            .body(ApiResponse.failure(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(SpecialtyMismatchException.class)
    ResponseEntity<ApiResponse<Map<String, Object>>> specialtyMismatch(SpecialtyMismatchException ex) {
        return ResponseEntity.status(ErrorCode.SPECIALTY_MISMATCH.getStatus())
            .body(ApiResponse.failure(ErrorCode.SPECIALTY_MISMATCH.name(),
                ErrorCode.SPECIALTY_MISMATCH.getMessage(), Map.of("classes", ex.getClasses())));
    }

    @ExceptionHandler(SubjectUsageWarningException.class)
    ResponseEntity<ApiResponse<Map<String, Object>>> subjectUsageWarning(SubjectUsageWarningException ex) {
        return ResponseEntity.status(ErrorCode.SUBJECT_USAGE_CONFIRMATION_REQUIRED.getStatus())
            .body(ApiResponse.failure(ErrorCode.SUBJECT_USAGE_CONFIRMATION_REQUIRED.name(),
                ErrorCode.SUBJECT_USAGE_CONFIRMATION_REQUIRED.getMessage(),
                Map.of("classes", ex.getClasses(), "curricula", ex.getCurricula())));
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiResponse<Void>> denied() {
        return failure(ErrorCode.FORBIDDEN);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiResponse<Void>> validation(MethodArgumentNotValidException ex) {
        String key = ex.getBindingResult().getFieldErrors().stream()
            .map(error -> error.getDefaultMessage())
            .filter(message -> message != null)
            .findFirst()
            .orElse(null);
        ErrorCode errorCode = ErrorCode.fromKey(key);
        if (errorCode != null) {
            return failure(errorCode);
        }
        String message = ex.getBindingResult().getFieldErrors().stream()
            .map(error -> error.getField() + ": " + error.getDefaultMessage())
            .sorted()
            .collect(java.util.stream.Collectors.joining("; "));
        return ResponseEntity.badRequest()
            .body(ApiResponse.failure(ErrorCode.INVALID_KEY.name(), message));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, ConstraintViolationException.class})
    ResponseEntity<ApiResponse<Void>> invalid(Exception ex) {
        return ResponseEntity.badRequest()
            .body(ApiResponse.failure(ErrorCode.VALIDATION_ERROR.name(), "Invalid request"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ApiResponse<Void>> illegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
            .body(ApiResponse.failure(ErrorCode.VALIDATION_ERROR.name(), ex.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiResponse<Void>> conflict() {
        return failure(ErrorCode.CONFLICT);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiResponse<Void>> unexpected(Exception ex) {
        log.error("Unexpected request failure", ex);
        return ResponseEntity.status(ErrorCode.UNCATEGORIZED_EXCEPTION.getStatus())
            .body(ApiResponse.failure(ErrorCode.UNCATEGORIZED_EXCEPTION.name(),
                ErrorCode.UNCATEGORIZED_EXCEPTION.getMessage()));
    }

    private ResponseEntity<ApiResponse<Void>> failure(ErrorCode errorCode) {
        return ResponseEntity.status(errorCode.getStatus())
            .body(ApiResponse.failure(errorCode.name(), errorCode.getMessage()));
    }
}
