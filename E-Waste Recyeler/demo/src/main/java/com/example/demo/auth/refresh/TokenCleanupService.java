package com.example.demo.auth.refresh;

import java.time.Instant;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TokenCleanupService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final RevokedTokenRepository revokedTokenRepository;

    public TokenCleanupService(
            RefreshTokenRepository refreshTokenRepository,
            RevokedTokenRepository revokedTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.revokedTokenRepository = revokedTokenRepository;
    }

    @Scheduled(fixedDelayString = "${app.token-cleanup.interval-ms:3600000}")
    @Transactional
    public void purgeExpiredTokens() {
        Instant now = Instant.now();
        refreshTokenRepository.deleteAllByExpiresAtBefore(now);
        revokedTokenRepository.deleteAllByExpiresAtBefore(now);
    }
}
