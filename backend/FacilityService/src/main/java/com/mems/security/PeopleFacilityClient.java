package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;

/** Gọi PeopleService nội bộ: Trưởng phòng CSVC, người sửa đủ quyền và gửi thông báo. */
@Component
public class PeopleFacilityClient {
    private static final Logger log = LoggerFactory.getLogger(PeopleFacilityClient.class);

    public record RepairerCandidate(String userId, String fullName, String departmentId, boolean isTeacher) {}
    private record CacheEntry(Set<String> ids, long expiresAt) {}

    private final RestTemplate http;
    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public PeopleFacilityClient(RestTemplateBuilder builder, Environment env) {
        http = builder
            .rootUri(env.getProperty("PEOPLE_SERVICE_URL", "http://localhost:8082"))
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    public Set<String> facilityHeadIds(String orgId) {
        CacheEntry hit = cache.get(orgId);
        if (hit != null && hit.expiresAt() > System.currentTimeMillis()) return hit.ids();
        try {
            var response = http.exchange("/internal/facility/heads?orgId={orgId}", HttpMethod.GET,
                null, new ParameterizedTypeReference<Map<String, List<String>>>() {}, orgId);
            List<String> ids = response.getBody() == null ? null : response.getBody().get("userIds");
            Set<String> result = ids == null ? Set.of() : new TreeSet<>(ids);
            cache.put(orgId, new CacheEntry(result, System.currentTimeMillis() + 30_000));
            return result;
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.PEOPLE_UNAVAILABLE);
        }
    }

    public List<RepairerCandidate> repairers(String orgId, String departmentId) {
        try {
            String path = (departmentId != null && !departmentId.isBlank())
                ? "/internal/facility/repairers?orgId={orgId}&departmentId={departmentId}"
                : "/internal/facility/repairers?orgId={orgId}";
            var response = (departmentId != null && !departmentId.isBlank())
                ? http.exchange(path, HttpMethod.GET, null,
                    new ParameterizedTypeReference<List<RepairerCandidate>>() {}, orgId, departmentId)
                : http.exchange(path, HttpMethod.GET, null,
                    new ParameterizedTypeReference<List<RepairerCandidate>>() {}, orgId);
            return response.getBody() == null ? List.of() : response.getBody();
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.PEOPLE_UNAVAILABLE);
        }
    }

    /** Tra cứu tên hiển thị theo userId; lỗi kết nối không được làm gián đoạn nghiệp vụ. */
    public Map<String, String> userNames(String orgId, Collection<String> userIds) {
        if (orgId == null || orgId.isBlank() || userIds == null || userIds.isEmpty()) return Map.of();
        List<String> ids = userIds.stream()
            .filter(id -> id != null && !id.isBlank())
            .map(String::trim)
            .distinct()
            .toList();
        if (ids.isEmpty()) return Map.of();
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("orgId", orgId);
            body.put("userIds", ids);
            var response = http.exchange("/internal/facility/user-names", HttpMethod.POST,
                new HttpEntity<>(body), new ParameterizedTypeReference<Map<String, String>>() {});
            return response.getBody() == null ? Map.of() : response.getBody();
        } catch (RuntimeException ex) {
            log.warn("Không tra cứu được tên người dùng từ PeopleService cho org {}: {}", orgId, ex.getMessage());
            return Map.of();
        }
    }

    /** Gửi thông báo nội bộ; lỗi kết nối PeopleService không được làm hỏng nghiệp vụ đã lưu. */
    public void notify(String orgId, Collection<String> userIds, String type, String title,
                       String body, String entityType, String entityId) {
        if (orgId == null || orgId.isBlank() || userIds == null || userIds.isEmpty()) return;
        List<String> targets = userIds.stream().filter(id -> id != null && !id.isBlank()).distinct().toList();
        if (targets.isEmpty()) return;
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("orgId", orgId);
            payload.put("userIds", targets);
            payload.put("type", type);
            payload.put("title", title);
            payload.put("body", body);
            payload.put("entityType", entityType);
            payload.put("entityId", entityId);
            http.postForEntity("/internal/notifications", new HttpEntity<>(payload), Map.class);
        } catch (RuntimeException ex) {
            log.warn("Không gửi được thông báo {} tới PeopleService cho org {}: {}", type, orgId, ex.getMessage());
        }
    }

    /** Gửi thông báo cho Trưởng phòng phụ trách CSVC; nuốt lỗi mạng an toàn. */
    public void notifyFacilityHeads(String orgId, String type, String title,
                                    String body, String entityType, String entityId) {
        try {
            Set<String> heads = facilityHeadIds(orgId);
            notify(orgId, heads, type, title, body, entityType, entityId);
        } catch (RuntimeException ex) {
            log.warn("Không tra cứu/gửi thông báo tới Trưởng phòng CSVC của org {}: {}", orgId, ex.getMessage());
        }
    }
}
