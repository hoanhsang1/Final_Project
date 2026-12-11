package com.mems.controller;

import com.mems.dto.FacilityResolverResponse;
import com.mems.dto.UserLookupResponse;
import com.mems.service.DirectoryService;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** API nội bộ (X-Internal-Api-Key): tra tên người và người xử lý sự cố CSVC. */
@RestController
@RequestMapping("/internal")
public class InternalDirectoryController {
    private final DirectoryService directory;

    public InternalDirectoryController(DirectoryService directory) {
        this.directory = directory;
    }

    @GetMapping("/users/lookup")
    @Transactional(readOnly = true)
    public List<UserLookupResponse> users(@RequestParam String orgId,
                                          @RequestParam List<String> ids) {
        return directory.names(orgId, ids);
    }

    @GetMapping("/departments/{departmentId}/facility-resolvers")
    @Transactional(readOnly = true)
    public List<FacilityResolverResponse> facilityResolvers(@PathVariable String departmentId,
                                                            @RequestParam String orgId) {
        return directory.facilityResolvers(orgId, departmentId);
    }
}
