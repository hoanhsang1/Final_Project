package com.mems.controller;

import com.mems.service.AuditLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<Map<String, Object>> getAuditLogs(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String organizationId,
            @RequestParam(required = false) String accountId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String sort
    ) {
        return ResponseEntity.ok(
                auditLogService.getAuditLogs(page, size, action, organizationId, accountId, from, to, keyword, sort)
        );
    }

    /** Nhật ký hoạt động cấp tổ chức: luôn khóa cứng theo orgId từ JWT. */
    @GetMapping("/organizations/audit-logs")
    public ResponseEntity<Map<String, Object>> getOrganizationAuditLogs(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String accountId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String sort
    ) {
        String orgId = jwt == null ? null : jwt.getClaimAsString("orgId");
        if (orgId == null || orgId.isBlank()) {
            return ResponseEntity.ok(Map.of("items", java.util.List.of(), "total", 0, "page", page, "size", size));
        }
        return ResponseEntity.ok(
                auditLogService.getAuditLogs(page, size, action, orgId, accountId, from, to, keyword, sort)
        );
    }
}

