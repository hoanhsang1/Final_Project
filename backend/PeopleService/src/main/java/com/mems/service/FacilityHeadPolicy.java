package com.mems.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** Xác định Trưởng phòng ban phụ trách module cơ sở vật chất của tổ chức. */
@Service
public class FacilityHeadPolicy {
    public static final String MODULE_CODE = "FACILITY_MANAGEMENT";
    public static final List<String> HEAD_POSITION_NAMES = ClassApprovalPolicy.HEAD_POSITION_NAMES;

    private final JdbcTemplate jdbc;

    public FacilityHeadPolicy(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Set<String> responsibleHeadIds(String orgId) {
        Timestamp now = Timestamp.from(Instant.now());
        List<Object> params = new ArrayList<>(List.of(orgId, MODULE_CODE));
        params.addAll(HEAD_POSITION_NAMES);
        params.add(now);
        params.add(now);
        return new TreeSet<>(jdbc.queryForList("""
            SELECT DISTINCT a.user_id
            FROM assignment a
            JOIN `position` p ON p.id=a.position_id AND p.org_id=a.org_id AND p.deleted_at IS NULL
            JOIN department_module dm ON dm.department_id=a.department_id AND dm.org_id=a.org_id
            WHERE a.org_id=? AND dm.module_code=? AND a.status='ACTIVE'
              AND a.scope_type='DEPARTMENT'
              AND p.scope='DEPARTMENT'
              AND (p.system_code='DEPT_HEAD' OR p.name IN (?,?))
              AND a.effective_from<=? AND (a.effective_to IS NULL OR a.effective_to>=?)
            """, String.class, params.toArray()));
    }

    public boolean isHead(String orgId, String userId) {
        return userId != null && responsibleHeadIds(orgId).contains(userId);
    }
}
