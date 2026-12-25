package com.mems.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@JdbcTest
class IdentityDataInitializerTest {

    @Autowired
    private JdbcTemplate jdbc;

    private PasswordEncoder encoder;

    @BeforeEach
    void setUp() {
        encoder = new BCryptPasswordEncoder();
        jdbc.update("INSERT INTO role(code,name,scope,description) VALUES ('OWNER','OWNER','organization','Owner')");
        jdbc.update("INSERT INTO module(code,name,is_active,is_core) VALUES ('STUDENT_MANAGEMENT','Quản lý đào tạo',1,1)");
        jdbc.update("INSERT INTO module(code,name,is_active,is_core) VALUES ('SCHEDULE_MANAGEMENT','Quản lý lịch học',1,1)");
        jdbc.update("INSERT INTO module(code,name,is_active,is_core) VALUES ('FACILITY_MANAGEMENT','Quản lý cơ sở vật chất',1,0)");
    }

    @Test
    @DisplayName("Tự động bootstrap Organization + Modules + tài khoản OWNER từ env và idempotent")
    void bootstrapsCleanSingleTenantAndIsIdempotent() {
        MockEnvironment env = new MockEnvironment()
            .withProperty("BOOTSTRAP_OWNER_PASSWORD", "BootstrapOwner#2026")
            .withProperty("BOOTSTRAP_MODULES", "STUDENT_MANAGEMENT,SCHEDULE_MANAGEMENT,FACILITY_MANAGEMENT");
        IdentityDataInitializer initializer = new IdentityDataInitializer(jdbc, encoder, env);

        initializer.bootstrapSingleTenant();
        initializer.bootstrapSingleTenant();

        List<String> orgNames = jdbc.queryForList("SELECT name FROM organization", String.class);
        assertThat(orgNames).containsExactly("Default Organization");

        List<String> usernames = jdbc.queryForList("SELECT username FROM account", String.class);
        assertThat(usernames).containsExactly("owner");

        String hash = jdbc.queryForObject(
            "SELECT password_hash FROM account WHERE username='owner'", String.class);
        assertThat(encoder.matches("BootstrapOwner#2026", hash)).isTrue();

        List<String> roles = jdbc.queryForList("""
            SELECT r.code FROM role r
            JOIN account_role ar ON ar.role_id = r.id
            JOIN account a ON a.id = ar.account_id
            WHERE a.username = 'owner'
            """, String.class);
        assertThat(roles).containsExactly("OWNER");

        List<String> activeModules = jdbc.queryForList(
            "SELECT module_code FROM organization_module WHERE status='active' ORDER BY module_code",
            String.class);
        assertThat(activeModules).containsExactly(
            "FACILITY_MANAGEMENT", "SCHEDULE_MANAGEMENT", "STUDENT_MANAGEMENT");
    }

    @Test
    @DisplayName("Không hardcode mật khẩu: thiếu BOOTSTRAP_OWNER_PASSWORD phải báo lỗi")
    void failsWhenBootstrapPasswordMissing() {
        MockEnvironment env = new MockEnvironment();
        IdentityDataInitializer initializer = new IdentityDataInitializer(jdbc, encoder, env);

        org.assertj.core.api.Assertions.assertThatThrownBy(initializer::bootstrapSingleTenant)
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("BOOTSTRAP_OWNER_PASSWORD");
    }

    @Test
    @DisplayName("Hỗ trợ tùy chỉnh BOOTSTRAP_ORG_NAME, BOOTSTRAP_ADMIN_USERNAME, BOOTSTRAP_ADMIN_PASSWORD")
    void respectsCustomBootstrapEnv() {
        MockEnvironment env = new MockEnvironment()
            .withProperty("BOOTSTRAP_ORG_NAME", "Trường THPT Chuyên Test")
            .withProperty("BOOTSTRAP_ADMIN_USERNAME", "hieutruong")
            .withProperty("BOOTSTRAP_ADMIN_PASSWORD", "MatKhauMoi123!")
            .withProperty("BOOTSTRAP_MODULES", "STUDENT_MANAGEMENT");
        IdentityDataInitializer initializer = new IdentityDataInitializer(jdbc, encoder, env);

        initializer.bootstrapSingleTenant();

        assertThat(jdbc.queryForObject("SELECT name FROM organization", String.class))
            .isEqualTo("Trường THPT Chuyên Test");
        assertThat(jdbc.queryForObject("SELECT username FROM account", String.class))
            .isEqualTo("hieutruong");
        String hash = jdbc.queryForObject(
            "SELECT password_hash FROM account WHERE username='hieutruong'", String.class);
        assertThat(encoder.matches("MatKhauMoi123!", hash)).isTrue();
        assertThat(jdbc.queryForList(
            "SELECT module_code FROM organization_module WHERE status='active'", String.class))
            .containsExactly("STUDENT_MANAGEMENT");
    }
}
