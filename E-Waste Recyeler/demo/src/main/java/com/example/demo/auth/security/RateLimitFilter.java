package com.example.demo.auth.security;

import java.io.IOException;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.example.demo.common.error.ApiError;
import tools.jackson.databind.json.JsonMapper;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final JsonMapper jsonMapper;
    private final int maxRequests;
    private final long windowSeconds;
    private final int maxEntries;
    private final String clientIpHeader;
    private final Map<String, Window> windows = new HashMap<>();
    private long requestsSinceCleanup;

    public RateLimitFilter(
            JsonMapper jsonMapper,
            @Value("${app.rate-limit.max-requests:10}") int maxRequests,
            @Value("${app.rate-limit.window-seconds:60}") long windowSeconds,
            @Value("${app.rate-limit.max-entries:10000}") int maxEntries,
            @Value("${app.rate-limit.client-ip-header:}") String clientIpHeader) {
        if (maxRequests < 1 || windowSeconds < 1 || maxEntries < 1) {
            throw new IllegalArgumentException(
                    "Rate-limit settings must all be greater than zero.");
        }
        this.jsonMapper = jsonMapper;
        this.maxRequests = maxRequests;
        this.windowSeconds = windowSeconds;
        this.maxEntries = maxEntries;
        this.clientIpHeader = clientIpHeader;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !path.equals("/api/auth/login")
                && !path.equals("/api/auth/register");
    }

    public synchronized void clearWindows() {
        windows.clear();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {
        String clientIp = clientIpHeader.isBlank()
                ? request.getRemoteAddr()
                : request.getHeader(clientIpHeader);
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = request.getRemoteAddr();
        }
        String key = clientIp + ":" + request.getRequestURI();
        Instant now = Instant.now();
        if (!isAllowed(key, now)) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            jsonMapper.writeValue(
                    response.getOutputStream(),
                    new ApiError(
                            now,
                            HttpStatus.TOO_MANY_REQUESTS.value(),
                            HttpStatus.TOO_MANY_REQUESTS.getReasonPhrase(),
                            "Too many authentication attempts.",
                            request.getRequestURI()));
            return;
        }

        filterChain.doFilter(request, response);
    }

    private synchronized boolean isAllowed(String key, Instant now) {
        requestsSinceCleanup++;
        if (requestsSinceCleanup >= 64 || windows.size() >= maxEntries) {
            windows.entrySet().removeIf(entry ->
                    !entry.getValue().startedAt
                            .plusSeconds(windowSeconds)
                            .isAfter(now));
            requestsSinceCleanup = 0;
        }

        Window window = windows.get(key);
        if (window == null) {
            if (windows.size() >= maxEntries) {
                return false;
            }
            windows.put(key, new Window(now, 1));
            return true;
        }
        if (!window.startedAt.plusSeconds(windowSeconds).isAfter(now)) {
            windows.put(key, new Window(now, 1));
            return true;
        }
        window.count++;
        return window.count <= maxRequests;
    }

    private static class Window {
        private final Instant startedAt;
        private int count;

        private Window(Instant startedAt, int count) {
            this.startedAt = startedAt;
            this.count = count;
        }
    }
}
