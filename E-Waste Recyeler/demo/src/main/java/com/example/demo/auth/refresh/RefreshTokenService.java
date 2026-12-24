package com.example.demo.auth.refresh;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.user.UserEntity;

@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final long expirationSeconds;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            @Value("${app.refresh.expiration-seconds:604800}") long expirationSeconds) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.expirationSeconds = expirationSeconds;
    }

    @Transactional
    public String issue(UserEntity user) {
        String rawToken = UUID.randomUUID().toString()
                + UUID.randomUUID().toString();
        String hash = hash(rawToken);
        refreshTokenRepository.save(
                new RefreshTokenEntity(
                        hash,
                        user,
                        Instant.now().plusSeconds(expirationSeconds)));
        return rawToken;
    }

    @Transactional
    public RefreshRotation rotate(String rawToken) {
        String currentHash = hash(rawToken);
        RefreshTokenEntity current = refreshTokenRepository.findByTokenHashForUpdate(
                currentHash)
                .orElseThrow(() -> new InvalidRefreshTokenException());
        Instant now = Instant.now();
        if (!current.isActive(now)) {
            throw new InvalidRefreshTokenException();
        }

        String replacement = UUID.randomUUID().toString()
                + UUID.randomUUID().toString();
        String replacementHash = hash(replacement);
        current.replaceWith(replacementHash, now);
        refreshTokenRepository.save(
                new RefreshTokenEntity(
                        replacementHash,
                        current.getUser(),
                        now.plusSeconds(expirationSeconds)));
        return new RefreshRotation(
                current.getUser().getEmail(),
                current.getUser().getRole(),
                replacement);
    }

    @Transactional
    public void revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(hash(rawToken))
                .ifPresent(token -> token.revoke(Instant.now()));
    }

    public static String hash(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                    "SHA-256 is unavailable.",
                    exception);
        }
    }

    public record RefreshRotation(
            String email,
            String role,
            String rawToken) {
    }

    public static class InvalidRefreshTokenException
            extends RuntimeException {
    }
}
