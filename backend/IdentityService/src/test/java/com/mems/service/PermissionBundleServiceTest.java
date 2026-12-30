package com.mems.service;

import com.mems.exception.AppException;
import com.mems.repository.PermissionBundleRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@JdbcTest
@Sql("classpath:identity-test-schema.sql")
@Import({PermissionBundleRepository.class, PermissionBundleService.class})
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:pkg_test;MODE=MySQL;DB_CLOSE_DELAY=-1"
})
class PermissionBundleServiceTest {

    @Autowired private PermissionBundleService service;

    @Test
    void enforcesScopeAndAntiEscalationAndSupportsCloneAndDeactivate() {
        // 1. Chặn đưa quyền toàn tổ chức vào gói phòng ban
        assertThrows(AppException.class, () -> service.create(
            "org-1", "owner-1", true, Set.of(), Map.of(),
            null, "Goi sai pham vi", "Test", "DEPARTMENT",
            Set.of("org.audit.view")));

        // 2. Chặn nhân sự cấp quyền vượt quá quyền bản thân nắm giữ
        assertThrows(AppException.class, () -> service.create(
            "org-1", "staff-1", false, Set.of("employee.view"), Map.of(),
            null, "Goi leo thang", "Test", "DEPARTMENT",
            Set.of("employee.view", "employee.delete")));

        // 3. OWNER tạo gói phòng ban hợp lệ, nhân bản và ngừng sử dụng
        var created = service.create(
            "org-1", "owner-1", true, Set.of(), Map.of(),
            null, "Goi duyet hoc ky", "Dung cho truong khoa", "DEPARTMENT",
            Set.of("class.view", "semester.confirm_completion"));
        assertNotNull(created.id());
        assertTrue(created.active());

        var cloned = service.cloneBundle("org-1", created.id(), "owner-1", true, Set.of(), Map.of(), "Goi ban sao");
        assertNotEquals(created.id(), cloned.id());
        assertEquals(created.permissions(), cloned.permissions());

        var deactivated = service.setActive("org-1", created.id(), false, "owner-1", true);
        assertFalse(deactivated.active());
    }
}
