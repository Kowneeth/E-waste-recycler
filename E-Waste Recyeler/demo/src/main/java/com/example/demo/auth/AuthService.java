package com.example.demo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.auth.dto.AuthResponse;
import com.example.demo.auth.dto.LoginRequest;
import com.example.demo.auth.dto.RegistrationRequest;
import com.example.demo.auth.jwt.JwtService;
import com.example.demo.auth.jwt.JwtToken;
import com.example.demo.auth.refresh.RefreshTokenService;
import com.example.demo.user.UserEntity;
import com.example.demo.user.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final int maxFailedAttempts;
    private final long lockSeconds;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            @org.springframework.beans.factory.annotation.Value(
                    "${app.auth.max-failed-attempts:5}") int maxFailedAttempts,
            @org.springframework.beans.factory.annotation.Value(
                    "${app.auth.lock-seconds:900}") long lockSeconds) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockSeconds = lockSeconds;
    }

    @Transactional
    public AuthSession register(RegistrationRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        UserEntity user = new UserEntity(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                "USER");
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        return createSession(user);
    }

    public AuthSession login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            email,
                            request.password()));
        } catch (LockedException exception) {
            throw new ResponseStatusException(
                    HttpStatus.LOCKED,
                    "Account temporarily locked. Try again later.");
        } catch (AuthenticationException exception) {
            java.time.Instant now = java.time.Instant.now();
            userRepository.recordFailedLogin(
                    email,
                    now,
                    maxFailedAttempts,
                    now.plusSeconds(lockSeconds));
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password.");
        }

        userRepository.resetFailedLogins(email);
        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password."));
        return createSession(user);
    }

    public AuthSession refresh(String rawRefreshToken) {
        try {
            RefreshTokenService.RefreshRotation rotation =
                    refreshTokenService.rotate(rawRefreshToken);
            JwtToken token = jwtService.generateToken(
                    rotation.email(),
                    rotation.role());
            return new AuthSession(
                    new AuthResponse(
                            token.value(),
                            "Bearer",
                            token.expiresAt()),
                    rotation.rawToken());
        } catch (RefreshTokenService.InvalidRefreshTokenException exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh session is invalid or expired.");
        }
    }

    private AuthSession createSession(UserEntity user) {
        String refreshToken = refreshTokenService.issue(user);
        return createSession(user, refreshToken);
    }

    private AuthSession createSession(
            UserEntity user,
            String refreshToken) {
        JwtToken token = jwtService.generateToken(user.getEmail(), user.getRole());
        return new AuthSession(
                new AuthResponse(
                        token.value(),
                        "Bearer",
                        token.expiresAt()),
                refreshToken);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(java.util.Locale.ROOT);
    }
}
