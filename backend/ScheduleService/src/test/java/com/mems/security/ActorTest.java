package com.mems.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class ActorTest {
    private final Actor actor = new Actor();

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Chủ tổ chức bị chặn dù JWT có sẵn mã schedule.*")
    void ownerCannotUseSchedulePermissions() {
        authenticate("ROLE_OWNER", "schedule.create", "schedule.view");

        assertThat(actor.hasPermission("schedule.create")).isFalse();
        assertThat(actor.hasPermissionIn("schedule.create", "dept-1")).isFalse();
        assertThat(actor.hasAnyPermission(Set.of("schedule.view"))).isFalse();
        assertThat(actor.hasAnyPermissionIn(Set.of("schedule.view"), "dept-1")).isFalse();
    }

    @Test
    @DisplayName("Nhân viên có quyền thì vẫn dùng được lịch")
    void staffWithPermissionCanUseSchedule() {
        authenticate("schedule.create", "schedule.view");

        assertThat(actor.hasPermission("schedule.create")).isTrue();
        assertThat(actor.hasPermissionIn("schedule.create", "dept-1")).isTrue();
        assertThat(actor.hasAnyPermission(Set.of("schedule.view"))).isTrue();
        assertThat(actor.hasAnyPermissionIn(Set.of("schedule.view"), "dept-1")).isTrue();
    }

    private static void authenticate(String... authorities) {
        Jwt jwt = Jwt.withTokenValue("token")
            .header("alg", "none")
            .subject("user-1")
            .claim("orgId", "org-1")
            .claim("departmentId", "dept-1")
            .build();
        List<GrantedAuthority> granted = java.util.Arrays.stream(authorities)
            .map(SimpleGrantedAuthority::new)
            .collect(Collectors.toList());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(jwt, "token", granted));
    }
}
