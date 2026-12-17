package com.mems.controller;

import com.mems.dto.RepairerCandidateResponse;
import com.mems.service.FacilityHeadPolicy;
import com.mems.service.FacilityRepairerService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Tra cứu nội bộ (X-Internal-Api-Key): Trưởng phòng và nhân viên sửa chữa CSVC. */
@RestController
@RequestMapping("/internal/facility")
public class InternalFacilityController {
    private final FacilityHeadPolicy policy;
    private final FacilityRepairerService repairers;

    public InternalFacilityController(FacilityHeadPolicy policy, FacilityRepairerService repairers) {
        this.policy = policy;
        this.repairers = repairers;
    }

    @GetMapping("/heads")
    public Map<String, Object> heads(@RequestParam String orgId) {
        return Map.of("userIds", policy.responsibleHeadIds(orgId));
    }

    public record UserNamesRequest(String orgId, List<String> userIds) {}

    @GetMapping("/repairers")
    public List<RepairerCandidateResponse> repairers(@RequestParam String orgId,
                                                     @RequestParam(required = false) String departmentId) {
        return repairers.findRepairers(orgId, departmentId);
    }

    @PostMapping("/user-names")
    public Map<String, String> userNames(@RequestBody UserNamesRequest request) {
        if (request == null) return Map.of();
        return repairers.resolveUserNames(request.orgId(), request.userIds());
    }
}
