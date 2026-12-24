# Deployment Status

## Current Docker deployment

The application is built with `E-Waste Recyeler/demo/Dockerfile.vercel`.

The Dockerfile:

- Uses digest-pinned Java 17 Maven and JRE base images.
- Builds the Spring Boot JAR.
- Runs as a non-root `app` user.
- Exposes port `8080`.
- Checks `/actuator/health`.

The local Compose deployment at `E-Waste Recyeler/demo/compose.yaml` adds
PostgreSQL, the Spring API, and a React frontend served by an unprivileged
Nginx container. The frontend is exposed only on loopback at port 8081 and
proxies API, model, and legacy static routes to Spring.

Set `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` before starting it:

```powershell
Set-Location ".\E-Waste Recyeler\demo"
docker compose up --build --wait
```

Compose sets `COOKIE_SECURE=false` by default for local HTTP. Configure TLS at
an external proxy and set `COOKIE_SECURE=true` before external use. The proxy
must replace `X-Real-IP` with the actual client address; do not enable
`RATE_LIMIT_CLIENT_IP_HEADER` unless the configured proxy is trusted.
PostgreSQL data persists in the `postgres-data` volume. Removing that volume
deletes application data.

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

## CI and remaining deployment work

- Application logs are JSON and carry a validated `X-Request-ID`; the Prometheus
  endpoint is exposed but remains behind Spring Security.
- `.github/workflows/ci.yml` runs backend tests, frontend build/unit/E2E tests,
  builds the Compose services, waits for health, and checks a React route and
  the proxied API health endpoint.
- GitHub Actions run 51618832060 passed the Compose build, startup, health
  checks, and MySQL 8.4 migration validation.
- The local Docker daemon did not respond during this work, so images and the
  Compose startup were not verified locally; CI provides the runtime check.
- PostgreSQL V5 was applied successfully to an isolated local PostgreSQL 16.16
  database. The MySQL migrations were applied against an ephemeral MySQL 8.4
  instance in CI.
- Provider-side credential rotation, production database cutover, external
  TLS, alerting, and production backup scheduling remain operator tasks.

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
