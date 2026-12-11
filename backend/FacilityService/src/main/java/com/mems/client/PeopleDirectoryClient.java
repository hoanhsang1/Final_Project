package com.mems.client;

import com.mems.dto.DirectoryUserResponse;
import com.mems.dto.FacilityAssigneeResponse;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Đọc tên người, lớp của học sinh và danh sách người xử lý sự cố từ
 * PeopleService qua API nội bộ. Lỗi mạng không làm hỏng màn hình: tên trả rỗng,
 * danh sách trả rỗng.
 */
@Component
public class PeopleDirectoryClient {
    private final RestTemplate http;

    public PeopleDirectoryClient(RestTemplateBuilder builder, Environment env) {
        http = builder.rootUri(env.getProperty("PEOPLE_SERVICE_URL", "http://localhost:8082"))
            .defaultHeader("X-Internal-Api-Key", env.getProperty("INTERNAL_API_KEY", ""))
            .setConnectTimeout(Duration.ofSeconds(3))
            .setReadTimeout(Duration.ofSeconds(5))
            .build();
    }

    /** userId → tên hiển thị. Lỗi/không tìm thấy thì thiếu key tương ứng. */
    public Map<String, String> names(String orgId, Collection<String> userIds) {
        Map<String, String> names = new HashMap<>();
        if (orgId == null || userIds == null || userIds.isEmpty()) return names;
        try {
            var response = http.exchange(
                "/internal/users/lookup?orgId={orgId}&ids={ids}",
                HttpMethod.GET, null,
                new ParameterizedTypeReference<List<DirectoryUserResponse>>() {},
                orgId, String.join(",", userIds));
            if (response.getBody() != null) {
                for (DirectoryUserResponse user : response.getBody()) {
                    if (user != null && user.userId() != null && user.fullName() != null) {
                        names.put(user.userId(), user.fullName());
                    }
                }
            }
        } catch (RestClientException ignored) {
            return names;
        }
        return names;
    }

    /** Nhân viên phòng ban có quyền xử lý sự cố; lỗi mạng trả danh sách rỗng. */
    public List<FacilityAssigneeResponse> facilityResolvers(String orgId, String departmentId) {
        try {
            var response = http.exchange(
                "/internal/departments/{departmentId}/facility-resolvers?orgId={orgId}",
                HttpMethod.GET, null,
                new ParameterizedTypeReference<List<FacilityAssigneeResponse>>() {},
                departmentId, orgId);
            return response.getBody() == null ? List.of() : response.getBody();
        } catch (RestClientException ignored) {
            return List.of();
        }
    }

    /** Mã các lớp học sinh đang thuộc; lỗi mạng trả danh sách rỗng. */
    public List<String> studentClasses(String orgId, String studentId) {
        try {
            var response = http.exchange(
                "/internal/students/{studentId}/classes?orgId={orgId}",
                HttpMethod.GET, null,
                new ParameterizedTypeReference<List<StudentClassRef>>() {},
                studentId, orgId);
            if (response.getBody() == null) return List.of();
            return response.getBody().stream().map(StudentClassRef::id).filter(id -> id != null).toList();
        } catch (RestClientException ignored) {
            return List.of();
        }
    }

    /** Chỉ cần id lớp; các trường khác của PeopleService bỏ qua. */
    public record StudentClassRef(String id) {}
}
