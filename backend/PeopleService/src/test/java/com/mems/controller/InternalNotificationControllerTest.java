package com.mems.controller;

import com.mems.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class InternalNotificationControllerTest {

    @Mock
    private NotificationService notifications;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new InternalNotificationController(notifications)).build();
    }

    @Test
    void createNotification_callsService() throws Exception {
        mvc.perform(post("/internal/notifications")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "orgId": "org-1",
                      "userId": "user-1",
                      "type": "ORG_APPROVED",
                      "title": "Tổ chức đã được duyệt",
                      "body": "Tổ chức A đã được duyệt",
                      "entityType": "ORGANIZATION",
                      "entityId": "org-1"
                    }
                    """))
            .andExpect(status().isOk());

        verify(notifications).notify("org-1", "user-1", "ORG_APPROVED",
            "Tổ chức đã được duyệt", "Tổ chức A đã được duyệt", "ORGANIZATION", "org-1");
    }
}
