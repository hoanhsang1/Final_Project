package com.mems.controller;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.service.LicenseService;
import com.mems.service.SetupService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class InstallerSecurityTest {

    private LicenseService licenseService;
    private SetupService setupService;
    private InstallerController controller;

    @BeforeEach
    void setUp() {
        licenseService = mock(LicenseService.class);
        setupService = mock(SetupService.class);
        MockEnvironment env = new MockEnvironment().withProperty("INSTALLER_API_KEY", "super-secret-installer-key");
        controller = new InstallerController(licenseService, setupService, env);
    }

    @Test
    @DisplayName("9 & 10. Rejects requests without valid X-Installer-Key (OWNER cannot call installer/license APIs)")
    void rejectsMissingOrWrongInstallerKey() {
        assertThatThrownBy(() -> controller.activateLicense(null, Map.of("licenseKey", "MEMS1.a.b")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.INSTALLER_UNAUTHORIZED));

        assertThatThrownBy(() -> controller.activateLicense("wrong-key", Map.of("licenseKey", "MEMS1.a.b")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.INSTALLER_UNAUTHORIZED));

        assertThatThrownBy(() -> controller.configureOrganization("wrong-key", Map.of("name", "Hacked")))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.INSTALLER_UNAUTHORIZED));

        verifyNoInteractions(licenseService, setupService);
    }
}
