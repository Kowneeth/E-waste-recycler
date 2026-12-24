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

- Logout is stateless and cannot revoke an already-issued token.
- No refresh token or server-side revocation store is implemented.
- No brute-force throttling or account lockout is implemented.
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

- JWTs are stored in browser local storage; XSS protection remains required.
- Production PostgreSQL cutover has not been approved.
- Production MySQL/TiDB data has not been validated.
- Restore is destructive and must target a reviewed database.

## Required before production

1. Rotate the exposed database credentials at the provider.
2. Update deployment secret stores with the rotated values.
3. Revoke old database sessions and credentials.
4. Confirm that no application or deployment process still uses the old values.
5. Complete a security review of JWT expiry, secret management, and
   revocation requirements.
6. Add rate limiting and account lockout controls before public deployment.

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
