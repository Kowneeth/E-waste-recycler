# Testing Status

## Automated tests

The test profile uses an isolated H2 database. It does not require
`DB_URL`, `DB_USERNAME`, or `DB_PASSWORD`.

### Phase 1 verification

Executed on 2026-12-24:

```powershell
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd test
.\mvnw.cmd package -DskipTests
docker build --file Dockerfile.vercel --tag ewaste-phase1:audit .
```

Actual results:

- `mvnw.cmd test`: passed.
- Tests run: 3.
- Failures: 0.
- Errors: 0.
- Skipped: 0.
- `mvnw.cmd package -DskipTests`: passed.
- Docker build: passed.
- Container `/actuator/health`: returned HTTP 200 and `{"status":"UP"}`.
- Docker container health status: `healthy`.

The container health verification used a disposable MySQL 8.4 container and
the Phase 1 application image. The disposable containers and network were
removed after verification.

### Phase 2 verification

Executed on 2026-12-24:

```powershell
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd test
.\mvnw.cmd package -DskipTests
docker build --file Dockerfile.vercel --tag ewaste-phase2:audit .
```

Actual results:

- `mvnw.cmd test`: passed.
- Tests run: 12.
- Failures: 0.
- Errors: 0.
- Skipped: 0.
- `mvnw.cmd package -DskipTests`: passed.
- Docker build: passed.
- Container `/actuator/health`: returned HTTP 200 and `{"status":"UP"}`.
- Docker container health status: `healthy`.
- Disposable MySQL 8.4 container:
  - Flyway created `flyway_schema_history`, `users`, and `scans`.
  - Registration returned a JWT.
  - Login returned a JWT.
  - Protected history endpoint returned `200`.
  - Compatible `/api/waste` saved a `Mobile Phone` scan.
  - Paginated history returned `totalElements=1`.
  - Requested page size `1000` was capped to `100`.

The disposable containers and network were removed after verification.

### Phase 3-4 verification

Executed on 2026-12-24:

```powershell
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd test
.\mvnw.cmd package -DskipTests
docker build --file Dockerfile.vercel --tag ewaste-phase3-4:audit .
node -e "<inline JavaScript syntax check>"
Set-Location ".\E-Waste Recyeler\demo\ai"
npm run verify-model
npm audit --audit-level=high
```

Actual results:

- Backend tests: 12 passed, 0 failures/errors/skips.
- Maven package: passed.
- Docker build: passed.
- Container health: HTTP 200 and `{"status":"UP"}`.
- Docker health status: `healthy`.
- Catalog API: `mobile` returned `Mobile Phone`, safe handling, and
  `reviewRequired=true`.
- Inline `index.html` and `login.html` JavaScript syntax: passed.
- `script.js` syntax: passed.
- Model hash and label verification: passed.
- AI dependency audit: 0 vulnerabilities.
- Evaluation script synthetic smoke test: passed.
- Calibration script synthetic smoke test: passed.
- Missing real dataset manifest: explicit failure, no report fabricated.

The synthetic smoke test used a one-sample generated image and is not a model
accuracy result.

### Phase 5-6 verification

Executed on 2026-12-24:

- Backend tests: 12 passed.
- PostgreSQL 16 profile application: health returned `UP`.
- Flyway tables: `users`, `scans`, `waste_categories`, `model_versions`.
- Flyway history: 4 successful migrations.
- Staged import script: passed.
- Normalized content validation: users and scans hashes matched.
- PostgreSQL backup: passed.
- PostgreSQL restore: passed with 1 user, 1 scan, 4 migrations.
- Frontend build: passed.
- Frontend unit tests: 2 passed.
- Default E2E suite: 2 passed, 1 backend-gated test skipped.
- Gated frontend/backend E2E suite: 3 passed.
- Model metadata E2E: `baseline-v1`, threshold `0.85`.
- Frontend dependency audit: 0 vulnerabilities.

The backend-gated E2E test requires `RUN_BACKEND_E2E=1` and a running Spring
application.

## Test coverage

Current tests cover:

- Spring application context startup with an isolated H2 database.
- `/actuator/health` availability.
- Structured 400 response for a missing request parameter.
- Registration, login, duplicate email, invalid credentials, invalid tokens,
  protected route denial, logout denial, and request validation.
- Refresh rotation and reuse denial, logout revocation, concurrent token
  rotation, account lockout and atomic failure counting, token cleanup, and
  bounded rate limiting.
- Request correlation ID validation and authenticated-only Prometheus access.
- JWT-protected compatible and versioned endpoints.
- Compatible `/api/waste` and `/api/history` behavior.
- Supported waste classifications and unknown-item behavior.
- OpenAPI availability.

Not yet covered:

- Automated database rollback.
- Backend-gated frontend registration flow.
- AI evaluation and unknown-object rejection.
- Real held-out AI accuracy and calibration.
- Security scanning and load testing.

## Phase 7-8 verification

The authentication-hardening changes add coverage for refresh-token rotation
and reuse rejection, access-token revocation, concurrent refresh attempts,
account lockout, login throttling, bounded rate-limit storage, and expired
token cleanup.

The React E2E scanner test now mocks the refresh endpoint instead of seeding a
localStorage token, matching the in-memory access-token implementation.

Compose syntax validation completed locally with `docker compose config
--quiet`. A full container build/start/health check remains pending because
the local Docker daemon did not respond. Database-backed migration validation
for MySQL V3 is pending. PostgreSQL V1-V5 were applied to an isolated local
PostgreSQL 16.16 database and the application health endpoint returned `UP`.
CI is configured to run the Compose PostgreSQL deployment and Flyway
migrations on GitHub Actions.

Latest full verification: backend 21 passed; frontend build passed, 3 unit
tests passed, and E2E reported 2 passed with 1 backend-gated test skipped.
