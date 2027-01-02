package com.mems.service;

import com.mems.exception.AppException;
import com.mems.repository.ScheduleDraftRepository;
import com.mems.repository.ScheduleDraftRepository.ItemRow;
import com.mems.repository.ScheduleResourceReservationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@JdbcTest
@Sql("classpath:schedule-test-schema.sql")
@Import({
    ScheduleDraftRepository.class,
    ScheduleResourceReservationRepository.class
})
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:reservation_test;MODE=MySQL;DB_CLOSE_DELAY=-1"
})
class DraftReviewAndReservationTest {

    @Autowired private JdbcTemplate jdbc;
    @Autowired private ScheduleDraftRepository draftRepo;
    @Autowired private ScheduleResourceReservationRepository reservationRepo;

    private Instant t1Start;
    private Instant t1End;

    @BeforeEach
    void setUp() {
        t1Start = Instant.parse("2027-01-04T01:00:00Z");
        t1End = Instant.parse("2027-01-04T02:30:00Z");
        draftRepo.insertDraft("draft-1", "org-1", "dept-gv", "fac-cntt", 1,
            "{\"classIds\":[\"cls-1\"]}", "{}", "user-1", Instant.now());
        draftRepo.insertDraft("draft-2", "org-1", "dept-gv", "fac-kt", 1,
            "{\"classIds\":[\"cls-2\"]}", "{}", "user-2", Instant.now());
    }

    @Test
    void reservesTeacherAndRoomAcrossDraftsAndReleasesOnReject() {
        ItemRow item1 = new ItemRow("item-1", "draft-1", "cls-1", "sub-1",
            "teacher-A", "GV A", "room-101", "P101", "Java",
            t1Start, t1End, 1, false, null, null, false);
        ItemRow item2SameTeacher = new ItemRow("item-2", "draft-2", "cls-2", "sub-2",
            "teacher-A", "GV A", "room-102", "P102", "Toan",
            t1Start, t1End, 1, false, null, null, false);
        ItemRow item2SameRoom = new ItemRow("item-3", "draft-2", "cls-2", "sub-2",
            "teacher-B", "GV B", "room-101", "P101", "Toan",
            t1Start, t1End, 1, false, null, null, false);

        Instant expires = Instant.now().plus(72, ChronoUnit.HOURS);
        reservationRepo.reserveForDraft("org-1", "draft-1", List.of(item1), expires);

        assertTrue(reservationRepo.hasActiveReservationConflict("org-1", "TEACHER", "teacher-A", t1Start, t1End, "draft-2"));
        assertTrue(reservationRepo.hasActiveReservationConflict("org-1", "ROOM", "room-101", t1Start, t1End, "draft-2"));

        // Draft khác không thể giữ trùng giáo viên hoặc trùng phòng
        assertThrows(AppException.class,
            () -> reservationRepo.reserveForDraft("org-1", "draft-2", List.of(item2SameTeacher), expires));
        assertThrows(AppException.class,
            () -> reservationRepo.reserveForDraft("org-1", "draft-2", List.of(item2SameRoom), expires));

        // Giải phóng khi từ chối/hủy -> Draft 2 giữ được bình thường
        reservationRepo.releaseForDraft("org-1", "draft-1");
        assertFalse(reservationRepo.hasActiveReservationConflict("org-1", "TEACHER", "teacher-A", t1Start, t1End, "draft-2"));
        assertDoesNotThrow(() -> reservationRepo.reserveForDraft("org-1", "draft-2", List.of(item2SameTeacher), expires));
    }
}
