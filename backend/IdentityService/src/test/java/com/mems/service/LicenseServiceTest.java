package com.mems.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.mems.dto.LicensePayload;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.Signature;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@JdbcTest
class LicenseServiceTest {

    @Autowired
    private JdbcTemplate jdbc;

    private ObjectMapper mapper;
    private KeyPair keyPair;
    private KeyPair otherKeyPair;
    private LicenseService service;

    private static final String ORG_ID = "11111111-1111-4111-8111-111111111111";

    @BeforeEach
    void setUp() throws Exception {
        mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

        KeyPairGenerator kpg = KeyPairGenerator.getInstance("Ed25519");
        keyPair = kpg.generateKeyPair();
        otherKeyPair = kpg.generateKeyPair();

        String pubBase64 = Base64.getEncoder().encodeToString(keyPair.getPublic().getEncoded());
        MockEnvironment env = new MockEnvironment().withProperty("LICENSE_PUBLIC_KEY", pubBase64);
        service = new LicenseService(jdbc, mapper, env);

        jdbc.update("INSERT INTO organization(id, name, org_type, status, setup_completed) VALUES (?, 'Default Org', 'school', 'active', FALSE)", ORG_ID);
        jdbc.update("INSERT INTO module(code, name, is_active, is_core) VALUES ('FACILITY_MANAGEMENT', 'CSVC', TRUE, FALSE)");
        jdbc.update("INSERT INTO module(code, name, is_active, is_core) VALUES ('STUDENT_MANAGEMENT', 'Dao tao', TRUE, FALSE)");
        jdbc.update("INSERT INTO module(code, name, is_active, is_core) VALUES ('SCHEDULE_MANAGEMENT', 'Lich hoc', TRUE, FALSE)");
    }

