# Smart E-Waste Recycler

This repository contains the existing Spring Boot application under
`E-Waste Recyeler/demo`.

## Current status

- Java 17 and Spring Boot 4.0.2.
- MySQL/TiDB is the current runtime database.
- PostgreSQL migration is planned but not implemented.
- Authentication is implemented with stateless JWTs.
- The existing TensorFlow.js model is retained.
- Phase 1 stabilization is implemented.
- Phase 2 authentication and backend refactoring is implemented on branch
  `modernization-phase-2`.

See `MIGRATION_PLAN.md` for the full approved migration sequence and current
phase status.

## Database configuration

The application reads database settings from environment variables:

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `PORT` (optional, defaults to `8080`)
- `JWT_SECRET` (required; at least 32 bytes)
- `JWT_EXPIRATION_SECONDS` (optional, defaults to `86400`)

Do not commit credentials. Use `E-Waste Recyeler/demo/.env.example` as a
non-secret template.

For local development in PowerShell:

```powershell
$env:DB_URL = "jdbc:mysql://<host>:3306/<database>"
$env:DB_USERNAME = "<database-user>"
$env:DB_PASSWORD = "<database-password>"
$env:JWT_SECRET = "<random-secret-at-least-32-bytes>"
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd spring-boot:run
```

The application does not automatically modify the database schema. Minimal
MySQL migrations are applied by Flyway; the full PostgreSQL migration remains
a later phase.

## Test and build

```powershell
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd test
.\mvnw.cmd package -DskipTests
```

Tests use an isolated H2 database and do not require production credentials.

## Authentication

The API supports registration and login:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/auth/register" `
  -ContentType "application/json" `
  -Body '{"fullName":"Eco User","email":"eco@example.com","password":"password123"}'
```

Use the returned `token` as `Authorization: Bearer <token>` for protected
endpoints. Logout is stateless; the client removes the token.

The legacy `/api/waste` and `/api/history` paths remain for compatibility.
The versioned `/api/v1/waste` and `/api/v1/history` paths return standardized
responses and pagination.

## Docker

The Docker build uses digest-pinned Java 17 base images and runs as a
non-root user:

```powershell
Set-Location ".\E-Waste Recyeler\demo"
docker build --file Dockerfile.vercel --tag ewaste .
```

The container exposes `/actuator/health`. The database must be reachable for
the application to start and for the health endpoint to report `UP`.

## Security note

Historical datasource credentials were removed from Git history on
2026-12-24. Provider-side credential rotation could not be performed from this
environment because no database-provider credentials or API access were
available. Rotate the exposed database credentials at the provider before
production use.
