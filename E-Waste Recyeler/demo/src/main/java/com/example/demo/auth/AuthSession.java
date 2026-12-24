package com.example.demo.auth;

import com.example.demo.auth.dto.AuthResponse;

public record AuthSession(AuthResponse response, String refreshToken) {
}
