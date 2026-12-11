package com.mems.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.dto.FacilityResolverResponse;
import com.mems.dto.UserLookupResponse;
import com.mems.security.InternalApiFilter;
import com.mems.service.DirectoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Hai endpoint nội bộ mới: `GET /internal/users/lookup` và
 * `GET /internal/departments/{id}/facility-resolvers`.
 * Dựng MockMvc standalone kèm InternalApiFilter để kiểm tra cả cửa khóa chia sẻ.
 */
class InternalDirectoryControllerTest {
    private static final String KEY = "internal-test-key-0123456789abcdef";
    private static final String ORG = "org-1";
    private static final String DEPT = "dept-1";

    private final DirectoryService directory = mock(DirectoryService.class);
    private final MockMvc mvc = MockMvcBuilders
        .standaloneSetup(new InternalDirectoryController(directory))
        .addFilters(new InternalApiFilter(KEY, new ObjectMapper()))
        .build();

    @BeforeEach
    void setUp() {
        when(directory.names(any(), any())).thenReturn(List.of());
        when(directory.facilityResolvers(any(), any())).thenReturn(List.of());
    }

    @Test
    @DisplayName("Có đúng khóa: users/lookup trả tên theo id")
    void usersLookupReturnsNames() throws Exception {
        when(directory.names(ORG, List.of("user-1", "user-2"))).thenReturn(List.of(
            new UserLookupResponse("user-1", "Nguyễn Văn A"),
            new UserLookupResponse("user-2", "Trần Thị B")));

        mvc.perform(get("/internal/users/lookup")
                .header("X-Internal-Api-Key", KEY)
                .param("orgId", ORG)
                .param("ids", "user-1", "user-2"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].userId").value("user-1"))
            .andExpect(jsonPath("$[0].fullName").value("Nguyễn Văn A"))
            .andExpect(jsonPath("$[1].fullName").value("Trần Thị B"));

        verify(directory).names(ORG, List.of("user-1", "user-2"));
    }

    @Test
    @DisplayName("Có đúng khóa: facility-resolvers trả người xử lý của phòng ban")
    void facilityResolversReturnsResolvers() throws Exception {
        when(directory.facilityResolvers(ORG, DEPT)).thenReturn(List.of(
            new FacilityResolverResponse("user-9", "Lê Văn C")));

        mvc.perform(get("/internal/departments/{departmentId}/facility-resolvers", DEPT)
                .header("X-Internal-Api-Key", KEY)
                .param("orgId", ORG))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].userId").value("user-9"))
            .andExpect(jsonPath("$[0].fullName").value("Lê Văn C"));

        verify(directory).facilityResolvers(ORG, DEPT);
    }

    @Test
    @DisplayName("Thiếu X-Internal-Api-Key: 401, không gọi service")
    void usersLookupWithoutKeyIsUnauthorized() throws Exception {
        mvc.perform(get("/internal/users/lookup")
                .param("orgId", ORG)
                .param("ids", "user-1"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        verify(directory, never()).names(any(), any());
    }

    @Test
    @DisplayName("Sai X-Internal-Api-Key: 401, không gọi service")
    void facilityResolversWithWrongKeyIsUnauthorized() throws Exception {
        mvc.perform(get("/internal/departments/{departmentId}/facility-resolvers", DEPT)
                .header("X-Internal-Api-Key", "internal-test-key-0123456789abcdeX")
                .param("orgId", ORG))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Service authentication required"));

        verify(directory, never()).facilityResolvers(any(), any());
    }

    @Test
    @DisplayName("Khóa cấu hình ngắn hơn 32 ký tự bị coi là không hợp lệ")
    void shortConfiguredKeyIsRejected() throws Exception {
        MockMvc shortKey = MockMvcBuilders
            .standaloneSetup(new InternalDirectoryController(directory))
            .addFilters(new InternalApiFilter("short-key", new ObjectMapper()))
            .build();

        shortKey.perform(get("/internal/users/lookup")
                .header("X-Internal-Api-Key", "short-key")
                .param("orgId", ORG)
                .param("ids", "user-1"))
            .andExpect(status().isUnauthorized());

        verify(directory, never()).names(any(), any());
    }
}
