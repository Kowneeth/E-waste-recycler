# Database Schema Status

## Current target

The current runtime database is MySQL/TiDB. PostgreSQL is implemented as a target profile and Flyway migration set.

Hibernate schema modification is disabled:

```properties
spring.jpa.hibernate.ddl-auto=none
```

Flyway applies incremental MySQL migrations.

## Current migrations

### V1: users

Creates `users` if it does not exist:

- `id`: `BIGINT`, primary key, auto-increment.
- `full_name`: `VARCHAR(100)`, not null.
- `email`: `VARCHAR(254)`, not null, unique.
- `password_hash`: `VARCHAR(72)`, not null.
- `role`: `VARCHAR(20)`, not null.
- `created_at`: `TIMESTAMP`, not null, default current timestamp.

### V2: scans

Creates `scans` if it does not exist:

- `id`: `BIGINT`, primary key, auto-increment.
- `item_name`: `VARCHAR(255)`, not null.
- `category`: `VARCHAR(255)`, not null.
- `timestamp`: `VARCHAR(255)`, not null.

The current JPA entity uses a timestamp string to preserve existing API
behavior. PostgreSQL adds a typed timestamp while preserving the string field.

### V3: authentication security

- Adds failed-login count, temporary lock expiry, and last failed-login time
  to `users`.
- Creates `refresh_tokens` with hashed token values, expiry, revocation, and
  rotation linkage.
- Creates `revoked_tokens` for access-token identifiers and their expiry.

## Flyway state

Flyway creates `flyway_schema_history`. The current migration baseline uses
`baseline-on-migrate=true` and `baseline-version=0`.

## Verification

On 2026-12-24, a disposable MySQL 8.4 database was started and the Phase 2
application image was run against it. Flyway created:

- `flyway_schema_history`
- `users`
- `scans`

Registration, login, protected history, and compatible waste persistence were
verified against this database.

## PostgreSQL target schema

Flyway migrations under `db/postgresql` create:

- `users`: user identity, BCrypt hash, role, created/updated timestamps.
- `scans`: user reference, item name, category, compatibility timestamp,
  typed `scanned_at`, and indexes.
- `waste_categories`: catalog fields, JSONB components and aliases, review
  status, and catalog version.
- `model_versions`: model version, labels, input size, threshold status,
  model status, and SHA-256 JSON.
- `refresh_tokens`: hashed opaque refresh tokens, owner, expiry, revocation,
  and rotation linkage.
- `revoked_tokens`: revoked JWT identifiers and expiry.
- V5 adds failed-login/lockout fields to `users`.

The `scans` table keeps a compatibility `timestamp` string and a typed
`scanned_at` value synchronized by a PostgreSQL trigger.

PostgreSQL V1-V5 were applied to a disposable PostgreSQL 16.16 instance. The
Spring application started healthy and account lockout was exercised against
that database. GitHub Actions run 51618832060 passed the PostgreSQL Compose
health check and validated MySQL migrations against MySQL 8.4.

## Data migration validation

The PowerShell scripts export MySQL/TiDB users and scans, stage them into
PostgreSQL, and compare normalized SHA-256 content hashes. The import is
non-destructive: it inserts with `ON CONFLICT DO NOTHING`. TSV exports and the
generated import script use UTF-8 without a BOM; imports reject BOM-prefixed
TSV inputs before connecting to PostgreSQL.

Backup and restore scripts use `pg_dump` and `pg_restore`.

## Remaining work

- Validate existing MySQL/TiDB `scans` schema differences.
- Export existing records.
- Validate existing MySQL/TiDB production data against the target schema.
- Run a production cutover and retain MySQL/TiDB until approval.
