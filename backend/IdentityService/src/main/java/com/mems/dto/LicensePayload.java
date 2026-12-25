package com.mems.dto;

import java.time.Instant;
import java.util.List;

public record LicensePayload(
    String licenseId,
    String organizationId,
    String orgName,
    List<String> allowedModules,
    Instant issuedAt,
    Instant expiresAt,
    Integer maxUsers,
    Integer licenseVersion
) {}
