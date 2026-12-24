# Deployment Status

## Current Docker deployment

The application is built with `E-Waste Recyeler/demo/Dockerfile.vercel`.

The Dockerfile:

- Uses digest-pinned Java 17 Maven and JRE base images.
- Builds the Spring Boot JAR.
- Runs as a non-root `app` user.
- Exposes port `8080`.
- Checks `/actuator/health`.

## Required environment variables

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `JWT_SECRET`
- `JWT_EXPIRATION_SECONDS` (optional)
- `PORT` (optional)

Use `E-Waste Recyeler/demo/.env.example` as a non-secret template.

## Local container build

```powershell
Set-Location ".\E-Waste Recyeler\demo"
docker build --file Dockerfile.vercel --tag ewaste .
```

## Runtime verification

On 2026-12-24:

- Phase 2 Docker build succeeded.
- A disposable MySQL 8.4 database was started.
- The application container started with database and JWT environment values.
- `/actuator/health` returned HTTP 200 and `{"status":"UP"}`.
- Docker health status became `healthy`.
- Flyway created `users` and `scans`.
- Registration, login, and protected history were verified.

## Remaining deployment work

- Add Docker Compose for application and PostgreSQL.
- Add CI/CD workflows.
- Add structured logging and correlation IDs.
- Add backup and restore automation.
- Add fresh deployment and rollback automation.
- Add production monitoring and alerting.

## PostgreSQL verification

On 2026-12-24, the Spring application was started with the `postgres`
profile against a local PostgreSQL 16 database. Flyway applied:

- V1 baseline users
- V2 scans
- V3 waste catalog
- V4 model versions

The application health endpoint returned `UP`.

The staged import, normalized content validation, `pg_dump`, and `pg_restore`
were tested against disposable PostgreSQL databases. Restored data contained
1 user, 1 scan, and 4 migration records.
