package com.mems.controller;

import com.mems.repository.ClassRoomLookupRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** API nội bộ (X-Internal-Api-Key): phòng học của các lớp đã có buổi học. */
@RestController
@RequestMapping("/internal")
public class InternalClassRoomController {
    private final ClassRoomLookupRepository rooms;

    public InternalClassRoomController(ClassRoomLookupRepository rooms) {
        this.rooms = rooms;
    }

    @GetMapping("/classes/rooms")
    @Transactional(readOnly = true)
    public List<String> classRooms(@RequestParam String orgId,
                                   @RequestParam List<String> classIds) {
        return rooms.roomsOfClasses(orgId, classIds);
    }
}
