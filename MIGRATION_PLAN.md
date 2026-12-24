# Smart E-Waste Recycler Modernization and Migration Plan

Status: Phase 5-6 implemented; production cutover and React deployment remain gated.

Audit date: 2026-12-24

## 1. Baseline Audit

### Repository baseline

- Repository root: `C:\E-Waste Recyeler`
- Git branch: `main`
- Main commit: `f704edd462cb72b390f7408289ac01f6121df36b`
- Git worktree: clean before the audit.
- The application is nested at `E-Waste Recyeler/demo`.
- `target/` exists locally but is ignored and is not tracked.
- `HELP.md` exists locally but is ignored and is not tracked.
- No source changes have been made during this audit.

### Current implementation

The application is a single Spring Boot 4.0.2/JAR project using Java 17:

- `DemoApplication.java` starts the Spring application.
- `WasteController.java` exposes:
  - `GET /api/waste?item=<label>` to classify a label and save a scan.
  - `GET /api/history` to return every scan.
- `WasteController.java` contains the complete waste classification rules.
- `ScanRecord.java` is a JPA entity mapped to the `scans` table.
- `ScanRepository.java` is a plain `JpaRepository`.
- `WasteItem.java` is a response object containing name, hazard flag, danger
  details, components, and recycling steps.
- `AuthController.java` is empty.
- `application.properties` reads `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.
- `spring.jpa.hibernate.ddl-auto=update` is enabled.
- `static/index.html` contains the complete current UI and inline JavaScript.
- `static/script.js` is a second, partially different implementation that is
  not referenced by `index.html`.
- `static/login.html` attempts to call a localhost authentication endpoint.
- `static/model/` contains a TensorFlow.js Teachable Machine model.
- `ewaste_history.json` is a tracked sample history file but is not referenced
  by application code.

The current UI has a login/register screen, but authentication is not real:

- `handleAuth()` only hides the login view and shows the application.
- No registration or login request is made by the inline UI.
- `login.html` calls `http://localhost:8080/api/auth/login`, but the backend
  controller is empty.
- `login.html` redirects to a nonexistent `dashboard.html`.
- `localStorage` stores a token returned by an endpoint that does not exist.

### Current model audit

The retained TensorFlow.js model is a Sequential Keras model:

- Metadata labels: `mobile`, `keyboard`, `monitor`, `mouse`, `printer`.
- Input image size: 224 x 224.
- Metadata package: `@teachablemachine/image` 2.4.12.
- Model topology: 2 top-level Sequential layers.
- Weight manifest: 1 entry, 263 tensor definitions.
- Model files have been SHA-256 hashed for baseline traceability.
- The frontend rejects predictions with probability `<= 0.85`.

Missing model evidence:

- No reproducible dataset or dataset manifest.
- No training script or training configuration.
- No held-out test set.
- No evaluation report, confusion matrix, calibration report, or accuracy
  claim.
- No unknown-class label or unknown-object rejection policy.
- No model version identifier beyond the exported model files.
- No evidence of label-to-recycling-catalog mapping validation.

### Baseline verification

Verified:

- Java: Eclipse Temurin 17.0.20.1.
- Maven wrapper: Apache Maven 3.9.12.
- `mvnw.cmd package -DskipTests`: successful.
- `docker build -f Dockerfile.vercel`: successful.
- Maven dependency tree confirms Spring Web, Spring Data JPA, Hibernate,
  MySQL Connector/J, and Spring Boot test support.
- The current Docker build produces an image.

Not verified:

- `mvnw.cmd test`: failed. The only test is `contextLoads`, and the
  application context cannot start because `DB_URL` is unresolved.
- Application runtime: not verified because no database is available.
- Docker runtime: not verified without a database.
- Frontend behavior: not verified by automated browser tests.
- AI accuracy: not verified because no evaluation dataset exists.
- Database migration: not verified because no migration system exists.

### Critical blockers

1. Historical credential exposure:
   - Commit `d28299c1171306349c5bf6e25906afe780132cf3` contains a TiDB
     hostname plus a username and password in `application.properties`.
   - The current configuration uses environment variables, but the historical
     values remain in Git history.
   - Historical values were purged from Git history.
   - Provider-side rotation remains blocked because no provider credential or API
     access is available in this environment.
2. The test context is not isolated from an external database.
3. Authentication and registration are presentation-only.
4. The backend has no Spring Security, password hashing, JWT, validation,
   centralized error handling, pagination, or API documentation.
5. The database schema is created by Hibernate `ddl-auto=update`.
6. The current frontend has duplicated, contradictory logic and a mock history
   fallback.
7. The model has no reproducible evaluation or unknown-class evidence.
8. No Docker Compose, CI/CD, health checks, structured logging, or backup
   procedure exists.

## 2. Migration Control Rules

