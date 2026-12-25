package com.mems.repository;

import com.mems.schedule.OrgScheduleSetting;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Time;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Repository
public class OrgScheduleSettingRepository {
    private final JdbcTemplate jdbc;

    public OrgScheduleSettingRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<OrgScheduleSetting> findByOrg(String orgId) {
        List<OrgScheduleSetting> rows = jdbc.query("""
            SELECT org_id, allowed_weekdays, morning_end_time, afternoon_end_time, updated_at
            FROM org_schedule_setting
            WHERE org_id = ?
            """, (rs, i) -> {
            String raw = rs.getString("allowed_weekdays");
            Set<Integer> days = parseWeekdays(raw);
            Time morning = rs.getTime("morning_end_time");
            Time afternoon = rs.getTime("afternoon_end_time");
            Timestamp ts = rs.getTimestamp("updated_at");
            return new OrgScheduleSetting(
                rs.getString("org_id"),
                days,
                morning == null ? OrgScheduleSetting.DEFAULT_MORNING_END : morning.toLocalTime(),
                afternoon == null ? OrgScheduleSetting.DEFAULT_AFTERNOON_END : afternoon.toLocalTime(),
                ts == null ? null : ts.toInstant()
            );
        }, orgId);
        return rows.stream().findFirst();
    }

    public OrgScheduleSetting getOrDefault(String orgId) {
        return findByOrg(orgId).orElseGet(() -> OrgScheduleSetting.defaults(orgId));
    }

    public void upsert(String orgId, Set<Integer> allowedWeekdays,
                       LocalTime morningEndTime, LocalTime afternoonEndTime,
                       String updatedBy) {
        String csv = new TreeSet<>(allowedWeekdays).stream()
            .map(String::valueOf)
            .collect(Collectors.joining(","));
        jdbc.update("""
            INSERT INTO org_schedule_setting
              (org_id, allowed_weekdays, morning_end_time, afternoon_end_time, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, NOW(3))
            ON DUPLICATE KEY UPDATE
              allowed_weekdays = VALUES(allowed_weekdays),
              morning_end_time = VALUES(morning_end_time),
              afternoon_end_time = VALUES(afternoon_end_time),
              updated_by = VALUES(updated_by),
              updated_at = NOW(3)
            """, orgId, csv, Time.valueOf(morningEndTime), Time.valueOf(afternoonEndTime), updatedBy);
    }

    private Set<Integer> parseWeekdays(String raw) {
        if (raw == null || raw.isBlank()) return OrgScheduleSetting.DEFAULT_WEEKDAYS;
        Set<Integer> result = Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .map(Integer::parseInt)
            .filter(d -> d >= 1 && d <= 7)
            .collect(Collectors.toCollection(TreeSet::new));
        return result.isEmpty() ? OrgScheduleSetting.DEFAULT_WEEKDAYS : result;
    }
}
