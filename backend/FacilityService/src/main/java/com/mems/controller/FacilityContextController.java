package com.mems.controller;

import com.mems.security.Actor;
import com.mems.security.FacilityHeadGuard;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Thông tin ngữ cảnh cho frontend (không thay thế kiểm tra quyền ở backend). */
@RestController
@RequestMapping("/facility")
@PreAuthorize("isAuthenticated()")
public class FacilityContextController {
    private final FacilityHeadGuard heads;
    private final Actor actor;

    public FacilityContextController(FacilityHeadGuard heads, Actor actor) {
        this.heads = heads;
        this.actor = actor;
    }

    @GetMapping("/me/facility-head")
    public Map<String, Boolean> facilityHead() {
        return Map.of("isFacilityHead", heads.isFacilityHead(actor.orgId()));
    }
}
