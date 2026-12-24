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

## Required before production

1. Rotate the exposed database credentials at the provider.
2. Update deployment secret stores with the rotated values.
3. Revoke old database sessions and credentials.
4. Confirm that no application or deployment process still uses the old values.
5. Perform a security review before authentication and authorization work.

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
