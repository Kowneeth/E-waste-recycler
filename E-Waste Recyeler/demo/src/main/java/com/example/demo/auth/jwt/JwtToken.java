package com.example.demo.auth.jwt;

import java.time.Instant;

public record JwtToken(String value, Instant expiresAt) {
}
