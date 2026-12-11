package com.mems.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;

/** Tra phòng học đã xếp cho các lớp (dùng nội bộ cho FacilityService). */
@Repository
public class ClassRoomLookupRepository {
    private final JdbcTemplate jdbc;

    public ClassRoomLookupRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<String> roomsOfClasses(String orgId, Collection<String> classIds) {
        if (orgId == null || classIds == null || classIds.isEmpty()) return List.of();
        List<String> ids = classIds.stream().filter(id -> id != null && !id.isBlank()).distinct().toList();
        if (ids.isEmpty()) return List.of();
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(ids);
        return jdbc.queryForList("""
            SELECT DISTINCT s.room_id
            FROM session s
            JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.class_id IN (%s) AND s.room_id IS NOT NULL
              AND s.deleted_at IS NULL AND c.deleted_at IS NULL AND s.status<>'cancelled'
            ORDER BY s.room_id
            """.formatted(placeholders), String.class, args.toArray());
    }
}
