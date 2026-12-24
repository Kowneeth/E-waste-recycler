package com.example.demo.user;

import java.util.Optional;
import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmail(String email);

    boolean existsByEmail(String email);

    @Modifying
    @Transactional
    @Query(value = """
            UPDATE users
            SET failed_login_attempts = failed_login_attempts + 1,
                last_failed_login_at = :now,
                locked_until = CASE
                    WHEN failed_login_attempts + 1 >= :maxAttempts
                    THEN :lockedUntil
                    ELSE locked_until
                END
            WHERE email = :email
              AND (locked_until IS NULL OR locked_until <= :now)
            """, nativeQuery = true)
    int recordFailedLogin(
            @Param("email") String email,
            @Param("now") Instant now,
            @Param("maxAttempts") int maxAttempts,
            @Param("lockedUntil") Instant lockedUntil);

    @Modifying
    @Transactional
    @Query("""
            UPDATE UserEntity user
            SET user.failedLoginAttempts = 0,
                user.lockedUntil = NULL,
                user.lastFailedLoginAt = NULL
            WHERE user.email = :email
            """)
    int resetFailedLogins(@Param("email") String email);
}