- Work from a clean, named branch created from a verified checkpoint.
- Create a Git checkpoint before each major migration.
- Preserve existing API paths where reasonably possible.
- Never replace functional source with mock implementations.
- Never delete an existing feature without documented approval.
- Use incremental, forward-only database migrations.
- Do not run destructive database operations.
- Do not claim completion without executable verification.
- Do not fabricate model accuracy, test results, or environmental impact.
- Keep credentials out of source and Git history.
- At the end of each phase, record changed files, tests, actual results,
  remaining defects, risks, rollback steps, and next-phase prerequisites.

## 3. Phase Dependencies

The phases are intentionally ordered:

1. Security and stabilization
2. Backend refactoring
3. AI modernization
4. Recycling intelligence
5. Database migration
6. Frontend modernization
7. Advanced capabilities
8. Testing and deployment

Phase 2 depends on a stable test profile and centralized error handling.
Phase 3 can begin only after model evidence and dataset ownership are defined.
Phase 4 depends on a catalog contract established by Phase 2.
Phase 5 depends on a target schema and data validation plan.
Phase 6 depends on stable authenticated API contracts.
Phase 7 depends on evidence and acceptance criteria for each advanced feature.
Phase 8 depends on all required phases having no critical blockers.

## 4. Detailed Phase Plan

### Phase 1: Security and Stabilization

Objective: establish a secure, reproducible baseline without changing intended
application behavior.

Affected current files:

