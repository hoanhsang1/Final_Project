package com.mems.dto;

import java.time.Instant;

public record IssueResponse(String id, String equipmentId, String equipmentName, String reportedBy,
                            String description, String photoUrl, String status,
                            Instant resolvedAt, Instant createdAt,
                            String assignedTo, Instant assignedAt, Instant startedAt,
                            int escalationLevel) {
    public IssueResponse(String id, String equipmentId, String equipmentName, String reportedBy,
                         String description, String photoUrl, String status,
                         Instant resolvedAt, Instant createdAt) {
        this(id, equipmentId, equipmentName, reportedBy, description, photoUrl, status,
            resolvedAt, createdAt, null, null, null, 0);
    }
}
