package com.mems.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

@Component
public class PeopleNotificationClient {
    private static final Logger log = LoggerFactory.getLogger(PeopleNotificationClient.class);

    private final RestTemplate http;

    @Autowired
    public PeopleNotificationClient(RestTemplateBuilder builder, Environment env) {
        this(builder.rootUri(env.getProperty("PEOPLE_SERVICE_URL", "http://localhost:8082"))
                .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
                .setConnectTimeout(Duration.ofSeconds(3)).setReadTimeout(Duration.ofSeconds(5)).build());
    }

    PeopleNotificationClient(RestTemplate http) {
        this.http = http;
    }

    public void notify(String orgId, String userId, String type, String title, String body,
                       String entityType, String entityId) {
        try {
            var payload = new java.util.HashMap<String, Object>();
            payload.put("orgId", orgId);
            payload.put("userId", userId);
            payload.put("type", type);
            payload.put("title", title);
            payload.put("body", body);
            payload.put("entityType", entityType);
            payload.put("entityId", entityId);
            http.postForEntity("/internal/notifications", payload, Void.class);
        } catch (RuntimeException ex) {
            log.warn("People notification unavailable for user={} org={} type={}: {}", userId, orgId, type, ex.toString());
        }
    }
}
