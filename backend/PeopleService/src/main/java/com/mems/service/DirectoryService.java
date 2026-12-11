package com.mems.service;

import com.mems.dto.FacilityResolverResponse;
import com.mems.dto.UserLookupResponse;
import com.mems.repository.DirectoryRepository;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Tra cứu tên người và danh sách người xử lý sự cố cho FacilityService. */
@Service
public class DirectoryService {
    private final DirectoryRepository directory;
    private final EffectivePermissionsService permissions;

    public DirectoryService(DirectoryRepository directory, EffectivePermissionsService permissions) {
        this.directory = directory;
        this.permissions = permissions;
    }

    public List<UserLookupResponse> names(String orgId, Collection<String> userIds) {
        return directory.names(orgId, userIds);
    }

    /** Nhân viên ACTIVE của phòng ban có quyền `facility.issue.resolve` đang hiệu lực. */
    public List<FacilityResolverResponse> facilityResolvers(String orgId, String departmentId) {
        List<String> members = directory.activeDepartmentMembers(orgId, departmentId);
        if (members.isEmpty()) return List.of();
        List<String> allowed = members.stream()
            .filter(userId -> permissions.resolve(orgId, userId, departmentId)
                .permissions().contains("facility.issue.resolve"))
            .toList();
        if (allowed.isEmpty()) return List.of();
        Map<String, String> names = new HashMap<>();
        directory.names(orgId, allowed).forEach(user -> names.put(user.userId(), user.fullName()));
        // Thiếu hồ sơ nhân sự thì dùng tên đăng nhập để ô chọn vẫn đọc được.
        directory.usernames(orgId, allowed).forEach(user -> names.putIfAbsent(user.userId(), user.fullName()));
        return allowed.stream()
            .map(userId -> new FacilityResolverResponse(userId, names.get(userId)))
            .toList();
    }
}
