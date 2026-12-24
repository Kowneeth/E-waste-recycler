package com.example.demo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.auth.dto.AuthResponse;
import com.example.demo.auth.dto.LoginRequest;
import com.example.demo.auth.dto.RegistrationRequest;
import com.example.demo.auth.refresh.RefreshTokenService;
import com.example.demo.auth.refresh.TokenRevocationService;
import com.example.demo.auth.jwt.JwtService;
import io.jsonwebtoken.JwtException;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final TokenRevocationService tokenRevocationService;
    private final boolean cookieSecure;
    private final long refreshExpirationSeconds;

    public AuthController(
            AuthService authService,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            TokenRevocationService tokenRevocationService,
            @org.springframework.beans.factory.annotation.Value(
                    "${app.cookie.secure:true}") boolean cookieSecure,
            @org.springframework.beans.factory.annotation.Value(
                    "${app.refresh.expiration-seconds:604800}") long refreshExpirationSeconds) {
        this.authService = authService;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.tokenRevocationService = tokenRevocationService;
        this.cookieSecure = cookieSecure;
        this.refreshExpirationSeconds = refreshExpirationSeconds;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegistrationRequest request,
            HttpServletResponse response) {
        AuthSession session = authService.register(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(session.response());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {
        AuthSession session = authService.login(request);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = "refresh_token", required = false)
            String refreshToken,
            HttpServletResponse response) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh session is missing.");
        }
        AuthSession session = authService.refresh(refreshToken);
        addRefreshCookie(response, session.refreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(name = "Authorization", required = false)
            String authorization,
            @CookieValue(name = "refresh_token", required = false)
            String refreshToken,
            HttpServletResponse response) {
        if (authorization != null && authorization.startsWith("Bearer ")) {
            String accessToken = authorization.substring(7);
            try {
                tokenRevocationService.revoke(
                        jwtService.extractJti(accessToken),
                        jwtService.extractExpiration(accessToken));
            } catch (JwtException | IllegalArgumentException ignored) {
                // Invalid tokens are already unauthenticated.
            }
        }
        refreshTokenService.revoke(refreshToken);
        clearRefreshCookie(response);
        return ResponseEntity.noContent().build();
    }

    private void addRefreshCookie(
            HttpServletResponse response,
            String refreshToken) {
        ResponseCookie cookie = ResponseCookie.from(
                        "refresh_token",
                        refreshToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(java.time.Duration.ofSeconds(refreshExpirationSeconds))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from("refresh_token", "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(java.time.Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
