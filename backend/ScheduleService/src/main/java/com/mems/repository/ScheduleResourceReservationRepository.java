package com.mems.repository;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.ScheduleDraftRepository.ItemRow;
import com.mems.scheduling.ExistingSession;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

/**
 * Quản lý giữ chỗ tài nguyên (Giáo viên & Phòng học) cho các bản nháp lịch đang chờ Khoa duyệt.
 * Dùng `schedule_resource_lock` (`FOR UPDATE`) để chống race condition giữa các Draft đồng thời.
 */
@Repository
public class ScheduleResourceReservationRepository {
    private final JdbcTemplate jdbc;

    public ScheduleResourceReservationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Khóa bi quan toàn bộ giáo viên & phòng học của các buổi trong Draft (theo thứ tự từ điển
     * để tránh deadlock), kiểm tra xung đột với lịch chính thức (`session`) và các reservation
     * `ACTIVE` của Draft khác, sau đó tạo reservation mới.
     */
    public void reserveForDraft(String orgId, String draftId, List<ItemRow> items, Instant expiresAt) {
        if (items == null || items.isEmpty()) return;

        TreeSet<String> teacherIds = new TreeSet<>();
        TreeSet<String> roomIds = new TreeSet<>();
        for (ItemRow item : items) {
            if (item.teacherId() != null && !item.teacherId().isBlank()) {
                teacherIds.add(item.teacherId());
            }
            if (item.roomId() != null && !item.roomId().isBlank()) {
                roomIds.add(item.roomId());
            }
        }
        for (String teacherId : teacherIds) lockResource(orgId, "teacher", teacherId);
        for (String roomId : roomIds) lockResource(orgId, "room", roomId);

        // Giải phóng reservation cũ của chính draft này (nếu gửi duyệt lại sau REVISION_REQUIRED)
        releaseForDraft(orgId, draftId);

        Timestamp exp = expiresAt != null ? Timestamp.from(expiresAt) : null;
        Timestamp now = Timestamp.from(Instant.now());

        for (ItemRow item : items) {
            if (item.teacherId() != null && !item.teacherId().isBlank()) {
                if (hasActiveReservationConflict(orgId, "TEACHER", item.teacherId(),
                        item.start(), item.end(), draftId)
                    || hasSessionConflict(orgId, "s.teacher_id", item.teacherId(),
                        item.start(), item.end())) {
                    throw new AppException(ErrorCode.TEACHER_SCHEDULE_CONFLICT,
                        "Giáo viên " + safeName(item.teacherName(), item.teacherId())
                            + " đã được giữ chỗ hoặc có lịch dạy trùng khung giờ");
                }
            }
            if (item.roomId() != null && !item.roomId().isBlank()) {
                if (hasActiveReservationConflict(orgId, "ROOM", item.roomId(),
                        item.start(), item.end(), draftId)
                    || hasSessionConflict(orgId, "s.room_id", item.roomId(),
                        item.start(), item.end())) {
                    throw new AppException(ErrorCode.ROOM_SCHEDULE_CONFLICT,
                        "Phòng " + safeName(item.roomCode(), item.roomId())
                            + " đã được giữ chỗ hoặc có lịch học trùng khung giờ");
                }
            }
        }

        for (ItemRow item : items) {
            if (item.teacherId() != null && !item.teacherId().isBlank()) {
                jdbc.update("""
                    INSERT INTO schedule_resource_reservation
                        (id, org_id, draft_id, draft_item_id, resource_type, resource_id,
                         start_time, end_time, status, expires_at, created_at)
                    VALUES (?,?,?,?,?,?,?,?,'ACTIVE',?,?)
                    """,
                    UUID.randomUUID().toString(), orgId, draftId, item.id(),
                    "TEACHER", item.teacherId(),
                    Timestamp.from(item.start()), Timestamp.from(item.end()), exp, now);
            }
            if (item.roomId() != null && !item.roomId().isBlank()) {
                jdbc.update("""
                    INSERT INTO schedule_resource_reservation
                        (id, org_id, draft_id, draft_item_id, resource_type, resource_id,
                         start_time, end_time, status, expires_at, created_at)
                    VALUES (?,?,?,?,?,?,?,?,'ACTIVE',?,?)
                    """,
                    UUID.randomUUID().toString(), orgId, draftId, item.id(),
                    "ROOM", item.roomId(),
                    Timestamp.from(item.start()), Timestamp.from(item.end()), exp, now);
            }
        }
    }

    public void releaseForDraft(String orgId, String draftId) {
        jdbc.update("""
            UPDATE schedule_resource_reservation
            SET status='RELEASED', released_at=?
            WHERE org_id=? AND draft_id=? AND status='ACTIVE'
            """, Timestamp.from(Instant.now()), orgId, draftId);
    }

