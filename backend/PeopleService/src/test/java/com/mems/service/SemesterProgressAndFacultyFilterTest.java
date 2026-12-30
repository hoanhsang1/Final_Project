package com.mems.service;

import com.mems.client.ScheduleClient;
import com.mems.exception.AppException;
import com.mems.repository.ClassSubjectRepository;
import com.mems.repository.CurriculumRepository;
import com.mems.repository.SchoolClassRepository;
import com.mems.repository.SemesterProgressRepository;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@JdbcTest
@Sql("classpath:people-test-schema.sql")
@Import({
    SchoolClassRepository.class,
    ClassSubjectRepository.class,
    CurriculumRepository.class,
    SemesterProgressRepository.class
})
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:semester_test;MODE=MySQL;DB_CLOSE_DELAY=-1"
})
class SemesterProgressAndFacultyFilterTest {

    @Autowired private JdbcTemplate jdbc;
    @Autowired private SchoolClassRepository classRepo;
    @Autowired private ClassSubjectRepository classSubjectRepo;
    @Autowired private CurriculumRepository curriculumRepo;
    @Autowired private SemesterProgressRepository progressRepo;

    private SemesterProgressService semesterService;
    private ScheduleClient scheduleClient;

    @BeforeEach
    void setUp() {
        Actor actor = mock(Actor.class);
        when(actor.orgId()).thenReturn("org-1");
        when(actor.userId()).thenReturn("dean-1");
        OrganizationModuleGuard moduleGuard = mock(OrganizationModuleGuard.class);
        scheduleClient = mock(ScheduleClient.class);
        when(scheduleClient.classSemesterSummary(anyString(), anyString())).thenReturn(Map.of());

        semesterService = new SemesterProgressService(
            progressRepo, classRepo, classSubjectRepo, curriculumRepo, scheduleClient, actor, moduleGuard);

        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("INSERT INTO department(id, org_id, name, created_at) VALUES ('fac-cntt', 'org-1', 'Khoa CNTT', ?)", now);
        jdbc.update("INSERT INTO department(id, org_id, name, created_at) VALUES ('fac-kt', 'org-1', 'Khoa Kinh te', ?)", now);
        jdbc.update("INSERT INTO subject_category(id, org_id, name, name_unaccented, created_at) VALUES ('cat-shared', 'org-1', 'Ngoai ngu', 'Ngoai ngu', ?)", now);
        jdbc.update("INSERT INTO subject(id, org_id, code, name, name_unaccented, category_id, created_at) VALUES ('sub-eng', 'org-1', 'ENG1', 'Tieng Anh', 'Tieng Anh', 'cat-shared', ?)", now);
        jdbc.update("INSERT INTO subject(id, org_id, code, name, name_unaccented, category_id, created_at) VALUES ('sub-java', 'org-1', 'JAVA', 'Lap trinh Java', 'Lap trinh Java', 'cat-shared', ?)", now);

        classRepo.create("cls-cntt", "org-1", "CNTT-1", "Lop CNTT 1", "2026", null, "fac-cntt", null, null, "active", "admin");
        classRepo.create("cls-kt", "org-1", "KT-1", "Lop KT 1", "2026", null, "fac-kt", null, null, "active", "admin");
        classRepo.create("cls-unmapped", "org-1", "OLD-1", "Lop cu", "2026", null, null, null, null, "active", "admin");

        classSubjectRepo.addSubject("cls-cntt", "sub-eng", 4, 90, 2, 1, null, "MANUAL", null);
        classSubjectRepo.addSubject("cls-kt", "sub-eng", 4, 90, 2, 1, null, "MANUAL", null);
    }

    @Test
    void facultyFilterReturnsOnlySelectedFacultyClassesAndListsUnmapped() {
        var cntt = classRepo.list("org-1", 1, 20, null, null, false, null, null, null, false, null, "fac-cntt");
        @SuppressWarnings("unchecked")
        var cnttItems = (java.util.List<com.mems.dto.SchoolClassResponse>) cntt.get("items");
        assertEquals(1, cnttItems.size());
        assertEquals("CNTT-1", cnttItems.get(0).classCode());

        var unmapped = classRepo.listUnmappedFacultyClasses("org-1");
        assertEquals(1, unmapped.size());
        assertEquals("OLD-1", unmapped.get(0).get("classCode"));
    }

    @Test
    void blocksSemesterTransitionWhenScheduledButNotExecutedOrFailed() {
        // Đã xếp đủ 4 buổi nhưng mới học 2 buổi, còn 2 buổi scheduled -> chưa đủ điều kiện
        when(scheduleClient.classSemesterSummary("org-1", "cls-cntt"))
            .thenReturn(Map.of("sub-eng", new ScheduleClient.SubjectSessionSummary(4, 2, 2)));

        var progress = semesterService.evaluateProgress("cls-cntt", 1);
        assertFalse(progress.eligibleForNextSemester());
        assertTrue(progress.subjects().get(0).scheduledComplete());
        assertFalse(progress.subjects().get(0).executionComplete());

        assertThrows(AppException.class,
            () -> semesterService.confirmCompletionAndRequestNextSemester("cls-cntt", 1, true, "Test", null));

        // Đã học đủ 4 buổi nhưng kết quả FAILED -> vẫn chặn
        when(scheduleClient.classSemesterSummary("org-1", "cls-cntt"))
            .thenReturn(Map.of("sub-eng", new ScheduleClient.SubjectSessionSummary(4, 4, 0)));
        semesterService.updateSubjectProgress("cls-cntt", "sub-eng", 4, "FAILED");
        var failedProgress = semesterService.evaluateProgress("cls-cntt", 1);
        assertFalse(failedProgress.eligibleForNextSemester());
        assertThrows(AppException.class,
            () -> semesterService.confirmCompletionAndRequestNextSemester("cls-cntt", 1, true, "Test", null));

        // Đạt kết quả PASSED -> cho phép xác nhận & gửi yêu cầu xếp lịch HK2
        semesterService.updateSubjectProgress("cls-cntt", "sub-eng", 4, "PASSED");
        var confirmed = semesterService.confirmCompletionAndRequestNextSemester("cls-cntt", 1, true, "Hoan thanh HK1", "OK");
        assertEquals("SCHEDULING_REQUESTED", confirmed.status());
        assertFalse(semesterService.listLogs("cls-cntt").isEmpty());
    }
}
