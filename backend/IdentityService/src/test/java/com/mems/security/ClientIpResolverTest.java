package com.mems.security;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * IP dùng làm khoá giới hạn tần suất: chỉ tin {@code X-Forwarded-For} khi cấu
 * hình cho phép, nếu không client tự đổi header là né được giới hạn.
 */
class ClientIpResolverTest {

    @Test
    @DisplayName("mặc định: bỏ qua X-Forwarded-For, dùng IP kết nối thật")
    void ignoresForwardedHeaderByDefault() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.7");
        request.addHeader("X-Forwarded-For", "203.0.113.5");

        assertThat(new ClientIpResolver(false).resolve(request)).isEqualTo("10.0.0.7");
    }

    @Test
    @DisplayName("bật tin proxy: lấy IP đầu tiên trong X-Forwarded-For")
    void usesForwardedHeaderWhenTrusted() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.7");
        request.addHeader("X-Forwarded-For", "203.0.113.5, 10.0.0.1, 10.0.0.2");

        assertThat(new ClientIpResolver(true).resolve(request)).isEqualTo("203.0.113.5");
    }

    @Test
    @DisplayName("bật tin proxy nhưng thiếu header: quay về IP kết nối thật")
    void fallsBackWhenHeaderMissing() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.7");

        assertThat(new ClientIpResolver(true).resolve(request)).isEqualTo("10.0.0.7");
    }

    @Test
    @DisplayName("header rỗng hoặc chỉ có dấu phẩy: quay về IP kết nối thật")
    void fallsBackWhenHeaderEmpty() {
        MockHttpServletRequest blank = new MockHttpServletRequest();
        blank.setRemoteAddr("10.0.0.7");
        blank.addHeader("X-Forwarded-For", "   ");

        MockHttpServletRequest commas = new MockHttpServletRequest();
        commas.setRemoteAddr("10.0.0.7");
        commas.addHeader("X-Forwarded-For", " , 10.0.0.1");

        assertThat(new ClientIpResolver(true).resolve(blank)).isEqualTo("10.0.0.7");
        assertThat(new ClientIpResolver(true).resolve(commas)).isEqualTo("10.0.0.7");
    }
}
