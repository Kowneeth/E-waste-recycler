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

## Test coverage

Current tests cover:

- Spring application context startup with an isolated H2 database.
- `/actuator/health` availability.
- Structured 400 response for a missing request parameter.

Not yet covered:

- Authentication and authorization.
- API validation and pagination.
- Database migration and rollback.
- Frontend behavior.
- AI evaluation and unknown-object rejection.
- Security scanning and load testing.
