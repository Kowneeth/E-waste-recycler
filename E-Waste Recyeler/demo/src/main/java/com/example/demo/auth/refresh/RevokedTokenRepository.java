package com.example.demo.auth.refresh;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RevokedTokenRepository
        extends JpaRepository<RevokedTokenEntity, String> {

    long deleteAllByExpiresAtBefore(Instant expiresAt);
}
