package com.example.demo.auth.jwt;

import java.time.Instant;

public record JwtToken(String value, String jti, Instant expiresAt) {
}
