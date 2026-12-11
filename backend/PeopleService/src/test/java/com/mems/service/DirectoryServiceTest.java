package com.mems.service;

import com.mems.dto.FacilityResolverResponse;
import com.mems.dto.UserLookupResponse;
import com.mems.repository.DirectoryRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DirectoryServiceTest {
    private static final String ORG = "org-1";
    private static final String DEPT = "dept-1";
    private static final String RESOLVE = "facility.issue.resolve";

    @Mock
    private DirectoryRepository directory;

    @Mock
    private EffectivePermissionsService permissions;

    @InjectMocks
    private DirectoryService service;

    @Test
    @DisplayName("Phòng ban không có nhân viên ACTIVE: trả rỗng, không hỏi quyền")
    void emptyDepartmentReturnsEmpty() {
        when(directory.activeDepartmentMembers(ORG, DEPT)).thenReturn(List.of());

        assertThat(service.facilityResolvers(ORG, DEPT)).isEmpty();
        verify(permissions, never()).resolve(any(), any(), any());
    }

    @Test
    @DisplayName("Chỉ giữ nhân viên có quyền facility.issue.resolve")
    void keepsOnlyMembersWithResolvePermission() {
        when(directory.activeDepartmentMembers(ORG, DEPT)).thenReturn(List.of("u1", "u2"));
        when(permissions.resolve(ORG, "u1", DEPT))
            .thenReturn(new EffectivePermissionsService.EffectivePermissions(Set.of(RESOLVE), Map.of()));
        when(permissions.resolve(ORG, "u2", DEPT))
            .thenReturn(new EffectivePermissionsService.EffectivePermissions(Set.of("facility.equipment.view"), Map.of()));
        when(directory.names(ORG, List.of("u1")))
            .thenReturn(List.of(new UserLookupResponse("u1", "Nguyễn Văn A")));

        assertThat(service.facilityResolvers(ORG, DEPT))
            .containsExactly(new FacilityResolverResponse("u1", "Nguyễn Văn A"));
        verify(directory, never()).names(ORG, List.of("u1", "u2"));
    }

    @Test
    @DisplayName("Không ai có quyền: trả rỗng")
    void noResolverReturnsEmpty() {
        when(directory.activeDepartmentMembers(ORG, DEPT)).thenReturn(List.of("u1"));
        when(permissions.resolve(ORG, "u1", DEPT))
            .thenReturn(new EffectivePermissionsService.EffectivePermissions(Set.of(), Map.of()));

        assertThat(service.facilityResolvers(ORG, DEPT)).isEmpty();
        verify(directory, never()).names(any(), any());
    }

    @Test
    @DisplayName("Thiếu hồ sơ nhân sự: dùng tên đăng nhập để ô chọn vẫn đọc được")
    void fallsBackToUsernameWhenProfileMissing() {
        when(directory.activeDepartmentMembers(ORG, DEPT)).thenReturn(List.of("u1"));
        when(permissions.resolve(ORG, "u1", DEPT))
            .thenReturn(new EffectivePermissionsService.EffectivePermissions(Set.of(RESOLVE), Map.of()));
        when(directory.names(ORG, List.of("u1"))).thenReturn(List.of());
        when(directory.usernames(ORG, List.of("u1")))
            .thenReturn(List.of(new UserLookupResponse("u1", "nguyenvana")));

        assertThat(service.facilityResolvers(ORG, DEPT))
            .containsExactly(new FacilityResolverResponse("u1", "nguyenvana"));
    }
}
