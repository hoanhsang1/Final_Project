package com.mems.security;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FacilityHeadGuardTest {
    private PeopleFacilityClient people;
    private Actor actor;
    private FacilityHeadGuard guard;

    @BeforeEach
    void setUp() {
        people = mock(PeopleFacilityClient.class);
        actor = mock(Actor.class);
        guard = new FacilityHeadGuard(people, actor);
        when(people.facilityHeadIds("org-1")).thenReturn(Set.of("head-1"));
    }

    @Test
    void headPasses() {
        when(actor.userId()).thenReturn("head-1");
        guard.requireFacilityHead("org-1");
    }

    @Test
    void nonHeadIsForbidden() {
        when(actor.userId()).thenReturn("staff-1");
        assertThatThrownBy(() -> guard.requireFacilityHead("org-1"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getCode())
                .isEqualTo(ErrorCode.FACILITY_HEAD_REQUIRED.name()));
    }

    @Test
    void ownerBypassesLookup() {
        when(actor.owner()).thenReturn(true);
        guard.requireFacilityHead("org-1");
        assertThat(guard.isFacilityHead("org-1")).isTrue();
    }
}
