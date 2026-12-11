package com.mems.client;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Collection;
import java.util.List;

/** Tra phòng học của các lớp từ ScheduleService (buổi học đã xếp). */
@Component
public class ScheduleLookupClient {
    private final RestTemplate http;

    public ScheduleLookupClient(RestTemplateBuilder builder, Environment env) {
        http = builder.rootUri(env.getProperty("SCHEDULE_SERVICE_URL", "http://localhost:8083"))
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    /** Tập room_id của các lớp; rỗng khi chưa có buổi học. */
    public List<String> classRooms(String orgId, Collection<String> classIds) {
        if (orgId == null || classIds == null || classIds.isEmpty()) return List.of();
        try {
            var response = http.exchange(
                "/internal/classes/rooms?orgId={orgId}&classIds={classIds}",
                HttpMethod.GET, null,
                new ParameterizedTypeReference<List<String>>() {},
                orgId, String.join(",", classIds));
            return response.getBody() == null ? List.of() : response.getBody();
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.SCHEDULE_UNAVAILABLE);
        }
    }
}
