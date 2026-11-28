package com.mems.client;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PeopleNotificationClientTest {

    private MockRestServiceServer server;
    private PeopleNotificationClient client;

    @BeforeEach
    void setUp() {
        RestTemplate http = new RestTemplateBuilder().rootUri("http://people").build();
        server = MockRestServiceServer.bindTo(http).build();
        client = new PeopleNotificationClient(http);
    }

    @Test
    @DisplayName("Gửi thông báo nội bộ tới PeopleService")
    void sendsNotification() {
        server.expect(requestTo("http://people/internal/notifications"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        client.notify("org-1", "user-1", "ORG_APPROVED", "Đã duyệt", "Nội dung", "ORGANIZATION", "org-1");

        server.verify();
    }

    @Test
    @DisplayName("Lỗi PeopleService không làm hỏng luồng gọi")
    void failSoftOnError() {
        server.expect(requestTo("http://people/internal/notifications"))
            .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));

        assertThatCode(() ->
            client.notify("org-1", "user-1", "PASSWORD_RESET", "Đặt lại mật khẩu", null, "ACCOUNT", "user-1")
        ).doesNotThrowAnyException();
    }
}
