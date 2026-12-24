# Changelog

## Unreleased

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
