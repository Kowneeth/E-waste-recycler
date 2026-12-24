# Security Status

## Phase 1 status

Implemented:

- Datasource credentials are read from `DB_URL`, `DB_USERNAME`, and
  `DB_PASSWORD`.
- The current branch contains no credential-like datasource values.
- Historical datasource credentials were purged from retained Git history.
- The old exposed commit is no longer reachable from local refs.
- Hibernate schema modification is disabled with
  `spring.jpa.hibernate.ddl-auto=none`.
- The Docker runtime uses a non-root user.
- Docker base images are digest-pinned.
- The application exposes only health and info actuator endpoints.
- Centralized request error handling returns structured JSON responses.

Blocked:

- Provider-side rotation of the exposed database credentials could not be
  performed because this environment has no database-provider credential or
  API access.

## Phase 2 status

Implemented:

- Registration and login use BCrypt password hashing.
- JWTs are signed with `JWT_SECRET` and expire after
  `JWT_EXPIRATION_SECONDS`.
- Protected application routes require a valid JWT and `ROLE_USER`.
- Invalid JWTs produce a structured `401` response.
- Authorization failures produce a structured `403` response.
- Registration, login, logout, validation, and protected-route behavior has
  automated test coverage.
- The existing static UI sends bearer tokens for protected API calls.

Limitations:

- No role-specific administrative endpoint exists yet.

## Phase 3-4 status

Implemented:

- Model hashes and labels are verified by a reproducible script.
- The browser rejects below-threshold predictions and does not save them.
- The frontend uses API-provided catalog content instead of duplicated rules.
- Catalog entries expose `reviewStatus` and `reviewRequired`.

Blocked:

- Safety-related catalog entries remain `legacy-unreviewed`.
- Real model accuracy and calibration cannot be verified without a licensed
  dataset.
- Environmental impact figures are not shown because no verified methodology
  exists.

## Phase 5-6 status

Implemented:

- PostgreSQL target migrations are version-controlled.
- Staged import is non-destructive and uses `ON CONFLICT DO NOTHING`.
- Backup and restore scripts use environment variables.
- React route guards require a stored JWT.
- Frontend API requests use bearer tokens.

Limitations:

- The React frontend keeps access tokens in memory and uses an HttpOnly refresh
  cookie. The retained legacy static UI still stores access tokens in
  localStorage.
- Production PostgreSQL cutover has not been approved.
- Production MySQL/TiDB data has not been validated.
- Restore is destructive and must target a reviewed database.

## Phase 7-8 auth and deployment hardening

Implemented and covered by backend tests:

- Refresh tokens are opaque, stored as SHA-256 hashes, and rotated under a
  database write lock.
- Logout revokes the access-token identifier and refresh session.
- Expired refresh and revoked-token records are purged hourly.
- Repeated failed login attempts trigger a configurable temporary account lock.
- Login and registration requests are rate limited with a bounded in-process
  client map.
- The React frontend holds access tokens in memory and uses an HttpOnly,
  SameSite Strict refresh cookie. Cookie lifetime follows the refresh-token
  lifetime.
- Application logs are JSON with request correlation IDs. Prometheus metrics
  are exposed only on the authenticated management endpoint.
- Docker Compose describes PostgreSQL, the Spring API, and a same-origin React
  frontend. CI is configured to run tests and a Compose health smoke test.

Limitations:

- The rate limiter is process-local. Public multi-instance deployments need
  gateway or shared-store rate limiting and trusted proxy configuration.
- The Compose setup trusts `X-Real-IP` only from its private Nginx-to-app path;
  any external proxy must overwrite this header before forwarding requests.
- Revocation checks require a database lookup for each authenticated request.
- The compatibility static UI still uses localStorage tokens.
- PostgreSQL migrations V1-V5 were applied to an isolated local PostgreSQL
  16.16 instance. Compose image builds and startup remain unverified because
  the local Docker daemon is unavailable.

## Required before production

1. Rotate the exposed database credentials at the provider.
2. Update deployment secret stores with the rotated values.
3. Revoke old database sessions and credentials.
4. Confirm that no application or deployment process still uses the old values.
5. Run the new Compose CI job and verify the Docker services. Verify MySQL V3
   against a disposable MySQL instance.
6. Put the Compose frontend behind TLS and set `COOKIE_SECURE=true`.
7. Configure shared or gateway rate limiting for multiple application
   instances, and correctly configure trusted proxy addresses.
8. Complete a security review of JWT expiry, secret management, and
   revocation requirements.

## Secret handling

- Never commit passwords, tokens, database credentials, or private keys.
- Use deployment secret stores or environment variables.
- Use `E-Waste Recyeler/demo/.env.example` only as a non-secret template.
- Do not paste credentials into issue, chat, log, or test output.

## History remediation

The historical datasource credentials were replaced in all retained commits
using Git history rewriting. The old exposed commit was verified as unreachable
from local refs. The rewritten `main` branch was force-pushed to the origin.

Because provider credentials were unavailable, the provider-side rotation
remains a documented blocker and must be completed by an authorized operator.
