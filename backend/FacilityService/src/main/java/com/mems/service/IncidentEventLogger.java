package com.mems.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Ghi dòng thời gian sự cố (`incident_event_log`), luôn serialize detail thành JSON hợp lệ. */
@Component
public class IncidentEventLogger {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public IncidentEventLogger(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public void log(String orgId, String incidentId, String eventType, String actorId, Map<String, Object> detail) {
        String json = toJson(detail);
        jdbc.update("""
            INSERT INTO incident_event_log(id, org_id, incident_id, event_type, actor_id, detail, created_at)
            VALUES (?,?,?,?,?,?,?)
            """, UUID.randomUUID().toString(), orgId, incidentId, eventType, actorId, json,
            Timestamp.from(Instant.now()));
    }

    private String toJson(Map<String, Object> detail) {
        if (detail == null || detail.isEmpty()) return null;
        try {
            return mapper.writeValueAsString(detail);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Cannot serialize incident event detail", ex);
        }
    }
}
