package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Gọi ScheduleService nội bộ để biết giáo viên nào đang có tiết dạy tại thời điểm báo sự cố. */
@Component
public class ScheduleFacilityClient {
    private final RestTemplate http;

    public ScheduleFacilityClient(RestTemplateBuilder builder, Environment env) {
        http = builder
            .rootUri(env.getProperty("SCHEDULE_SERVICE_URL", "http://localhost:8083"))
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    public Set<String> busyTeacherIds(String orgId, Instant at, Collection<String> teacherIds) {
        if (orgId == null || orgId.isBlank() || teacherIds == null || teacherIds.isEmpty()) return Set.of();
        List<String> ids = teacherIds.stream().filter(id -> id != null && !id.isBlank()).distinct().toList();
        if (ids.isEmpty()) return Set.of();
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("orgId", orgId);
            body.put("at", (at != null ? at : Instant.now()).toString());
            body.put("teacherIds", ids);
            var response = http.exchange("/internal/schedules/busy-teachers", HttpMethod.POST,
                new HttpEntity<>(body), new ParameterizedTypeReference<Map<String, List<String>>>() {});
            List<String> busy = response.getBody() == null ? null : response.getBody().get("busyTeacherIds");
            return busy == null ? Set.of() : new HashSet<>(busy);
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.SCHEDULE_UNAVAILABLE);
        }
    }
}
