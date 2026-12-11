package com.mems.controller;

import com.mems.dto.EquipmentResponse;
import com.mems.dto.IssueReportRequest;
import com.mems.dto.IssueResponse;
import com.mems.dto.RoomResponse;
import com.mems.security.Actor;
import com.mems.service.FacilityService;
import com.mems.service.PhotoStorage;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Tự phục vụ cho học sinh: báo sự cố thiết bị trong phòng học của lớp mình và
 * xem lại sự cố do chính mình báo. Không dùng mã quyền phòng ban vì học sinh
 * không thuộc phòng ban; chỉ kiểm vai trò STUDENT từ JWT.
 */
@RestController
@RequestMapping("/my/facility-issues")
@PreAuthorize("isAuthenticated()")
public class StudentFacilityController {
    private final FacilityService facilities;
    private final PhotoStorage photos;
    private final Actor actor;

    public StudentFacilityController(FacilityService facilities, PhotoStorage photos, Actor actor) {
        this.facilities = facilities;
        this.photos = photos;
        this.actor = actor;
    }

    @GetMapping("/rooms")
    public List<RoomResponse> rooms() {
        requireStudent();
        return facilities.myRooms(actor.orgId(), actor.userId());
    }

    @GetMapping("/equipment")
    public List<EquipmentResponse> equipment(@RequestParam(required = false) String roomId) {
        requireStudent();
        return facilities.myEquipment(actor.orgId(), actor.userId(), roomId);
    }

    @GetMapping
    public List<IssueResponse> issues() {
        requireStudent();
        return facilities.myIssues(actor.orgId(), actor.userId());
    }

    @PostMapping
    public ResponseEntity<IssueResponse> report(@Valid @RequestBody IssueReportRequest request) {
        requireStudent();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(facilities.reportMyIssue(actor.orgId(), actor.userId(), request));
    }

    @PostMapping("/{issueId}/photo")
    public IssueResponse uploadPhoto(@PathVariable String issueId,
                                     @RequestParam("file") MultipartFile file) {
        requireStudent();
        String url = photos.save(file);
        return facilities.attachMyPhoto(actor.orgId(), actor.userId(), issueId, url);
    }

    private void requireStudent() {
        actor.orgId();
        if ("STUDENT".equals(actor.role()) || actor.authorities().contains("ROLE_STUDENT")) return;
        throw actor.forbidden("Chỉ học sinh dùng được màn báo sự cố này");
    }
}
