# Changelog

## Unreleased

### Phase 7-8 hardening and deployment

- Added hashed rotating refresh tokens, access-token revocation, account
  lockout with atomic failure counting, bounded authentication rate limiting,
  and expired-token cleanup.
- Moved React access tokens to memory and refresh sessions to HttpOnly cookies.
- Added PostgreSQL-backed Docker Compose deployment with a same-origin Nginx
  frontend and CI tests/health checks.
- Added JSON logging, validated request correlation IDs, and protected
  Prometheus metrics.
- Added regression coverage for concurrent refresh reuse, bounded limiter
  entries, and token cleanup.
- Corrected the MySQL authentication migration syntax and aligned refresh
  cookie lifetime with the configured server expiry.
- Made the Maven image build path explicit and hardened Windows data exports
  and PostgreSQL imports against UTF-8 BOMs.

### Phase 5-6

- Added PostgreSQL target profile and Flyway migrations.
- Added users, typed scans, waste catalog, and model version schema.
- Added MySQL/TiDB export, PostgreSQL staged import, validation, backup, and
  restore scripts.
- Added React 19, TypeScript, Vite, Tailwind, Recharts, and Playwright
  frontend.
- Added login, registration, JWT route guards, scanner, history, and dashboard.
- Added model metadata verification and unknown-confidence UI handling.
- Added frontend unit and E2E tests.

### Phase 3-4

- Added frozen `baseline-v1` model registry and SHA-256 verification.
- Added reproducible TensorFlow.js evaluation tooling and dataset template.
- Added deterministic synthetic image scenarios for pipeline smoke tests only;
  synthetic scenarios are rejected by the accuracy evaluator.
- Added browser model-version and label verification.
- Added unknown/uncertain rejection below the legacy-provisional threshold.
- Added validated JSON waste catalog with explicit label aliases.
- Added safe handling, source, and safety-review metadata.
- Removed duplicated frontend waste classification and unverified impact
  calculations.
- Added catalog and API response tests.

### Phase 2

- Added Spring Security and stateless JWT authentication.
- Added BCrypt password hashing.
- Added registration, login, and logout APIs.
- Added protected application routes and role authorization.
- Added modular auth, user, scan, waste, API, error, and configuration packages.
- Added DTO validation and centralized validation errors.
- Added standardized versioned API responses and pagination.
- Preserved `/api/waste` and `/api/history` compatibility paths.
- Added OpenAPI/Swagger configuration.
- Added minimal Flyway migrations for `users` and `scans`.
- Integrated the existing static UI with JWT authentication.
- Added authentication, authorization, validation, classification, health, and
  OpenAPI tests.

### Phase 1

- Isolated tests with H2.
- Disabled Hibernate schema mutation.
- Added centralized request error handling.
- Added Actuator health endpoint.
- Hardened Docker with digest-pinned bases and a non-root user.
- Added Docker health check and build-context exclusions.
- Purged historical datasource credential values from retained Git history.
- Documented provider-side credential rotation as a blocker.
