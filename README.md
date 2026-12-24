# Smart E-Waste Recycler

This repository contains the existing Spring Boot application under
`E-Waste Recyeler/demo`.

## Current status

- Java 17 and Spring Boot 4.0.2.
- MySQL/TiDB is the current runtime database.
- PostgreSQL target migrations and validation scripts are implemented.
- Authentication is implemented with stateless JWTs.
- Phase 3 model versioning and unknown-confidence rejection are implemented.
- Phase 4 recycling catalog is implemented.
- Phase 5 PostgreSQL target and migration validation are implemented.
- Phase 6 React/TypeScript/Vite/Tailwind frontend is implemented.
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
MySQL migrations are applied by Flyway. PostgreSQL migrations are selected by
the `postgres` profile.

## AI evaluation

The retained TensorFlow.js model is frozen as `baseline-v1`. The repository
contains hash verification and a reproducible evaluation script, but no
training/evaluation dataset. No accuracy or calibration claim is made.

```powershell
Set-Location ".\E-Waste Recyeler\demo\ai"
npm install
npm run verify-model
```

Evaluation requires a real `dataset/dataset_manifest.json`. The script exits
without a report if it is missing.

## Test and build

```powershell
Set-Location ".\E-Waste Recyeler\demo"
.\mvnw.cmd test
.\mvnw.cmd package -DskipTests
```

Tests use an isolated H2 database and do not require production credentials.

## PostgreSQL target

The PostgreSQL profile uses `application-postgres.properties` and migrations
under `src/main/resources/db/postgresql`. The target schema includes users,
typed scan timestamps, waste categories, and model versions.

Database migration scripts are under `demo/scripts`:

- `export-mysql-tidb.ps1`
- `import-postgresql.ps1`
- `validate-migration.ps1`
- `backup-postgresql.ps1`
- `restore-postgresql.ps1`

The scripts require database CLI tools and environment variables. They never
contain credentials.

## React frontend

The frontend is a separate React/TypeScript/Vite package under
`E-Waste Recyeler/demo/frontend`.

```powershell
Set-Location ".\E-Waste Recyeler\demo\frontend"
npm install
npm run dev
npm run build
npm test
npm run e2e
```

Vite proxies `/api` to the Spring application. The existing static UI remains
available as a fallback.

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

The waste catalog is loaded from `src/main/resources/waste/catalog.json`.
Catalog entries preserve legacy behavior but are marked `legacy-unreviewed`
until an authorized safety reviewer validates them.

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
