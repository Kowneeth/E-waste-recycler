# Architecture

## Current runtime

- Java 17.
- Spring Boot 4.0.2.
- Spring MVC REST APIs.
- Spring Security with short-lived JWT access tokens and rotating refresh
  sessions.
- Spring Data JPA and Hibernate.
- MySQL/TiDB for the current runtime database.
- Flyway for incremental MySQL schema migrations.
- TensorFlow.js model assets served by the existing static application.
- Spring Boot Actuator health endpoint.
- Prometheus metrics and structured JSON logs with request correlation IDs.
- OpenAPI/Swagger UI.

## Backend packages

- `com.example.demo.auth`: registration, login, refresh, logout, JWT, and
  security.
- `com.example.demo.auth.refresh`: hashed refresh sessions, access-token
  revocation, and expired-token cleanup.
- `com.example.demo.common.logging`: validated request correlation IDs.
- `com.example.demo.user`: persisted user entity, repository, and user details.
- `com.example.demo.scan`: scan entity, repository, service, and response DTO.
- `com.example.demo.waste`: waste classification, response, and REST controller.
- `com.example.demo.common.api`: standardized API response and pagination
  envelopes.
- `com.example.demo.common.error`: centralized request error handling.
- `com.example.demo.config`: OpenAPI configuration.

The existing `WasteController` and `model` package were replaced by package-
owned service and persistence classes. Existing `/api/waste` and `/api/history`
paths remain for compatibility.

`WasteCatalogService` loads and validates `waste/catalog.json`. It maps model
labels and aliases to a single catalog entry, so backend and frontend responses
come from one source of truth. Catalog entries are marked
`legacy-unreviewed` until authorized safety review.

## Authentication flow

1. Registration normalizes the email, hashes the password with BCrypt, persists
   the user, and issues a JWT plus an opaque refresh cookie.
2. Login authenticates through Spring Security, atomically tracks failures,
   and issues the same session pair.
3. The React client keeps the access token in memory and sends the refresh
   cookie only to the same-origin API.
4. The JWT filter validates the bearer token, rejects revoked token IDs, and
   loads the user from the database.
5. Refresh rotates tokens under a database write lock; logout revokes both
   credentials and clears the cookie.

## Waste and scan flow

1. `WasteController` validates the label.
2. `WasteService` preserves the current supported-label classification.
3. Known items are persisted through `ScanService`.
4. Unknown items return a safe unknown response without a scan record.
5. Compatibility endpoints return direct legacy JSON.
6. Versioned endpoints return standardized API/pagination envelopes.

## AI model boundary

- The browser loads `model_version.json` and verifies labels against
  `metadata.json`.
- `baseline-v1` is frozen by SHA-256 registry entries.
- Confidence below `0.85` produces an unknown/uncertain state.
- A real dataset is required for reproducible accuracy and calibration.
- Evaluation scripts never fabricate metrics.

## Database

Current runtime:

- `users`: authentication data.
- `scans`: existing scan history.
- `flyway_schema_history`: Flyway migration state.

`spring.jpa.hibernate.ddl-auto=none`. Flyway owns schema changes.

Incremental MySQL migrations add core data and authentication security.
PostgreSQL has V1-V5 migrations; production data export and cutover remain
unapproved.

## Security boundaries

- Registration and login are public.
- Logout and application APIs require authentication.
- Static assets, health, info, and OpenAPI routes are public. Prometheus
  metrics require authentication.
- Passwords are hashed with BCrypt.
- JWTs are signed with `JWT_SECRET`.
- Refresh-token hashes and revoked access-token IDs are stored in the database.
- The in-process limiter is bounded but must be supplemented by shared/gateway
  controls for multi-instance deployments.
- Request validation and centralized error handling are enabled.
- No password, token, or database credential is stored in source.

## Operational endpoints

- `/actuator/health`
- `/actuator/info`
- `/actuator/prometheus` (authenticated)
- `/v3/api-docs`
- `/swagger-ui/index.html`

## PostgreSQL target profile

`application-postgres.properties` selects PostgreSQL JDBC, PostgreSQL
Hibernate dialect, and `db/postgresql` Flyway migrations. The MySQL/TiDB
profile remains the current runtime compatibility path.

The PostgreSQL schema adds typed timestamps, JSONB catalog fields, model
version metadata, and indexes. Existing scan timestamps remain available as a
compatibility string and are synchronized to `scanned_at`.

## React frontend

The `frontend` package is a separate React 19/TypeScript/Vite application.
It uses Tailwind CSS, Recharts, React Router, Vitest, and Playwright. Compose
serves its production build through an unprivileged Nginx container.

Vite proxies `/api` to Spring during development. The React frontend keeps
access JWTs in memory, guards protected routes using refresh cookies, loads the
retained model metadata, rejects uncertain predictions, and renders
API-provided catalog data. The compatibility static UI still stores JWTs in
localStorage.
