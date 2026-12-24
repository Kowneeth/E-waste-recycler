package com.example.demo.common.api;

import java.time.Instant;

public record ApiResponse<T>(T data, Instant timestamp) {

    public ApiResponse(T data) {
        this(data, Instant.now());
    }
}