- `E-Waste Recyeler/demo/src/main/resources/application.properties`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/DemoApplicationTests.java`
- `E-Waste Recyeler/demo/pom.xml`
- `E-Waste Recyeler/demo/Dockerfile.vercel`
- `README.md`
- `E-Waste Recyeler/demo/.gitignore`

New files expected:

- `E-Waste Recyeler/demo/src/test/resources/application-test.properties`
- `E-Waste Recyeler/demo/src/main/java/.../common/error/GlobalExceptionHandler.java`
- `E-Waste Recyeler/demo/src/main/java/.../common/error/ApiError.java`
- `E-Waste Recyeler/demo/.env.example`
- `E-Waste Recyeler/demo/.dockerignore`
- `SECURITY.md`
- `TESTING.md`

Required changes:

1. Check provider access and rotate the TiDB credentials when an authorized
   operator is available.
2. Complete provider rotation before using the old credentials in production.
3. Replace all historical credential references with a documented purge.
4. Preserve `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` names for compatibility.
5. Fail fast with clear configuration errors when required variables are absent.
6. Introduce a test profile that does not require production database variables.
7. Replace `ddl-auto=update` with a non-destructive setting during stabilization.
8. Add centralized exception handling and consistent error payloads.
9. Add Spring Boot Actuator health endpoints only after security rules are defined.
10. Pin Docker base images or digests, use a non-root runtime user, and add a
    health check.
11. Add `.dockerignore` to exclude `target/`, local IDE files, secrets, and
    build output.
12. Update README and SECURITY documentation with secret handling and rotation
    instructions.

Compatibility and rollback:

- Keep existing environment variable names.
- Keep existing application paths.
- Roll back by reverting the phase commit and restoring the previous environment
  configuration.
- History purge is complete; provider rotation remains a documented blocker.

Verification:

- `mvnw.cmd test` passes with test-only database configuration.
- `mvnw.cmd package` passes.
- Docker build passes.
- Container health endpoint responds.
- Secret scanner finds no credential-like values in tracked files.
- Historical rewrite is verified by checking the old commit and all refs.

Exit criteria:

- No critical secret remains in the current branch or approved rewritten history.
- Context test is reproducible without production credentials.
- No destructive schema setting remains.
- A clean checkpoint is committed.

### Phase 2: Backend Refactoring and Authentication

Objective: introduce modular, secure backend architecture and authenticated APIs.

Affected current files:

- `DemoApplication.java`
- `AuthController.java`
- `WasteController.java`
- `model/ScanRecord.java`
- `model/ScanRepository.java`
- `model/WasteItem.java`
- `pom.xml`
- `application.properties`

New package areas:

- `com.example.demo.config`
- `com.example.demo.auth`
- `com.example.demo.user`
- `com.example.demo.scan`
- `com.example.demo.waste`
- `com.example.demo.common.api`
- `com.example.demo.common.error`

Required changes:

1. Add Spring Security, Bean Validation, JWT support, and OpenAPI dependencies.
2. Add `User` entity/repository, registration DTO, login DTO, and password
   hashing with BCrypt or a stronger approved password encoder.
3. Implement registration, login, logout/token invalidation policy, and role
   authorization.
4. Add JWT validation and a security configuration with explicit public/private
   routes.
5. Extract classification and scan persistence into service classes.
6. Replace field injection with constructor injection.
7. Add request/response DTOs and validation.
8. Add standardized success/error response envelopes.
9. Add pagination and sorting to history.
10. Preserve `/api/waste` and `/api/history` paths for compatibility, but require
    authentication unless a documented public contract is approved.
11. Add OpenAPI documentation and API examples.
12. Add controller, service, repository, security, and validation tests.

Compatibility and rollback:

- Preserve existing path names and response field names during the migration.
- Introduce versioned API paths only after compatibility analysis.
- Roll back by reverting the phase commit.
- Phase 2 adds only the minimal incremental MySQL migrations required for
  authentication and the existing scan table. The full PostgreSQL target schema,
  MySQL/TiDB data migration, and data validation remain Phase 5.

Verification:

- Registration, login, invalid credentials, expired/invalid JWT, authorization,
  pagination, and validation tests pass.
- Existing classification behavior is preserved for supported labels.
- API documentation renders.
- No unauthenticated mutation endpoint remains.

Exit criteria:

- Authentication and authorization work end-to-end.
- Backend packages have clear ownership.
- Existing supported behavior is covered by tests.

### Phase 3: AI Modernization

Objective: retain the existing TensorFlow.js model while establishing evidence,
versioning, and safe confidence handling.

Affected current files:

- `static/index.html`
- `static/script.js`
- `static/model/model.json`
- `static/model/metadata.json`
- `static/model/weights.bin`
- `README.md`

New files expected:

- `ai/dataset/README.md`
- `ai/dataset_manifest.json`
- `ai/evaluation/evaluate.py`
- `ai/evaluation/calibrate.py`
- `ai/evaluation/report_template.md`
- `ai/model_registry/`
- `AI_MODEL_CARD.md`

Required changes:

1. Freeze and hash the current model as `baseline-v1`.
2. Establish a reproducible dataset manifest with source, license, split,
   preprocessing, label, and checksum information.
3. Evaluate the existing model on a held-out test set before replacement.
4. Report accuracy, macro/micro metrics, confusion matrix, per-class recall,
   calibration, and failure cases.
5. Determine whether retraining is justified by evidence.
6. If retraining occurs, use transfer learning with fixed seeds and documented
   hyperparameters.
7. Add a model version and label manifest to the frontend.
8. Add calibrated confidence thresholds and an explicit unknown/reject state.
9. Preserve the current model during evaluation and migration.
10. Rebuild only when evaluation demonstrates a justified improvement.

Compatibility and rollback:

- Keep `baseline-v1` available.
- Feature-gate any new model.
- Roll back to the previous model files and metadata.
- Do not claim accuracy or improvement without a report.

Verification:

- Evaluation is reproducible from a clean environment.
- Unknown and uncertain inputs are rejected safely.
- Model hashes match the registry.
- Browser inference loads the expected model and labels.
- No model label is missing from the catalog contract.

Exit criteria:

- A model card and reproducible evaluation report exist.
- Unknown/uncertain inputs have a tested policy.
- Model versioning is explicit.

### Phase 4: Recycling Intelligence

Objective: replace duplicated hardcoded rules with a validated waste catalog.

Affected current files:

- `WasteController.java`
- `model/WasteItem.java`
- `static/index.html`
- `static/script.js`

New files expected:

- `waste/WasteCategory.java`
- `waste/WasteCatalogService.java`
- `waste/WasteCatalog.java`
- `waste/WasteResponse.java`
- `waste/catalog.json`
- `waste/catalog-validation-test`
- `DATABASE_SCHEMA.md` (initial catalog schema)

Required changes:

1. Define a structured category contract: category key, display name,
   hazardous flag, materials, hazards, safe handling, recycling steps,
   and source/reference metadata.
2. Move backend rules out of `WasteController`.
3. Remove duplicated frontend rich-data objects and impact calculations.
4. Make the API the source of truth for recycling instructions.
5. Validate safety-related catalog entries before release.
6. Map model labels to catalog keys explicitly.
7. Return a safe unknown response for unmapped labels.
8. Keep catalog data versioned and reviewed.

Compatibility and rollback:

- Preserve existing response field names for known items.
- Keep the old catalog implementation behind a feature flag until tests pass.
- Roll back to the previous catalog commit.

Verification:

- Unit tests cover every supported model label.
- Safety fields are present and validated.
- No duplicated classification logic remains.
- Frontend uses API-provided catalog data.

Exit criteria:

- Every model label has one reviewed catalog mapping.
- Unknown labels have a safe response.
- Safety-related information has a validation owner.

### Phase 5: Database Migration

Objective: preserve MySQL/TiDB data and migrate to a PostgreSQL target with
version-controlled, reversible procedures.

Affected current files:

- `application.properties`
- `model/ScanRecord.java`
- `model/ScanRepository.java`
- `pom.xml`
- `README.md`

New files expected:

- `src/main/resources/db/migration/postgresql/V1__baseline.sql`
- `src/main/resources/db/migration/postgresql/V2__scan_schema.sql`
- `src/main/resources/db/migration/postgresql/V3__catalog_schema.sql`
- `src/main/resources/db/migration/postgresql/V4__auth_schema.sql`
- `scripts/backup-postgresql.ps1`
- `scripts/restore-postgresql.ps1`
- `scripts/export-mysql-tidb.ps1`
- `scripts/import-postgresql.ps1`
- `scripts/validate-migration.ps1`
- `DATABASE_SCHEMA.md`
- `DEPLOYMENT.md`

Required changes:

1. Design the target PostgreSQL schema for users, scans, catalog entries,
   model versions, and audit timestamps.
2. Define constraints, foreign keys, indexes, and required/not-null fields.
3. Create Flyway migrations for fresh PostgreSQL deployments.
4. Add a separate, documented MySQL/TiDB export procedure.
5. Preserve existing `scans` records without destructive transformation.
6. Add a staged import that validates row counts and content checksums.
7. Keep the MySQL/TiDB database read-only until validation is complete.
8. Add backup and restore procedures with tested recovery steps.
9. Remove `ddl-auto=update` after migrations are verified.

Compatibility and rollback:

- Keep MySQL/TiDB available until PostgreSQL cutover is approved.
- Use a compatibility view or adapter for old `scans` consumers if required.
- Roll back to the MySQL/TiDB source by restoring the prior application
  configuration and database snapshot.

Verification:

- Fresh PostgreSQL database applies all migrations.
- Source and target row counts match.
- Content checksums and key field comparisons match.
- Constraints reject invalid records.
- Backup/restore is tested on a disposable database.
- Migration reruns are idempotent where required.

Exit criteria:

- PostgreSQL is the verified target.
- Existing records are preserved and validated.
- Recovery procedures are tested.

### Phase 6: Frontend Modernization

Objective: migrate to React, TypeScript, Vite, Tailwind, and a maintainable
component architecture while preserving scanner behavior.

Affected current files:

- `static/index.html`
- `static/login.html`
- `static/script.js`
- `static/model/*`

New files expected:

- `frontend/package.json`
- `frontend/vite.config.ts`
- `frontend/tsconfig*.json`
- `frontend/src/`
- `frontend/src/features/auth/`
- `frontend/src/features/scanner/`
- `frontend/src/features/history/`
- `frontend/src/features/dashboard/`
- `frontend/src/services/api.ts`
- `frontend/src/test/`
- `frontend/e2e/`

Required changes:

1. Create the React/TypeScript/Vite application in a separate frontend package.
2. Keep the current static UI as a feature-gated fallback until cutover.
3. Implement login, registration, logout, token refresh policy, and route guards.
4. Implement webcam/upload scanner, confidence states, unknown states, and
   save-to-history.
5. Implement dashboard, history, pagination, analytics, and error states.
6. Use Recharts or Chart.js with typed API data.
7. Use Tailwind CSS and responsive layouts.
8. Add accessibility labels, keyboard behavior, focus handling, and contrast
   checks.
9. Remove all mock history fallbacks.
10. Add unit, component, and end-to-end tests.

Compatibility and rollback:

- Keep the existing static UI available until the React UI passes E2E tests.
- Preserve API paths and response field names.
- Roll back by switching static resource serving back to the old UI.

Verification:

- Login, registration, scan, save, history, and analytics E2E tests pass.
- Scanner works on webcam and uploaded images.
- Responsive and accessibility checks pass.
- Frontend build is reproducible.

Exit criteria:

- React UI is the default and current static UI is retired only with approval.
- Frontend and backend contracts are verified.

### Phase 7: Advanced Capabilities

Objective: evaluate and implement advanced capabilities only with evidence.

Candidate features:

- Multi-object detection.
- Explainable AI.
- Environmental impact estimation.
- Recycling-centre discovery.
- Advanced analytics.
- Administrative management.
- Model monitoring.

Rules:

- Create a separate acceptance document for each candidate.
- Do not implement environmental impact figures without verified sources and
  methodology.
- Do not expose an external recycling-centre API without privacy, availability,
  and rate-limit analysis.
- Do not add admin capabilities without authorization and audit requirements.
- Do not add model monitoring without metric ownership and alert thresholds.

Verification:

- Each implemented feature has tests and documented evidence.
- Unsupported candidates remain documented as deferred.

Exit criteria:

- Only technically justified features are implemented.
- No unverified claims or figures remain.

### Phase 8: Testing and Deployment

Objective: provide reproducible, secure deployment and operational readiness.

Affected current files:

- `Dockerfile.vercel`
- `pom.xml`
- `README.md`
- `application.properties`

New files expected:

- `docker-compose.yml`
- `.github/workflows/ci.yml`
- `.github/workflows/dependency-security.yml`
- `.dockerignore`
- `monitoring/`
- `ARCHITECTURE.md`
- `API_DOCUMENTATION.md`
- `AI_MODEL_CARD.md`
- `SECURITY.md`
- `TESTING.md`
- `DEPLOYMENT.md`
- `CHANGELOG.md`

Required changes:

1. Add Docker Compose for app and PostgreSQL.
2. Add application health, readiness, and liveness checks.
3. Add structured JSON logging and correlation IDs.
4. Add CI for backend tests, frontend tests, E2E tests, security scans,
   dependency scans, Docker build, and migration validation.
5. Add performance and load tests.
6. Add backup and restore validation to deployment automation.
7. Document fresh deployment, upgrade, rollback, and disaster recovery.
8. Add release/version metadata and changelog.

Verification:

- Fresh deployment succeeds from a clean checkout.
- Docker Compose starts app and database.
- Health/readiness checks pass.
- CI passes.
- Security checks have no critical unresolved finding.
- Backup/restore is tested.
- E2E workflow passes against the deployed stack.

Exit criteria:

- A fresh deployment is reproducible.
- No critical unresolved defect remains.
- All required documentation reflects actual behavior.

## 5. File-Level Change Matrix

| Current file | Planned action | Phase |
|---|---|---|
| `README.md` | Replace prototype setup with verified setup, environment, migration, and recovery instructions. | 1, 5, 8 |
| `pom.xml` | Add security, validation, actuator, Flyway, PostgreSQL, OpenAPI, JWT, and test dependencies incrementally. | 1-5 |
| `application.properties` | Use validated environment variables; remove schema auto-update; add profile-specific configuration. | 1, 5 |
| `DemoApplication.java` | Keep entry point; move package architecture as backend refactoring proceeds. | 2 |
| `AuthController.java` | Replace empty controller with registration/login contract or remove only with approval. | 2 |
| `WasteController.java` | Delegate to services; add DTOs, validation, errors, pagination, and auth. | 2, 4 |
| `model/ScanRecord.java` | Move to persistence package; add schema-backed fields and constraints. | 2, 5 |
| `model/ScanRepository.java` | Move to repository package; add query methods and pagination. | 2, 5 |
| `model/WasteItem.java` | Replace with validated domain/response DTO contract. | 2, 4 |
| `static/index.html` | Keep as fallback until React cutover; remove duplicated logic and mock fallback. | 6 |
| `static/script.js` | Retire only after React/legacy behavior parity is proven. | 6 |
| `static/login.html` | Retire after authenticated React flow is verified. | 6 |
| `static/model/*` | Freeze baseline, version model, and retain during AI migration. | 3 |
| `Dockerfile.vercel` | Pin base, non-root runtime, health check, and build-context hygiene. | 1, 8 |
| `DemoApplicationTests.java` | Replace external DB context dependency with isolated test configuration and add focused tests. | 1-8 |
| `ewaste_history.json` | Determine ownership; keep as sample only or migrate to a versioned seed. | 4-5 |
| `HELP.md` | Ignore or remove only if no longer required; it is currently untracked/ignored. | 1 |
| `target/` | Keep ignored; remove local build output only as routine cleanup. | 1 |

## 6. Required Documentation Matrix

The following documents must reflect actual implementation and verification:

- `README.md`: verified setup and usage.
- `ARCHITECTURE.md`: module, API, frontend, AI, and database architecture.
- `MIGRATION_PLAN.md`: this document and phase status.
- `API_DOCUMENTATION.md`: OpenAPI-derived endpoints and examples.
- `DATABASE_SCHEMA.md`: target schema, migration, and validation.
- `AI_MODEL_CARD.md`: model, dataset, metrics, limitations, and version.
- `SECURITY.md`: threat model, secret handling, auth, and incident response.
- `TESTING.md`: test matrix and actual commands/results.
- `DEPLOYMENT.md`: Docker, CI/CD, backup, recovery, and rollback.
- `CHANGELOG.md`: verified changes by release.

## 7. Immediate Next Actions

1. An authorized operator must rotate the exposed database credentials at the
   provider.
2. Confirm the rewritten remote history and collaborator re-clone instructions.
3. Checkpoint and push the verified Phase 2 branch.
4. Define the owner and source of the AI dataset before Phase 3.
5. Freeze and evaluate the retained TensorFlow.js model before replacement.

## 8. Phase 1 Actual Report

### Files changed

- `README.md`
- `SECURITY.md`
- `TESTING.md`
- `E-Waste Recyeler/demo/pom.xml`
- `E-Waste Recyeler/demo/.dockerignore`
- `E-Waste Recyeler/demo/.env.example`
- `E-Waste Recyeler/demo/Dockerfile.vercel`
- `E-Waste Recyeler/demo/src/main/resources/application.properties`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/common/error/ApiError.java`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/common/error/GlobalExceptionHandler.java`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/DemoApplicationTests.java`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/common/error/GlobalExceptionHandlerTest.java`
- `E-Waste Recyeler/demo/src/test/resources/application-test.properties`

### Features implemented

- H2 test profile with no production database variables.
- Centralized structured request error responses.
- Actuator health endpoint configuration.
- Hibernate schema modification disabled.
- Digest-pinned Docker base images.
- Non-root container user.
- Docker health check.
- Docker build-context exclusions.
- Non-secret environment template.
- Historical datasource credential purge.

### Tests executed and actual results

- `mvnw.cmd test`: 3 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvnw.cmd package -DskipTests`: successful.
- Docker image build: successful.
- Container health endpoint: HTTP 200 with `{"status":"UP"}`.
- Docker health status: `healthy`.
- Git history scan: no credential-like datasource values in retained commits.
- Old exposed commit: not reachable from local refs.

### Remaining defects

- Provider-side rotation of the exposed database credentials could not be
  performed because this environment has no database-provider credentials or
  API access.
- Authentication, authorization, Flyway, PostgreSQL migration, and frontend
  modernization are not implemented.
- No production database runtime validation was performed.

### Risks

- Old database credentials may remain valid at the provider until an authorized
  operator rotates them.
- The rewritten Git history requires collaborators to re-clone or reset local
  branches.
- `spring.jpa.hibernate.ddl-auto=none` prevents accidental schema changes but
  requires a later Flyway migration for fresh deployments.

### Rollback

- Revert the Phase 1 commit to restore the previous application configuration.
- Restore the prior database credentials only if the provider has not rotated
  them.
- The Git history rewrite cannot be rolled back by reverting a commit; use the
  prior remote state only if the remote history was intentionally retained.

### Next phase prerequisites

- An authorized operator must rotate the exposed database credentials at the
  provider.
- Confirm the rewritten remote history and collaborator re-clone instructions.
- Approve and checkpoint the Phase 1 commit.
- Do not begin Phase 2 until the provider credential rotation blocker is
  resolved.

## 9. Phase 2 Actual Report

### Files changed

- `E-Waste Recyeler/demo/pom.xml`
- `E-Waste Recyeler/demo/src/main/resources/application.properties`
- `E-Waste Recyeler/demo/src/test/resources/application-test.properties`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/auth/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/user/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/scan/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/waste/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/common/api/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/common/error/**`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/config/**`
- `E-Waste Recyeler/demo/src/main/resources/db/migration/V1__create_users.sql`
- `E-Waste Recyeler/demo/src/main/resources/db/migration/V2__create_scans.sql`
- `E-Waste Recyeler/demo/src/main/resources/static/index.html`
- `E-Waste Recyeler/demo/src/main/resources/static/login.html`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/auth/**`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/waste/**`
- `ARCHITECTURE.md`
- `API_DOCUMENTATION.md`
- `README.md`
- `TESTING.md`

### Features implemented

- Spring Security stateless JWT authentication.
- BCrypt password hashing.
- Registration, login, and stateless logout.
- JWT validation and protected application routes.
- User persistence and unique-email enforcement.
- Modular auth, user, scan, waste, API, error, and configuration packages.
- Constructor-injected service and repository layers.
- Bean validation and structured validation errors.
- Standardized versioned API responses.
- Pagination and sorting for `/api/v1/history`.
- Existing `/api/waste` and `/api/history` compatibility paths.
- OpenAPI/Swagger documentation.
- Existing static UI authentication integration.
- Minimal Flyway migrations for `users` and `scans`.

### Tests executed and actual results

- `mvnw.cmd test`: 12 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvnw.cmd package -DskipTests`: successful.
- Docker image build: successful.
- Container health endpoint: HTTP 200 with `{"status":"UP"}`.
- Docker health status: `healthy`.
- Disposable MySQL 8.4 runtime:
  - Flyway created `flyway_schema_history`, `users`, and `scans`.
  - Registration and login returned JWTs.
  - Protected history endpoint returned `200`.
  - `/api/waste?item=mobile` saved `Mobile Phone`.
  - Paginated history returned `totalElements=1`.
  - Requested page size `1000` was capped to `100`.

### Remaining defects

- Logout is stateless and only removes client ownership of the token.
- No refresh token or server-side revocation is implemented.
- Provider-side database credential rotation remains blocked.
- The existing static UI still contains duplicated waste logic; Phase 4 will
  remove it.
- The React/TypeScript frontend is not implemented.
- Full PostgreSQL migration and MySQL/TiDB data migration remain Phase 5.

### Risks

- JWTs remain valid until expiry because no revocation store exists.
- The minimal Phase 2 Flyway migrations are MySQL-specific; PostgreSQL migration
  remains a separate target.
- Existing databases may have a different `scans` schema; the migration uses
  `CREATE TABLE IF NOT EXISTS` and requires schema verification before cutover.
- The static UI now requires authentication and will not work without a valid
  JWT.

### Rollback

- Revert the Phase 2 commit to restore the Phase 1 backend.
- Restore the previous static UI if authentication integration is unsuitable.
- Roll back database migrations only through a reviewed, forward-compatible
  restore procedure; do not drop `users` or `scans` destructively.
- Restore the previous MySQL/TiDB snapshot if the new schema is incompatible.

### Next phase prerequisites

- Checkpoint and push the verified Phase 2 branch.
- Confirm the provider credential rotation blocker is documented.
- Define the AI dataset owner and source before Phase 3.
- Freeze and evaluate the retained TensorFlow.js model before replacement.

## 10. Phase 3-4 Actual Report

### Files changed

- `E-Waste Recyeler/demo/ai/package.json`
- `E-Waste Recyeler/demo/ai/model_registry/baseline-v1.json`
- `E-Waste Recyeler/demo/ai/dataset/README.md`
- `E-Waste Recyeler/demo/ai/dataset/dataset_manifest.example.json`
- `E-Waste Recyeler/demo/ai/evaluation/verify-model.js`
- `E-Waste Recyeler/demo/ai/evaluation/evaluate.js`
- `E-Waste Recyeler/demo/src/main/resources/static/model/model_version.json`
- `E-Waste Recyeler/demo/src/main/resources/waste/catalog.json`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/waste/WasteCatalogService.java`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/waste/WasteItem.java`
- `E-Waste Recyeler/demo/src/main/java/com/example/demo/waste/WasteService.java`
- `E-Waste Recyeler/demo/src/main/resources/static/index.html`
- `E-Waste Recyeler/demo/src/main/resources/static/script.js`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/auth/AuthControllerIntegrationTest.java`
- `E-Waste Recyeler/demo/src/test/java/com/example/demo/waste/WasteServiceTest.java`
- `AI_MODEL_CARD.md`
- `API_DOCUMENTATION.md`
- `ARCHITECTURE.md`
- `CHANGELOG.md`
- `README.md`
- `SECURITY.md`
- `TESTING.md`

### Features implemented

- Frozen `baseline-v1` model registry with SHA-256 hashes.
- Reproducible model hash and label verification.
- Reproducible TensorFlow.js evaluation script.
- Reproducible calibration report tooling.
- Dataset manifest template and explicit missing-data behavior.
- Browser model-version and label agreement check.
- Legacy-provisional `0.85` confidence threshold.
- Unknown/uncertain state for below-threshold predictions.
- Validated JSON waste catalog with explicit aliases.
- Safe handling, source, review status, and review-required metadata.
- Backend catalog service as the source of truth.
- Frontend API-provided recycling instructions.
- Removal of duplicated frontend rich-data classification.
- Removal of unverified environmental impact calculations.

### Tests executed and actual results

- `mvnw.cmd test`: 12 tests passed, 0 failures, 0 errors, 0 skipped.
- Maven package: successful.
- Docker image build: successful.
- Container health endpoint: HTTP 200 with `{"status":"UP"}`.
- Docker health status: `healthy`.
- Catalog API: `mobile` returned `Mobile Phone`, safe handling, and
  `reviewRequired=true`.
- Inline `index.html` and `login.html` JavaScript syntax: passed.
- `script.js` syntax: passed.
- `npm run verify-model`: passed.
- `npm audit --audit-level=high`: 0 vulnerabilities.
- Earlier synthetic smoke outputs were not model evidence; they did not use
  representative ground-truth images.
- Deterministic synthetic icons are now generated for inference-pipeline smoke
  tests only; the smoke command writes no evaluation report.
- The accuracy evaluator and calibrator reject synthetic manifests and reports.
- Real dataset evaluation: not executed because no dataset manifest or
  licensed dataset exists.

Synthetic smoke tests are not model accuracy or calibration results.

### Remaining defects

- No real training/evaluation dataset is present.
- No held-out accuracy, precision, recall, calibration, or unknown rejection
  metrics are available.
- The `0.85` threshold is legacy-provisional and not calibrated.
- Catalog safety entries remain `legacy-unreviewed`.
- Provider-side database credential rotation remains blocked.
- React/TypeScript frontend migration remains Phase 6.

### Risks

- The model may be unsafe for unknown objects because no real unknown-object
  evaluation exists.
- Catalog safety details have not been reviewed by an authorized safety
  reviewer.
- The frontend now rejects below-threshold predictions but does not claim
  calibrated accuracy.
- `catalog.json` is application data, not a verified external safety source.

### Rollback

- Revert the Phase 3-4 commit to restore Phase 2 behavior.
- Restore the previous static UI if model-version or unknown-state behavior is
  unsuitable.
- Restore the previous hardcoded waste service if catalog loading fails.
- The model files remain unchanged and can be used as `baseline-v1`.

### Next phase prerequisites

- Obtain a licensed, reproducible dataset and owner before real model
  evaluation.
- Obtain authorized safety review for catalog entries.
- Checkpoint and push the verified Phase 3-4 branch.
- Do not claim AI accuracy or safety validation until evidence exists.

## 11. Phase 5-6 Actual Report

### Files changed

- `E-Waste Recyeler/demo/pom.xml`
- `E-Waste Recyeler/demo/src/main/resources/application-postgres.properties`
- `E-Waste Recyeler/demo/src/main/resources/db/postgresql/**`
- `E-Waste Recyeler/demo/scripts/**`
- `E-Waste Recyeler/demo/frontend/**`
- `ARCHITECTURE.md`
- `DATABASE_SCHEMA.md`
- `DEPLOYMENT.md`
- `README.md`
- `TESTING.md`
- `CHANGELOG.md`

### Features implemented

- PostgreSQL target profile and Hibernate dialect.
- Flyway migrations for users, typed scans, waste catalog, and model versions.
- Compatibility `timestamp` string plus typed `scanned_at` trigger.
- MySQL/TiDB export script.
- Non-destructive PostgreSQL staged import.
- Normalized content hash validation.
- PostgreSQL backup and restore scripts.
- React 19, TypeScript, Vite, Tailwind CSS, Recharts, and Playwright.
- Login, registration, JWT route guards, logout, scanner, history, and
  dashboard.
- Browser model-version and label verification.
- Unknown/uncertain scanner state.
- API-provided catalog response rendering.
- Frontend unit and E2E tests.

### Tests executed and actual results

- Backend tests: 12 passed, 0 failures, 0 errors, 0 skipped.
- PostgreSQL 16 profile application: health returned `UP`.
- Flyway: 4 migrations applied successfully.
- PostgreSQL tables: `users`, `scans`, `waste_categories`, `model_versions`.
- Staged import: passed.
- Normalized content validation: users and scans hashes matched.
- PostgreSQL backup: passed.
- PostgreSQL restore: passed with 1 user, 1 scan, 4 migrations.
- Frontend build: passed.
- Frontend unit tests: 2 passed.
- Default E2E: 2 passed, 1 backend-gated test skipped.
- Gated frontend/backend E2E: 3 passed.
- Model metadata E2E: `baseline-v1`, threshold `0.85`.
- Frontend dependency audit: 0 vulnerabilities.

### Remaining defects

- No production MySQL/TiDB data has been exported or validated.
- PostgreSQL cutover is not approved or executed.
- React build is not yet served by the Spring deployment.
- Provider-side database credential rotation remains blocked.
- Real AI accuracy and calibration remain unavailable.
- Catalog safety entries remain `legacy-unreviewed`.

### Risks

- PostgreSQL `scans.timestamp` compatibility field and `scanned_at` trigger
  require continued validation.
- Import scripts require local `mysql`, `psql`, `pg_dump`, and `pg_restore`
  binaries.
- Restore is destructive and requires an explicitly selected target database.
- The frontend stores JWTs in local storage; XSS protections remain required.
- The existing static UI remains a fallback and may drift from React behavior.

### Rollback

- Revert the Phase 5-6 commit to restore Phase 3-4.
- Restore the previous MySQL/TiDB application configuration.
- Restore PostgreSQL from a tested backup before destructive changes.
- Keep the existing static UI available as fallback.

### Next phase prerequisites

- Approve a production PostgreSQL cutover window.
- Export and validate real MySQL/TiDB records.
- Integrate the React build into Spring deployment or a separate CDN.
- Begin Phase 7 only after advanced-feature evidence is available.

## 12. Phase 7-8 Actual Report (in progress)

### Implemented in this checkpoint

- Added refresh-token persistence using hashes, token rotation with a
  pessimistic database lock, and access-token revocation.
- Added atomic failed-login counting and account lockout, bounded per-process
  login/registration rate limiting, and hourly cleanup of expired token
  records.
- Updated the React client to keep access tokens in memory and use the
  HttpOnly refresh cookie.
- Added a PostgreSQL-backed Compose definition with a same-origin React/Nginx
  frontend and a GitHub Actions workflow for backend, frontend, E2E, migration,
  and deployment health checks.
- Added JSON logging, validated request correlation IDs, and protected
  Prometheus metrics.
- Fixed the MySQL V3 migration syntax and made the cookie expiry follow the
  configured refresh-token lifetime.
- Updated the scanner E2E fixture for the in-memory auth store.

### Verification

- Backend regression tests cover concurrent refresh rotation and failed-login
  counting, bounded rate-limit storage, expired-token cleanup, and post-logout
  refresh rejection.
- Frontend production build, unit tests, and default Playwright E2E tests pass.
- `docker compose config --quiet` passes using disposable non-secret values.
- PostgreSQL V1-V5 Flyway migrations applied successfully to an isolated
  PostgreSQL 16.16 instance and the Spring health endpoint returned `UP`.
- Registration and the five-failure account lockout were verified against
  that isolated PostgreSQL instance.
- GitHub Actions run 51618832060 passed backend/frontend/E2E checks, built and
  health-checked the PostgreSQL Compose deployment, and verified MySQL 8.4
  migrations.
- The production Dockerfile now uses an explicit build directory, and the
  PowerShell migration scripts write UTF-8 without a BOM and reject BOM-prefixed
  import files.

### Remaining defects and blockers

- Validate the migration export/import scripts against an authorized
  production-like MySQL/TiDB dataset before production cutover.
- Production remains blocked on provider credential rotation, production
  database export/cutover approval, external TLS/proxy configuration, and
  authorized AI dataset and catalog safety review.
- The rate limiter is per-process and must be replaced or supplemented by
  shared/gateway controls for multi-instance public deployments.
- No real AI accuracy, calibrated confidence, environmental impact, or safety
  claim is made.

### Rollback and prerequisites

- Revert the Phase 7-8 checkpoint to restore the Phase 5-6 behavior; do not
  revert the incremental schema migrations after they have been applied.
- Keep the legacy static UI and MySQL configuration available until the
  production database cutover is approved.
- Complete the CI and database migration checks before treating this phase as
  verified or preparing production deployment.
