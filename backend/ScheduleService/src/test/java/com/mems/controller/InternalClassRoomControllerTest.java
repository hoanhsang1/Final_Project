package com.mems.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.repository.ClassRoomLookupRepository;
import com.mems.security.InternalApiFilter;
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

/** Endpoint nội bộ mới `GET /internal/classes/rooms` (+ cửa khóa X-Internal-Api-Key). */
class InternalClassRoomControllerTest {
    private static final String KEY = "internal-test-key-0123456789abcdef";
    private static final String ORG = "org-1";

    private final ClassRoomLookupRepository rooms = mock(ClassRoomLookupRepository.class);
    private final MockMvc mvc = MockMvcBuilders
        .standaloneSetup(new InternalClassRoomController(rooms))
        .addFilters(new InternalApiFilter(KEY, new ObjectMapper()))
        .build();

    @Test
    @DisplayName("Có đúng khóa: trả danh sách phòng của các lớp")
    void returnsRoomsOfClasses() throws Exception {
        when(rooms.roomsOfClasses(ORG, List.of("class-1", "class-2")))
            .thenReturn(List.of("room-a", "room-b"));

        mvc.perform(get("/internal/classes/rooms")
                .header("X-Internal-Api-Key", KEY)
                .param("orgId", ORG)
                .param("classIds", "class-1", "class-2"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0]").value("room-a"))
            .andExpect(jsonPath("$[1]").value("room-b"));

        verify(rooms).roomsOfClasses(ORG, List.of("class-1", "class-2"));
    }

    @Test
    @DisplayName("Lớp chưa xếp phòng: trả mảng rỗng")
    void classWithoutRoomReturnsEmptyList() throws Exception {
        when(rooms.roomsOfClasses(ORG, List.of("class-1"))).thenReturn(List.of());

        mvc.perform(get("/internal/classes/rooms")
                .header("X-Internal-Api-Key", KEY)
                .param("orgId", ORG)
                .param("classIds", "class-1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("Thiếu X-Internal-Api-Key: 401, không truy vấn DB")
    void missingKeyIsUnauthorized() throws Exception {
        mvc.perform(get("/internal/classes/rooms")
                .param("orgId", ORG)
                .param("classIds", "class-1"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        verify(rooms, never()).roomsOfClasses(any(), any());
    }

    @Test
    @DisplayName("Sai X-Internal-Api-Key: 401, không truy vấn DB")
    void wrongKeyIsUnauthorized() throws Exception {
        mvc.perform(get("/internal/classes/rooms")
                .header("X-Internal-Api-Key", "internal-test-key-0123456789abcdeX")
                .param("orgId", ORG)
                .param("classIds", "class-1"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Service authentication required"));

        verify(rooms, never()).roomsOfClasses(any(), any());
    }
}
