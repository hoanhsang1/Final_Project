
package com.mems.service;

import com.mems.entity.RefreshToken;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.IRefreshTokenRepository;
import com.mems.service.impl.IRefreshTokenService;
import com.mems.util.AppTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class RefreshTokenService implements IRefreshTokenService {

    private final IRefreshTokenRepository repository;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(IRefreshTokenRepository repository) {
        this.repository = repository;
    }

    /**
     * Mốc thời gian ghi vào issued_at/expires_at/revoked_at. Dùng {@link AppTime} (+07 cố định) để
     * cùng khung với cột DEFAULT CURRENT_TIMESTAMP và với phiên MySQL; so hạn token vì vậy vẫn
     * đúng vì cả hai vế cùng một nguồn.
     */
    private LocalDateTime now() {
        return AppTime.now();
    }

    @Override
    public String createRefreshToken(String accountId) {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        String tokenHash = hashToken(rawToken);
        LocalDateTime now = now();

        RefreshToken entity = new RefreshToken(
                UUID.randomUUID().toString(),
                accountId,
                tokenHash,
                now,
                now.plusDays(7)
        );

        repository.save(entity);

        return rawToken;
    }

    @Override
    public RefreshToken validateAndLock(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw invalidToken();
        }

        RefreshToken token = repository
                .findByTokenHash(hashToken(rawToken))
                .orElseThrow(this::invalidToken);

        if (token.getRevokedAt() != null) {
            // Token đã xoay/thu hồi bị dùng lại → coi là lộ token, thu hồi toàn bộ phiên.
            repository.revokeAllActive(token.getAccountId(), now());
            throw invalidToken();
        }

        if (!token.getExpiresAt().isAfter(now())) {
            throw invalidToken();
        }

        return token;
    }

    @Override
    public String rotate(RefreshToken oldToken) {

        // Tao token moi
        String newRawToken = createRefreshToken(
                oldToken.getAccountId()
        );

        // Tim ban ghi moi qua hash
        RefreshToken newToken = repository
                .findByTokenHash(hashToken(newRawToken))
                .orElseThrow(() -> new IllegalStateException(
                        "New refresh token not found"
                ));

        // Thu hoi token cu
        oldToken.setRevokedAt(now());
        oldToken.setReplacedBy(newToken.getId());

        repository.save(oldToken);

        return newRawToken;
    }

    @Override
    public void revoke(RefreshToken token) {
        token.setRevokedAt(now());
        repository.save(token);
    }

    private AppException invalidToken() {
        return new AppException(ErrorCode.INVALID_REFRESH_TOKEN);
    }

    private String hashToken(String rawToken) {
        try {
            byte[] hash = MessageDigest
                    .getInstance("SHA-256")
                    .digest(
                        rawToken.getBytes(StandardCharsets.UTF_8)
                    );

            return HexFormat.of().formatHex(hash);

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Could not hash refresh token", ex
            );
        }
    }
}
