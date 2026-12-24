# Database Schema Status

## Current target

The current runtime database is MySQL/TiDB. PostgreSQL remains a planned
target for Phase 5.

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
behavior. Phase 5 will replace this with a typed timestamp and target schema.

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

## Remaining work

- Validate existing MySQL/TiDB `scans` schema differences.
- Export existing records.
- Design the PostgreSQL target schema.
- Add indexes, constraints, foreign keys, and typed timestamps.
- Validate row counts and content checksums.
- Test backup and restore.
