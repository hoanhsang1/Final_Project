package com.mems.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FacilityHeadPolicyTest {
    private JdbcTemplate jdbc;
    private FacilityHeadPolicy policy;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        policy = new FacilityHeadPolicy(jdbc);
    }

    @Test
    void returnsHeadsOfFacilityDepartment() {
        stubHeads("head-1");
        assertThat(policy.responsibleHeadIds("org-1")).containsExactly("head-1");
    }

    @Test
    void isHeadRequiresExactIdentifiedUser() {
        stubHeads("head-1");
        assertThat(policy.isHead("org-1", "head-1")).isTrue();
        assertThat(policy.isHead("org-1", "head-2")).isFalse();
        assertThat(policy.isHead("org-1", null)).isFalse();
    }

    // ------------------------------------------------------------------ helpers

    private void stubHeads(String... ids) {
        when(jdbc.queryForList(contains("FROM assignment"), eq(String.class),
                eq("org-1"), eq(FacilityHeadPolicy.MODULE_CODE),
                eq("Trưởng phòng"), eq("Trưởng phòng ban"), any(), any()))
            .thenReturn(List.of(ids));
    }
}
