package com.mems.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Collections;
import java.util.Map;

@Component
public class ScheduleClient {
    private static final Logger log = LoggerFactory.getLogger(ScheduleClient.class);

    public record SubjectSessionSummary(int scheduledSessions, int executedSessions, int remainingScheduledSessions) {}

    private final RestTemplate http;

    @org.springframework.beans.factory.annotation.Autowired
    public ScheduleClient(RestTemplateBuilder builder, Environment env) {
        String baseUrl = env.getProperty("SCHEDULE_SERVICE_URL", "http://localhost:8083");
        this.http = builder.rootUri(baseUrl)
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(2))
            .setReadTimeout(Duration.ofSeconds(3))
            .build();
    }

    public ScheduleClient(RestTemplate http) {
        this.http = http;
    }

    /**
     * Lấy thống kê số buổi đã xếp / đã thực hiện / còn chưa học theo từng môn của lớp từ ScheduleService.
     * Trả về map rỗng nếu ScheduleService không khả dụng (không chặn luồng đọc khi chạy test cô lập).
     */
    public Map<String, SubjectSessionSummary> classSemesterSummary(String orgId, String classId) {
        try {
            var res = http.exchange(
                "/internal/schedules/class-semester-summary?orgId={orgId}&classId={classId}",
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<Map<String, SubjectSessionSummary>>() {},
                orgId, classId
            );
            return res.getBody() == null ? Collections.emptyMap() : res.getBody();
        } catch (Exception ex) {
            log.debug("ScheduleService summary unavailable for class {}: {}", classId, ex.getMessage());
            return Collections.emptyMap();
        }
    }
}
