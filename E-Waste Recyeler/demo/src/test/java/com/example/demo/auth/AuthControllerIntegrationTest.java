package com.example.demo.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.mock.web.MockCookie;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.example.demo.user.UserRepository;
import com.example.demo.auth.refresh.RefreshTokenRepository;
import com.example.demo.auth.refresh.RefreshTokenService;
import com.example.demo.auth.refresh.RefreshTokenService.InvalidRefreshTokenException;
import com.example.demo.auth.refresh.RevokedTokenEntity;
import com.example.demo.auth.refresh.RevokedTokenRepository;
import com.example.demo.auth.refresh.TokenCleanupService;
import com.example.demo.auth.security.RateLimitFilter;
import com.example.demo.user.UserEntity;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@ActiveProfiles("test")
class AuthControllerIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private RevokedTokenRepository revokedTokenRepository;

    @Autowired
    private TokenCleanupService tokenCleanupService;

    @Autowired
    private RateLimitFilter rateLimitFilter;

    @Autowired
    private JsonMapper jsonMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        rateLimitFilter.clearWindows();
        refreshTokenRepository.deleteAll();
        revokedTokenRepository.deleteAll();
        userRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    void registersAndLogsInWithJwt() throws Exception {
        String token = register();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "Eco.User@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"));

        mockMvc.perform(get("/api/v1/history")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").isArray());

        mockMvc.perform(get("/api/v1/history")
                        .param("size", "1000")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.size").value(100));

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void rejectsInvalidCredentialsAndInvalidTokens() throws Exception {
        register();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "eco.user@example.com",
                                  "password": "wrong-password"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/v1/history")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void locksAccountAfterConfiguredFailures() throws Exception {
        register();

        for (int attempt = 0; attempt < 3; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "eco.user@example.com",
                                      "password": "wrong-password"
                                    }
                                    """))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "eco.user@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.status").value(423));
    }

    @Test
    void countsConcurrentFailedLoginsAtomically() throws Exception {
        register();
        CountDownLatch ready = new CountDownLatch(3);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(3);

        try {
            java.util.List<Future<Integer>> attempts = java.util.List.of(
                    executor.submit(() -> recordFailureAfterStart(
                            ready,
                            start)),
                    executor.submit(() -> recordFailureAfterStart(
                            ready,
                            start)),
                    executor.submit(() -> recordFailureAfterStart(
                            ready,
                            start)));
            ready.await();
            start.countDown();
            for (Future<Integer> attempt : attempts) {
                attempt.get();
            }
        } finally {
            executor.shutdownNow();
        }

        UserEntity user = userRepository.findByEmail("eco.user@example.com")
                .orElseThrow();
        assertEquals(3, user.getFailedLoginAttempts());
        assertTrue(user.isLocked());
    }

    @Test
    void successfulLoginResetsFailedAttemptCounter() throws Exception {
        register();
        for (int attempt = 0; attempt < 2; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "eco.user@example.com",
                                      "password": "wrong-password"
                                    }
                                    """))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "eco.user@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isOk());

        assertEquals(
                0,
                userRepository.findByEmail("eco.user@example.com")
                        .orElseThrow()
                        .getFailedLoginAttempts());
    }

    @Test
    void rotatesRefreshTokenAndRevokesAccessTokenOnLogout() throws Exception {
        MvcResult registration = registerResult();
        String token = tokenFrom(registration);
        String refreshCookie = registration.getResponse()
                .getCookie("refresh_token")
                .getValue();

        MvcResult refresh = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new MockCookie(
                                "refresh_token",
                                refreshCookie)))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie",
                        org.hamcrest.Matchers.containsString("HttpOnly")))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String rotatedRefreshCookie = refresh.getResponse()
                .getCookie("refresh_token")
                .getValue();
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new MockCookie(
                                "refresh_token",
                                refreshCookie)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token)
                        .cookie(new MockCookie(
                                "refresh_token",
                                rotatedRefreshCookie)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/history")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new MockCookie(
                                "refresh_token",
                                rotatedRefreshCookie)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rateLimitsAuthenticationAttempts() throws Exception {
        for (int attempt = 0; attempt < 20; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "eco.user@example.com",
                                      "password": "wrong-password"
                                    }
                                    """))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "eco.user@example.com",
                                  "password": "wrong-password"
                                }
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void boundsRateLimitEntriesForDistinctClientAddresses() throws Exception {
        for (String address : new String[] {
                "192.0.2.1",
                "192.0.2.2"
        }) {
            mockMvc.perform(post("/api/auth/login")
                            .with(request -> {
                                request.setRemoteAddr(address);
                                return request;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "eco.user@example.com",
                                      "password": "wrong-password"
                                    }
                                    """))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .with(request -> {
                            request.setRemoteAddr("192.0.2.3");
                            return request;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "eco.user@example.com",
                                  "password": "wrong-password"
                                }
                                """))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void permitsOnlyOneConcurrentRefreshRotation() throws Exception {
        String refreshToken = registerResult()
                .getResponse()
                .getCookie("refresh_token")
                .getValue();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        try {
            Future<Boolean> first = executor.submit(() -> rotateAfterStart(
                    refreshToken,
                    ready,
                    start));
            Future<Boolean> second = executor.submit(() -> rotateAfterStart(
                    refreshToken,
                    ready,
                    start));
            ready.await();
            start.countDown();

            assertNotEquals(first.get(), second.get());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void removesExpiredRefreshAndRevokedTokens() throws Exception {
        registerResult();
        UserEntity user = userRepository.findByEmail("eco.user@example.com")
                .orElseThrow();
        java.time.Instant expiredAt = java.time.Instant.now().minusSeconds(10);
        refreshTokenRepository.save(new com.example.demo.auth.refresh.RefreshTokenEntity(
                RefreshTokenService.hash("expired-refresh"),
                user,
                expiredAt));
        revokedTokenRepository.save(new RevokedTokenEntity(
                "expired-token-id",
                expiredAt,
                expiredAt));

        tokenCleanupService.purgeExpiredTokens();

        assertEquals(1, refreshTokenRepository.count());
        assertEquals(0, revokedTokenRepository.count());
    }

    private boolean rotateAfterStart(
            String refreshToken,
            CountDownLatch ready,
            CountDownLatch start) throws InterruptedException {
        ready.countDown();
        start.await();
        try {
            refreshTokenService.rotate(refreshToken);
            return true;
        } catch (InvalidRefreshTokenException exception) {
            return false;
        }
    }

    private int recordFailureAfterStart(
            CountDownLatch ready,
            CountDownLatch start) throws InterruptedException {
        ready.countDown();
        start.await();
        java.time.Instant now = java.time.Instant.now();
        return userRepository.recordFailedLogin(
                "eco.user@example.com",
                now,
                3,
                now.plusSeconds(60));
    }

    @Test
    void requiresAuthenticationForProtectedEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/history"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/actuator/prometheus"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void validatesRegistrationRequest() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "",
                                  "email": "not-an-email",
                                  "password": "short"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.fullName").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void rejectsDuplicateRegistration() throws Exception {
        register();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Another User",
                                  "email": "eco.user@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void preservesCompatibleWasteAndHistoryEndpoints() throws Exception {
        String token = register();

        mockMvc.perform(get("/api/waste")
                        .param("item", "mobile")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mobile Phone"))
                .andExpect(jsonPath("$.isHazardous").value(true))
                .andExpect(jsonPath("$.safeHandling").isNotEmpty())
                .andExpect(jsonPath("$.reviewRequired").value(true));

        mockMvc.perform(get("/api/history")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].itemName").value("Mobile Phone"));

        mockMvc.perform(get("/api/v1/waste")
                        .param("item", "keyboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Keyboard"));
    }

    private String register() throws Exception {
        return tokenFrom(registerResult());
    }

    private MvcResult registerResult() throws Exception {
        return mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Eco User",
                                  "email": "Eco.User@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
    }

    private String tokenFrom(MvcResult result) throws Exception {
        JsonNode response = jsonMapper.readTree(
                result.getResponse().getContentAsString());
        return response.get("token").asText();
    }
}