    public void convertForDraft(String orgId, String draftId) {
        jdbc.update("""
            UPDATE schedule_resource_reservation
            SET status='CONVERTED', released_at=?
            WHERE org_id=? AND draft_id=? AND status='ACTIVE'
            """, Timestamp.from(Instant.now()), orgId, draftId);
    }

    public boolean hasActiveReservationConflict(String orgId, String resourceType, String resourceId,
                                                Instant start, Instant end, String excludeDraftId) {
        if (resourceId == null || resourceId.isBlank()) return false;
        String sql = """
            SELECT COUNT(*) FROM schedule_resource_reservation
            WHERE org_id=? AND status='ACTIVE' AND resource_type=? AND resource_id=?
              AND start_time<? AND end_time>?
            """ + (excludeDraftId == null ? "" : " AND draft_id<>?");
        List<Object> args = new ArrayList<>(List.of(orgId, resourceType, resourceId,
            Timestamp.from(end), Timestamp.from(start)));
        if (excludeDraftId != null) args.add(excludeDraftId);
        Integer count = jdbc.queryForObject(sql, Integer.class, args.toArray());
        return count != null && count > 0;
    }

    /** Trả về các reservation ACTIVE dưới dạng ExistingSession để OccupancyBoard & Solver tránh trùng. */
    public List<ExistingSession> listActiveAsExistingSessions(String orgId, Instant from, Instant to,
                                                              String excludeDraftId) {
        String sql = """
            SELECT r.resource_type, r.resource_id, r.start_time, r.end_time, i.class_id, i.subject_id
            FROM schedule_resource_reservation r
            LEFT JOIN schedule_draft_item i ON i.id = r.draft_item_id
            WHERE r.org_id=? AND r.status='ACTIVE'
              AND r.start_time<? AND r.end_time>?
            """ + (excludeDraftId == null ? "" : " AND r.draft_id<>?");
        List<Object> args = new ArrayList<>(List.of(orgId, Timestamp.from(to), Timestamp.from(from)));
        if (excludeDraftId != null) args.add(excludeDraftId);
        return jdbc.query(sql, (rs, n) -> {
            String type = rs.getString("resource_type");
            String resId = rs.getString("resource_id");
            return new ExistingSession(
                rs.getString("class_id"),
                "TEACHER".equals(type) ? resId : null,
                "ROOM".equals(type) ? resId : null,
                rs.getTimestamp("start_time").toInstant(),
                rs.getTimestamp("end_time").toInstant()
            );
        }, args.toArray());
    }

    public Set<String> reservedRoomIds(String orgId, Instant from, Instant to) {
        List<String> ids = jdbc.queryForList("""
            SELECT DISTINCT resource_id FROM schedule_resource_reservation
            WHERE org_id=? AND status='ACTIVE' AND resource_type='ROOM'
              AND start_time<? AND end_time>?
            """, String.class, orgId, Timestamp.from(to), Timestamp.from(from));
        return new LinkedHashSet<>(ids);
    }

    private boolean hasSessionConflict(String orgId, String column, String value,
                                       Instant start, Instant end) {
        Integer count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM session s JOIN `class` c ON c.id=s.class_id
            WHERE c.org_id=? AND s.deleted_at IS NULL AND c.deleted_at IS NULL
              AND s.status<>'cancelled' AND %s=? AND s.start_time<? AND s.end_time>?
            """.formatted(column), Integer.class,
            orgId, value, Timestamp.from(end), Timestamp.from(start));
        return count != null && count > 0;
    }

    private void lockResource(String orgId, String type, String resourceId) {
        Integer count = jdbc.queryForObject("""
            SELECT COUNT(*) FROM schedule_resource_lock
            WHERE org_id=? AND resource_type=? AND resource_id=?
            """, Integer.class, orgId, type, resourceId);
        if (count == null || count == 0) {
            try {
                jdbc.update("""
                    INSERT INTO schedule_resource_lock(org_id, resource_type, resource_id)
                    VALUES (?,?,?)
                    """, orgId, type, resourceId);
            } catch (DuplicateKeyException ignored) {
                // concurrent insert
            }
        }
        jdbc.queryForList("""
            SELECT resource_id FROM schedule_resource_lock
            WHERE org_id=? AND resource_type=? AND resource_id=? FOR UPDATE
            """, String.class, orgId, type, resourceId);
    }

    private String safeName(String preferred, String fallback) {
        return preferred != null && !preferred.isBlank() ? preferred : fallback;
    }
}
