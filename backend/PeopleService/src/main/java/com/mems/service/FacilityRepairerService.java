package com.mems.service;

import com.mems.dto.RepairerCandidateResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tìm nhân viên ACTIVE có quyền hiệu lực `facility.computer.repair` (chức vụ, bundle, uỷ quyền),
 * loại trừ Owner, kèm cờ `isTeacher` để FacilityService loại trừ giáo viên đang có tiết dạy.
 */
@Service
public class FacilityRepairerService {
    public static final String REPAIR_PERMISSION = "facility.computer.repair";

    private final JdbcTemplate jdbc;
    private final EffectivePermissionsService effectivePermissions;

    public FacilityRepairerService(JdbcTemplate jdbc, EffectivePermissionsService effectivePermissions) {
        this.jdbc = jdbc;
        this.effectivePermissions = effectivePermissions;
    }

    @Transactional(readOnly = true)
    public List<RepairerCandidateResponse> findRepairers(String orgId, String departmentId) {
        if (orgId == null || orgId.isBlank()) return List.of();
        List<MemberRow> members = jdbc.query("""
            SELECT dm.user_id, dm.department_id,
                   COALESCE(sp.full_name, dm.username, dm.user_id) AS full_name,
                   (tp.user_id IS NOT NULL) AS is_teacher
            FROM department_member dm
            LEFT JOIN staff_profile sp ON sp.user_id=dm.user_id AND sp.org_id=dm.org_id
            LEFT JOIN teacher_profile tp ON tp.user_id=dm.user_id AND tp.org_id=dm.org_id
            WHERE dm.org_id=? AND dm.status='ACTIVE'
              AND (dm.role IS NULL OR dm.role NOT IN ('OWNER', 'ORG_OWNER'))
            ORDER BY dm.user_id
            """, (rs, n) -> new MemberRow(
                rs.getString("user_id"),
                rs.getString("department_id"),
                rs.getString("full_name"),
                rs.getBoolean("is_teacher")),
            orgId);

        String requestedDept = (departmentId != null && !departmentId.isBlank()) ? departmentId : null;
        List<RepairerCandidateResponse> result = new ArrayList<>();
        for (MemberRow member : members) {
            String targetDept = requestedDept != null ? requestedDept : member.departmentId();
            var resolved = effectivePermissions.resolve(orgId, member.userId(), targetDept);
            if (resolved.permissions().contains(REPAIR_PERMISSION)) {
                result.add(new RepairerCandidateResponse(
                    member.userId(), member.fullName(), member.departmentId(), member.isTeacher()));
            }
        }
        return result;
    }

    /** Tra cứu tên hiển thị (nhân sự hoặc sinh viên) theo danh sách userId trong cùng org. */
    @Transactional(readOnly = true)
    public Map<String, String> resolveUserNames(String orgId, Collection<String> userIds) {
        if (orgId == null || orgId.isBlank() || userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        List<String> cleanIds = userIds.stream()
            .filter(id -> id != null && !id.isBlank())
            .map(String::trim)
            .distinct()
            .toList();
        if (cleanIds.isEmpty()) return Map.of();

        String placeholders = String.join(",", Collections.nCopies(cleanIds.size(), "?"));
        Map<String, String> names = new LinkedHashMap<>();

        List<Object> staffArgs = new ArrayList<>();
        staffArgs.add(orgId);
        staffArgs.addAll(cleanIds);
        jdbc.query("""
            SELECT dm.user_id, COALESCE(sp.full_name, dm.username, dm.user_id) AS display_name
            FROM department_member dm
            LEFT JOIN staff_profile sp ON sp.user_id=dm.user_id AND sp.org_id=dm.org_id
            WHERE dm.org_id=? AND dm.user_id IN (""" + placeholders + ")",
            rs -> {
                names.put(rs.getString("user_id"), rs.getString("display_name"));
            }, staffArgs.toArray());

        List<String> remaining = cleanIds.stream().filter(id -> !names.containsKey(id)).toList();
        if (!remaining.isEmpty()) {
            String studentPlaceholders = String.join(",", Collections.nCopies(remaining.size(), "?"));
            List<Object> studentArgs = new ArrayList<>();
            studentArgs.add(orgId);
            studentArgs.addAll(remaining);
            jdbc.query("""
                SELECT id, COALESCE(full_name, account_username, id) AS display_name
                FROM student
                WHERE org_id=? AND id IN (""" + studentPlaceholders + ")",
                rs -> {
                    names.put(rs.getString("id"), rs.getString("display_name"));
                }, studentArgs.toArray());
        }
        return names;
    }

    private record MemberRow(String userId, String departmentId, String fullName, boolean isTeacher) {}
}