    @Test
    @DisplayName("1 & 11. Valid license activates only licensed modules and disables others")
    void validLicenseActivatesSubsetOfModules() throws Exception {
        String token = sign(keyPair.getPrivate(), validPayload(
            ORG_ID, List.of("FACILITY_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 50));

        Map<String, Object> status = service.activateLicense(ORG_ID, token, "engineer");

        assertThat(status.get("status")).isEqualTo("ENABLED");
        assertThat(status.get("orgName")).isEqualTo("ABC Company");
        assertThat(status.get("perpetual")).isEqualTo(true);
        assertThat(status.get("unlimitedUsers")).isEqualTo(true);
        assertThat(status).doesNotContainKeys("maxUsers", "currentUsers", "expiresAt");
        assertThat(service.getEnabledModuleCodes(ORG_ID)).containsExactly("FACILITY_MANAGEMENT");

        List<Map<String, Object>> statuses = service.resolveModuleStatuses(ORG_ID);
        assertThat(statuses).anySatisfy(m -> {
            assertThat(m.get("code")).isEqualTo("FACILITY_MANAGEMENT");
            assertThat(m.get("status")).isEqualTo("ENABLED");
        });
        assertThat(statuses).anySatisfy(m -> {
            assertThat(m.get("code")).isEqualTo("STUDENT_MANAGEMENT");
            assertThat(m.get("status")).isEqualTo("DISABLED");
        });
    }

    @Test
    @DisplayName("2. Tampered payload is rejected with LICENSE_INVALID")
    void tamperedPayloadRejected() throws Exception {
        String token = sign(keyPair.getPrivate(), validPayload(
            ORG_ID, List.of("FACILITY_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 50));
        String[] parts = token.split("\\.");
        String tamperedPayload = Base64.getUrlEncoder().withoutPadding().encodeToString(
            mapper.writeValueAsBytes(validPayload(
                ORG_ID, List.of("FACILITY_MANAGEMENT", "STUDENT_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 999)));
        String tampered = parts[0] + "." + tamperedPayload + "." + parts[2];

        assertThatThrownBy(() -> service.verifyToken(tampered, ORG_ID))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.LICENSE_INVALID));
    }

    @Test
    @DisplayName("3. Invalid signature (wrong private key) is rejected with LICENSE_INVALID")
    void invalidSignatureRejected() throws Exception {
        String token = sign(otherKeyPair.getPrivate(), validPayload(
            ORG_ID, List.of("FACILITY_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 50));

        assertThatThrownBy(() -> service.verifyToken(token, ORG_ID))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.LICENSE_INVALID));
    }

    @Test
    @DisplayName("4. Existing license with past expiresAt remains valid (perpetual policy)")
    void pastExpiresAtLicenseRemainsValid() throws Exception {
        String legacyDatedToken = sign(keyPair.getPrivate(), validPayload(
            ORG_ID, List.of("FACILITY_MANAGEMENT"), Instant.now().minus(1, ChronoUnit.DAYS), 50));

        Map<String, Object> status = service.activateLicense(ORG_ID, legacyDatedToken, "engineer");
        assertThat(status.get("status")).isEqualTo("ENABLED");
        assertThat(service.getEnabledModuleCodes(ORG_ID)).containsExactly("FACILITY_MANAGEMENT");
    }

    @Test
    @DisplayName("4b. Perpetual license without expiresAt and maxUsers activates cleanly")
    void perpetualPayloadWithoutExpiryOrMaxUsersActivates() throws Exception {
        LicensePayload perpetual = new LicensePayload(
            "MEMS-2026-PERP", ORG_ID, "Perpetual Org",
            List.of("FACILITY_MANAGEMENT"), Instant.now().minus(1, ChronoUnit.HOURS),
            null, null, 1
        );
        String token = sign(keyPair.getPrivate(), perpetual);
        Map<String, Object> status = service.activateLicense(ORG_ID, token, "engineer");
        assertThat(status.get("status")).isEqualTo("ENABLED");
    }

    @Test
    @DisplayName("5. License for another organizationId is rejected with LICENSE_ORG_MISMATCH")
    void wrongOrgRejected() throws Exception {
        String token = sign(keyPair.getPrivate(), validPayload(
            "99999999-9999-4999-8999-999999999999", List.of("FACILITY_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 50));

        assertThatThrownBy(() -> service.activateLicense(ORG_ID, token, "engineer"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.LICENSE_ORG_MISMATCH));
    }

    @Test
    @DisplayName("6. License containing unknown module is rejected with INVALID_MODULE")
    void unknownModuleRejected() throws Exception {
        String token = sign(keyPair.getPrivate(), validPayload(
            ORG_ID, List.of("NON_EXISTENT_MODULE"), Instant.now().plus(30, ChronoUnit.DAYS), 50));

        assertThatThrownBy(() -> service.activateLicense(ORG_ID, token, "engineer"))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.INVALID_MODULE));
    }

    @Test
    @DisplayName("8. Allows unlimited account creation when license is valid, still blocks when license is missing")
    void allowsUnlimitedUsersWithValidLicense() throws Exception {
        assertThatThrownBy(() -> service.requireUserQuotaAvailable(ORG_ID))
            .isInstanceOf(AppException.class)
            .satisfies(ex -> assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.LICENSE_INVALID));

        String token = sign(keyPair.getPrivate(), validPayload(
            ORG_ID, List.of("FACILITY_MANAGEMENT"), Instant.now().plus(30, ChronoUnit.DAYS), 1));
        service.activateLicense(ORG_ID, token, "engineer");

        jdbc.update("INSERT INTO account(id, org_id, username, email, password_hash, status) VALUES ('acc-1', ?, 'owner', 'o@a.com', 'h', 'active')", ORG_ID);

        // No longer throws USER_LIMIT_EXCEEDED even when currentUsers >= legacy maxUsers
        service.requireUserQuotaAvailable(ORG_ID);
    }

    private LicensePayload validPayload(String orgId, List<String> modules, Instant expiresAt, int maxUsers) {
        return new LicensePayload(
            "MEMS-2026-001",
            orgId,
            "ABC Company",
            modules,
            Instant.now().minus(1, ChronoUnit.HOURS),
            expiresAt,
            maxUsers,
            1
        );
    }

    private String sign(PrivateKey privateKey, LicensePayload payload) throws Exception {
        byte[] payloadBytes = mapper.writeValueAsBytes(payload);
        String payloadB64 = Base64.getUrlEncoder().withoutPadding().encodeToString(payloadBytes);
        byte[] content = ("MEMS1." + payloadB64).getBytes(StandardCharsets.UTF_8);

        Signature signer = Signature.getInstance("Ed25519");
        signer.initSign(privateKey);
        signer.update(content);
        String sigB64 = Base64.getUrlEncoder().withoutPadding().encodeToString(signer.sign());
        return "MEMS1." + payloadB64 + "." + sigB64;
    }
}
