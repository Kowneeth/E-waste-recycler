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
