package com.mems.controller;

import com.mems.dto.AutoScheduleResult;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import com.mems.service.AutoScheduleService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * D5: endpoint cũ `/auto-generate` phải mặc định chạy preview (dryRun=true).
 * Không khởi động Spring/DB — chỉ kiểm tra tham số truyền xuống service.
 */
class AutoScheduleControllerTest {
    private static final String ORG = "org-1";
    private static final String DEPT = "dept-1";
    private static final String BODY = """
        {
          "classIds": ["class-1"],
          "dateFrom": "2026-12-01",
          "dateTo": "2026-12-01",
          "slots": [{"startTime": "08:00:00", "endTime": "09:00:00"}]
        }
        """;

    private final AutoScheduleService autoScheduleService = mock(AutoScheduleService.class);
    private final Actor actor = mock(Actor.class);
    private final OrganizationModuleGuard modules = mock(OrganizationModuleGuard.class);
    private final AutoScheduleController controller =
        new AutoScheduleController(autoScheduleService, actor, modules);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(controller).build();

    @BeforeEach
    void setUp() {
        when(actor.orgId()).thenReturn(ORG);
        var result = new AutoScheduleResult(List.of(), List.of(), new AutoScheduleResult.Summary(0, 0, 0));
        when(autoScheduleService.generate(eq(ORG), eq(DEPT), any(), eq(true))).thenReturn(result);
        when(autoScheduleService.generate(eq(ORG), eq(DEPT), any(), eq(false))).thenReturn(result);
    }

    @Test
    @DisplayName("Gọi thiếu dryRun phải chạy preview, không ghi DB")
    void missingDryRunDefaultsToPreview() throws Exception {
        mvc.perform(post("/departments/{departmentId}/schedules/auto-generate", DEPT)
                .contentType(MediaType.APPLICATION_JSON)
                .content(BODY))
            .andExpect(status().isOk());

        verify(autoScheduleService).generate(eq(ORG), eq(DEPT), any(), eq(true));
    }

    @Test
    @DisplayName("Gọi rõ dryRun=false vẫn giữ hành vi ghi cho client cũ")
    void explicitFalseStillWrites() throws Exception {
        mvc.perform(post("/departments/{departmentId}/schedules/auto-generate", DEPT)
                .param("dryRun", "false")
                .contentType(MediaType.APPLICATION_JSON)
                .content(BODY))
            .andExpect(status().isOk());

        verify(autoScheduleService).generate(eq(ORG), eq(DEPT), any(), eq(false));
    }
}
