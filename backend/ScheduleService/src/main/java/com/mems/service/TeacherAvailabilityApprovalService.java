package com.mems.service;

import com.mems.dto.PendingAvailabilityResponse;
import com.mems.dto.TeacherAvailabilityCreateRequest;
import com.mems.dto.TeacherAvailabilityEntryResponse;
import com.mems.dto.TeacherUnavailableTimeRequest;
import com.mems.dto.TeacherUnavailableTimeResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.TeacherAvailabilityRepository;
import com.mems.repository.TeacherUnavailableTimeRepository;
import com.mems.repository.TimeSlotRepository;
import com.mems.schedule.TeacherAvailability;
import com.mems.schedule.TeacherUnavailableTime;
import com.mems.schedule.TimeSlot;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

/** Quản lý quy trình đăng ký & duyệt lịch bận cố định và đột xuất của giáo viên. */
@Service
public class TeacherAvailabilityApprovalService {
    private final TeacherAvailabilityRepository availability;
    private final TeacherUnavailableTimeRepository unavailableTimes;
    private final TimeSlotRepository timeSlots;

    public TeacherAvailabilityApprovalService(TeacherAvailabilityRepository availability,
                                              TeacherUnavailableTimeRepository unavailableTimes,
                                              TimeSlotRepository timeSlots) {
        this.availability = availability;
        this.unavailableTimes = unavailableTimes;
        this.timeSlots = timeSlots;
    }

    @Transactional(readOnly = true)
    public List<TeacherAvailabilityEntryResponse> listWeeklyForTeacher(String orgId, String teacherId) {
        return availability.listEntriesByTeacher(orgId, teacherId);
    }

    @Transactional(readOnly = true)
    public List<TeacherUnavailableTimeResponse> listAdHocForTeacher(String orgId, String teacherId) {
        return unavailableTimes.listByTeacher(orgId, teacherId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PendingAvailabilityResponse listByStatus(String orgId, String status) {
        String norm = (status == null || status.isBlank()) ? "PENDING" : status.trim().toUpperCase(Locale.ROOT);
        return new PendingAvailabilityResponse(
            availability.listEntriesByStatus(orgId, norm),
            unavailableTimes.listByStatus(orgId, norm).stream().map(this::toResponse).toList()
        );
    }

    @Transactional
    public TeacherAvailabilityEntryResponse createWeeklyRequest(
        String orgId, String teacherId, String actorId, boolean autoApprove,
        TeacherAvailabilityCreateRequest req
    ) {
        validateWeekly(orgId, req);
        String kind = req.kind().trim().toUpperCase(Locale.ROOT);
        String status = autoApprove ? "APPROVED" : "PENDING";
        String approvedBy = autoApprove ? actorId : null;
        Instant approvedAt = autoApprove ? Instant.now() : null;
        String id = availability.insertRequest(
            orgId, teacherId, req.weekday(), req.fromPeriod(), req.toPeriod(), kind,
            status, trimToNull(req.reason()), actorId, approvedBy, approvedAt
        );
        return availability.listEntriesByTeacher(orgId, teacherId).stream()
            .filter(e -> e.id().equals(id))
            .findFirst()
            .orElseThrow();
    }

    @Transactional
    public TeacherUnavailableTimeResponse createAdHoc(
        String orgId, String teacherId, String actorId, boolean autoApprove,
        TeacherUnavailableTimeRequest req
    ) {
        if (req == null || req.startAt() == null || req.endAt() == null
            || !req.endAt().isAfter(req.startAt())) {
            throw new AppException(ErrorCode.INVALID_TIME_RANGE);
        }
        String reason = trimToNull(req.reason());
        if (reason == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "reason is required");
        }
        String status = autoApprove ? "APPROVED" : "PENDING";
        String approvedBy = autoApprove ? actorId : null;
        Instant approvedAt = autoApprove ? Instant.now() : null;
        String id = unavailableTimes.insert(
            orgId, teacherId, req.startAt(), req.endAt(), reason, status,
            actorId, approvedBy, approvedAt
        );
        return unavailableTimes.findById(orgId, id).map(this::toResponse).orElseThrow();
    }

    @Transactional
    public void cancelOwnAdHoc(String orgId, String teacherId, String id) {
        int deleted = unavailableTimes.deleteOwnPending(orgId, teacherId, id);
        if (deleted == 0) {
            throw new AppException(ErrorCode.CONFLICT,
                "Only your own PENDING request can be cancelled");
        }
    }

    @Transactional
    public void approveWeekly(String orgId, String teacherId, String id, String approvedBy) {
        int updated = availability.approve(orgId, teacherId, id, approvedBy);
        if (updated == 0) {
            throw new AppException(ErrorCode.CONFLICT, "Availability request is not PENDING");
        }
    }

    @Transactional
    public void rejectWeekly(String orgId, String teacherId, String id, String approvedBy, String rejectReason) {
        int updated = availability.reject(orgId, teacherId, id, approvedBy, trimToNull(rejectReason));
        if (updated == 0) {
            throw new AppException(ErrorCode.CONFLICT, "Availability request is not PENDING");
        }
    }

    @Transactional
    public void approveAdHoc(String orgId, String teacherId, String id, String approvedBy) {
        int updated = unavailableTimes.approve(orgId, teacherId, id, approvedBy);
        if (updated == 0) {
            throw new AppException(ErrorCode.CONFLICT, "Unavailable time request is not PENDING");
        }
    }

    @Transactional
    public void rejectAdHoc(String orgId, String teacherId, String id, String approvedBy, String rejectReason) {
        int updated = unavailableTimes.reject(orgId, teacherId, id, approvedBy, trimToNull(rejectReason));
        if (updated == 0) {
            throw new AppException(ErrorCode.CONFLICT, "Unavailable time request is not PENDING");
        }
    }

    private void validateWeekly(String orgId, TeacherAvailabilityCreateRequest req) {
        if (req == null || req.weekday() < 1 || req.weekday() > 7
            || req.fromPeriod() < 1 || req.toPeriod() < req.fromPeriod()) {
            throw new AppException(ErrorCode.TEACHER_AVAILABILITY_INVALID);
        }
        int maxPeriod = timeSlots.listByOrg(orgId).stream()
            .mapToInt(TimeSlot::periodNo).max().orElse(0);
        if (maxPeriod > 0 && req.toPeriod() > maxPeriod) {
            throw new AppException(ErrorCode.TEACHER_AVAILABILITY_INVALID,
                "period range exceeds configured time slots");
        }
        try {
            TeacherAvailability.Kind.valueOf(req.kind().trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new AppException(ErrorCode.TEACHER_AVAILABILITY_INVALID,
                "kind must be AVAILABLE or UNAVAILABLE");
        }
    }

    private TeacherUnavailableTimeResponse toResponse(TeacherUnavailableTime item) {
        return new TeacherUnavailableTimeResponse(
            item.id(), item.teacherId(), item.startAt(), item.endAt(),
            item.reason(), item.status(), item.requestedBy(),
            item.approvedBy(), item.approvedAt(), item.rejectReason(), item.createdAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
