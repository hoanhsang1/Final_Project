package com.mems.service;

import com.mems.dto.OrgScheduleSettingDto;
import com.mems.dto.OrgScheduleSettingRequest;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.OrgScheduleSettingRepository;
import com.mems.schedule.OrgScheduleSetting;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.TreeSet;

@Service
public class OrgScheduleSettingService {
    private final OrgScheduleSettingRepository repository;

    public OrgScheduleSettingService(OrgScheduleSettingRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public OrgScheduleSettingDto get(String orgId) {
        return toDto(repository.getOrDefault(orgId));
    }

    @Transactional(readOnly = true)
    public OrgScheduleSetting getDomain(String orgId) {
        return repository.getOrDefault(orgId);
    }

    @Transactional
    public OrgScheduleSettingDto update(String orgId, String actorId, OrgScheduleSettingRequest request) {
        if (request == null || request.allowedWeekdays() == null || request.allowedWeekdays().isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "allowedWeekdays is required");
        }
        Set<Integer> days = new TreeSet<>();
        for (Integer d : request.allowedWeekdays()) {
            if (d == null || d < 1 || d > 7) {
                throw new AppException(ErrorCode.VALIDATION_ERROR, "allowedWeekdays must contain values in 1..7");
            }
            days.add(d);
        }
        if (request.morningEndTime() == null || request.afternoonEndTime() == null
            || !request.morningEndTime().isBefore(request.afternoonEndTime())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "morningEndTime must be before afternoonEndTime");
        }
        repository.upsert(orgId, days, request.morningEndTime(), request.afternoonEndTime(), actorId);
        return get(orgId);
    }

    private OrgScheduleSettingDto toDto(OrgScheduleSetting setting) {
        return new OrgScheduleSettingDto(
            setting.sortedWeekdays(),
            setting.morningEndTime(),
            setting.afternoonEndTime(),
            setting.updatedAt()
        );
    }
}
