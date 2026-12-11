package com.mems.repository;

import com.mems.dto.UserLookupResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;

/** Tra tên người dùng cho các service khác (nhân viên + học sinh). */
@Repository
public class DirectoryRepository {
    private final JdbcTemplate jdbc;

    public DirectoryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Tên hiển thị của nhân viên hoặc học sinh trong tổ chức; bỏ qua id lạ. */
    public List<UserLookupResponse> names(String orgId, Collection<String> userIds) {
        if (orgId == null || userIds == null || userIds.isEmpty()) return List.of();
        List<String> ids = userIds.stream().filter(id -> id != null && !id.isBlank())
            .distinct().toList();
        if (ids.isEmpty()) return List.of();
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(ids);
        args.add(orgId);
        args.addAll(ids);
        return jdbc.query("""
            SELECT sp.user_id AS user_id, sp.full_name AS full_name
            FROM staff_profile sp
            WHERE sp.org_id=? AND sp.user_id IN (%s)
            UNION ALL
            SELECT s.id AS user_id, s.full_name AS full_name
            FROM student s
            WHERE s.org_id=? AND s.deleted_at IS NULL AND s.id IN (%s)
            """.formatted(placeholders, placeholders),
            (rs, n) -> new UserLookupResponse(rs.getString("user_id"), rs.getString("full_name")),
            args.toArray());
    }

    /** Nhân viên đang ACTIVE trong phòng ban. */
    public List<String> activeDepartmentMembers(String orgId, String departmentId) {
        return jdbc.queryForList("""
            SELECT user_id FROM department_member
            WHERE org_id=? AND department_id=? AND status='ACTIVE'
            ORDER BY appointed_at
            """, String.class, orgId, departmentId);
    }

    /** Tên đăng nhập dự phòng khi chưa có hồ sơ nhân sự. */
    public List<UserLookupResponse> usernames(String orgId, Collection<String> userIds) {
        if (orgId == null || userIds == null || userIds.isEmpty()) return List.of();
        List<String> ids = userIds.stream().filter(id -> id != null && !id.isBlank())
            .distinct().toList();
        if (ids.isEmpty()) return List.of();
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        List<Object> args = new ArrayList<>();
        args.add(orgId);
        args.addAll(ids);
        return jdbc.query("""
            SELECT user_id, username FROM department_member
            WHERE org_id=? AND user_id IN (%s)
            """.formatted(placeholders),
            (rs, n) -> new UserLookupResponse(rs.getString("user_id"), rs.getString("username")),
            args.toArray());
    }
}
