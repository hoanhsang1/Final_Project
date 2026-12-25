package com.mems.scheduling;

import com.mems.client.EligibleTeacherInfo;
import com.mems.dto.SessionRequirement;
import com.mems.schedule.OrgScheduleSetting;
import com.mems.schedule.TeacherUnavailableTime;
import com.mems.schedule.TimeRange;
import com.mems.schedule.TimeSlot;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class AutoScheduleSolverTeacherConstraintsTest {
    private final AutoScheduleSolver solver = new AutoScheduleSolver();
    private final List<TimeSlot> slots = SolverFixtures.slots();
    private final List<SolverRoom> rooms = List.of(SolverFixtures.normal("R1", 40));

    @Test
    @DisplayName("Chặn ngày trùng teacher_unavailable_time APPROVED nhưng bỏ qua PENDING/REJECTED")
    void adHocUnavailableRespectsApprovalStatus() {
        LocalDate mon = SolverFixtures.monday(0);
        LocalDate sun = mon.plusDays(6);
        TimeRange mondayBlock = SolverFixtures.block(mon, 1, slots);

        TeacherUnavailableTime pending = new TeacherUnavailableTime(
            "u1", "org", "T1", mondayBlock.start(), mondayBlock.end(), "Bận", "PENDING",
            "T1", null, null, null, Instant.now(), null);
        TeacherUnavailableTime rejected = new TeacherUnavailableTime(
            "u2", "org", "T1", mondayBlock.start(), mondayBlock.end(), "Bận", "REJECTED",
            "T1", "A1", Instant.now(), "Không duyệt", Instant.now(), null);
        TeacherUnavailableTime approvedAllMon = new TeacherUnavailableTime(
            "u3", "org", "T1",
            SolverFixtures.block(mon, 1, slots).start(),
            SolverFixtures.block(mon, 9, slots).end(),
            "Công tác", "APPROVED", "T1", "A1", Instant.now(), null, Instant.now(), null);

        SessionRequirement req = SolverFixtures.requirement("C1", "S1", "T1", 1, 1, 20, "NORMAL", mon, sun, 1);

        // PENDING / REJECTED không chặn slot thứ 2
        SolverResult resPending = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            OrgScheduleSetting.defaults("org"), Map.of(), Map.of("T1", List.of(pending, rejected))));
        assertThat(resPending.placements()).hasSize(1);
        assertThat(resPending.placements().get(0).date()).isEqualTo(mon);

        // APPROVED cả ngày thứ 2 phải tránh thứ 2
        SolverResult resApproved = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            OrgScheduleSetting.defaults("org"), Map.of(), Map.of("T1", List.of(approvedAllMon))));
        assertThat(resApproved.placements()).hasSize(1);
        assertThat(resApproved.placements().get(0).date()).isNotEqualTo(mon);
    }

    @Test
    @DisplayName("Trần maxPeriodsPerDay là Hard: không vượt quá giới hạn ngày")
    void dailyLimitIsHardConstraint() {
        LocalDate mon = SolverFixtures.monday(0);
        SessionRequirement req = SolverFixtures.requirement("C1", "S1", "T1", 1, 1, 20, "NORMAL", mon, mon.plusDays(5), 1);
        // Mỗi buổi 90p = 2 tiết; đặt trần 1 tiết/ngày -> phải rơi vào unscheduled
        EffectiveTeacherConstraint tight = new EffectiveTeacherConstraint("T1", "THINH_GIANG", 1, 10, 1, 0, Map.of());

        SolverResult result = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            OrgScheduleSetting.defaults("org"), Map.of("T1", tight), Map.of()));
        assertThat(result.placements()).isEmpty();
        assertThat(result.unscheduled()).hasSize(1);
        assertThat(result.unscheduled().get(0).reason()).contains("giới hạn số tiết tối đa trong ngày");
    }

    @Test
    @DisplayName("Mặc định OrgScheduleSetting chỉ cho phép T2–T7 (loại trừ Chủ nhật)")
    void orgAllowedWeekdaysExcludesSunday() {
        LocalDate sun = SolverFixtures.monday(0).plusDays(6); // Chỉ có Chủ nhật trong cửa sổ
        SessionRequirement req = SolverFixtures.requirement("C1", "S1", "T1", 1, 1, 20, "NORMAL", sun, sun, 1);

        SolverResult result = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            new OrgScheduleSetting("org", Set.of(1, 2, 3, 4, 5, 6), LocalTime.of(12, 0), LocalTime.of(18, 0), null),
            Map.of(), Map.of()));
        assertThat(result.placements()).isEmpty();
        assertThat(result.unscheduled()).hasSize(1);
    }

    @Test
    @DisplayName("Soft Constraint: Ưu tiên GV có priority=1 (+80) nhưng không biến thành Hard")
    void subjectPriorityPrefersPrimaryTeacher() {
        LocalDate mon = SolverFixtures.monday(0);
        SessionRequirement req = new SessionRequirement(
            "C1", "C1", "S1", "S1", null,
            List.of(
                new EligibleTeacherInfo("T_SUB", "T_SUB", "DP"),
                new EligibleTeacherInfo("T_MAIN", "T_MAIN", "DP")
            ),
            1, 1, SolverFixtures.SESSION_MINUTES, "NORMAL", 20, mon, mon.plusDays(5), 1);

        Map<String, EffectiveTeacherConstraint> constraints = Map.of(
            "T_SUB", new EffectiveTeacherConstraint("T_SUB", "CO_HUU", 6, 20, 4, 15, Map.of("S1", 2)),
            "T_MAIN", new EffectiveTeacherConstraint("T_MAIN", "CO_HUU", 6, 20, 4, 15, Map.of("S1", 1))
        );

        SolverResult result = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            OrgScheduleSetting.defaults("org"), constraints, Map.of()));
        assertThat(result.placements()).hasSize(1);
        assertThat(result.placements().get(0).teacherId()).isEqualTo("T_MAIN");
    }

    @Test
    @DisplayName("Giữ đúng bộ trọng số CandidateOrder đã chốt")
    void candidateOrderWeightsMatchConfirmedSpec() {
        double base = CandidateOrder.score(1.0, false, false, 0, 0, 0, 2, 0, false, false, false);
        double primary = CandidateOrder.score(1.0, false, false, 0, 0, 0, 1, 0, false, false, false);
        double oneGap = CandidateOrder.score(1.0, false, false, 0, 0, 0, 2, 1, false, false, false);
        double consec = CandidateOrder.score(1.0, false, false, 0, 0, 0, 2, 0, true, false, false);
        double minBreak = CandidateOrder.score(1.0, false, false, 0, 0, 0, 2, 0, false, true, false);
        double late = CandidateOrder.score(1.0, false, false, 0, 0, 0, 2, 0, false, false, true);

        assertThat(primary - base).isEqualTo(80d);
        assertThat(base - oneGap).isEqualTo(25d);
        assertThat(base - consec).isEqualTo(40d);
        assertThat(base - minBreak).isEqualTo(30d);
        assertThat(base - late).isEqualTo(20d);
    }

    @Test
    @DisplayName("Giữ nguyên giáo viên cố định (5.1 A), không tự thay thế khi bận")
    void keepsAssignedTeacherEvenIfUnavailable() {
        LocalDate mon = SolverFixtures.monday(0);
        TimeRange fullMon = SolverFixtures.block(mon, 1, slots);
        SessionRequirement req = new SessionRequirement(
            "C1", "C1", "S1", "S1", "T_FIXED",
            List.of(
                new EligibleTeacherInfo("T_FIXED", "Fixed", "DP"),
                new EligibleTeacherInfo("T_OTHER", "Other", "DP")
            ),
            1, 1, SolverFixtures.SESSION_MINUTES, "NORMAL", 20, mon, mon, 1);

        // Chặn T_FIXED cả ngày thứ 2 (bằng unavailable APPROVED toàn ngày)
        TeacherUnavailableTime fullDay = new TeacherUnavailableTime(
            "u-full", "org", "T_FIXED",
            mon.atStartOfDay(com.mems.schedule.ScheduleRules.BUSINESS_ZONE).toInstant(),
            mon.plusDays(1).atStartOfDay(com.mems.schedule.ScheduleRules.BUSINESS_ZONE).toInstant(),
            "Nghỉ phép", "APPROVED", "T_FIXED", "A1", Instant.now(), null, Instant.now(), null);

        SolverResult result = solver.solve(new SolverInput(
            List.of(req), slots, rooms, Map.of(), Map.of(), List.of(), SolverOptions.defaults(),
            OrgScheduleSetting.defaults("org"), Map.of(), Map.of("T_FIXED", List.of(fullDay))));

        assertThat(result.placements()).isEmpty();
        assertThat(result.unscheduled()).hasSize(1);
    }

    @Test
    @DisplayName("Regression #3: 1 môn không có candidate không làm hủy các môn hợp lệ khác trong cùng stage")
    void unplaceablePlanDoesNotBlockOtherValidPlansInSameStage() {
        LocalDate mon = SolverFixtures.monday(0);
        LocalDate fri = mon.plusDays(4);

        // Môn 1: T_TIGHT có maxPeriodsPerDay=1 -> không thể xếp buổi 90p (2 tiết)
        SessionRequirement impossible = SolverFixtures.requirement("C1", "S_IMPOSSIBLE", "T_TIGHT", 1, 1, 20, "NORMAL", mon, fri, 1);
        // Môn 2 & 3: hoàn toàn hợp lệ trong cùng stage 1
        SessionRequirement validA = SolverFixtures.requirement("C1", "S_VALID_A", "T_OK", 1, 1, 20, "NORMAL", mon, fri, 1);
        SessionRequirement validB = SolverFixtures.requirement("C2", "S_VALID_B", "T_OK", 1, 1, 20, "NORMAL", mon, fri, 1);

        EffectiveTeacherConstraint tight = new EffectiveTeacherConstraint("T_TIGHT", "THINH_GIANG", 1, 4, 1, 0, Map.of());

        SolverResult result = solver.solve(new SolverInput(
            List.of(impossible, validA, validB), slots, rooms, Map.of(), Map.of(), List.of(),
            SolverOptions.defaults(), OrgScheduleSetting.defaults("org"),
            Map.of("T_TIGHT", tight), Map.of()));

        assertThat(result.placements()).hasSize(2);
        assertThat(result.placements())
            .extracting(SolverPlacement::subjectId)
            .containsExactlyInAnyOrder("S_VALID_A", "S_VALID_B");
        assertThat(result.unscheduled()).hasSize(1);
        assertThat(result.unscheduled().get(0).subjectId()).isEqualTo("S_IMPOSSIBLE");
        assertThat(result.unscheduled().get(0).reason()).contains("giới hạn số tiết tối đa trong ngày");
    }
}
