# L1 Wave 1 evidence

Recorded 2026-12-11. Fixture revision: `2de155e5` (this record is added in a follow-up commit; the fixture tree hashes below bind the content).

## Environment

| Item | Value |
|---|---|
| Host | Linux 6.12.120, x64 |
| Node.js | 26.14.0 |
| Python | 3.13.5 |
| SQLite CLI | 3.46.1 |
| Runner | `node scripts/evaluation/l1-run.mjs --run --allow-network` |
| Network | `network:none` fixtures executed in a network namespace; the Docker fixture is recorded as `docker-shared` |

## Full run

`l1: all executed fixtures produced their expected exit (executed 14, unavailable 0)`.

The `--allow-network` flag is required for the pre-existing Docker Compose fixture, whose daemon access cannot be network-isolated. All four new fixtures are `network: none` and ran with `network_enforced: true`, `network_mode: net-namespace`.

## Wave 1 fixtures

| Manifest | Skill | Executed tests | Fixture tree SHA-256 | Log SHA-256 | Result |
|---|---|---|---:|---|---|
| `configuration-precedence.yaml` | `backend-configuration` | 42 | `3a890b74399e12ca95b289041ceb41ea46ceabfe55fa7584fc3a483984697e06` | `290ef857edbe1eb9d0da2bc3bf214746794c96358985b4ed969669f2bc8b8290` | observed-success |
| `resilience-retry-breaker.yaml` | `backend-resilience` | 10 | `63c21dce8225b7958e2aaca6c5a82ed85134815271f6d7fef646aed1e93b6140` | `0faa5e5fa5abef8958894267de41835a473250bf36e2f417af181849c6b92c26` | observed-success |
| `tenant-task-api.yaml` | `authentication` | 44 | `7824be8388b5c786630a75eaeba8013ca8a09111accda91f09ef30baea9f4b18` | `e03df5f2f1e6e01aeabb076f071d25f6feec98d43922a75478a939af26ca32ff` | observed-success |
| `transactional-inventory.yaml` | `sqlite-design` | 11 | `31a1530c0100e57f882b0898f3d0f034c6dc1a97840a8cffcedfcafcf3701dbf` | `27bbd64394a4bc6b57d8d637cbf0f08225beed897db060e7ec1b14bfa9cbb4d4` | observed-success |

Log paths are host-local under `/tmp/junamis-l1-runs`. The SHA-256 values are the durable record; the logs themselves are not committed.

## What each fixture proves

- **Transactional inventory:** a sale commits stock, order and line together; an oversell rolls back both; UNIQUE/CHECK/FK are enforced; the order query uses the composite index; two WAL connections see only committed state; integrity and foreign-key checks are clean.
- **Configuration precedence:** defaults < file < environment < CLI for each field; typed coercion; unknown-key rejection per layer; aggregated dotted-path errors; the secret never appears in error text, `repr` or `str`.
- **Resilience:** exactly one side effect despite retries and a dropped response; attempts are bounded and permanent errors are not retried; backoff floor, cap and jitter hold; the breaker completes closed → open → half-open → closed; a deadline cancels the call and joins the worker.
- **Tenant task API:** missing/expired/tampered tokens are 401; revoked membership is 403; cross-tenant GET/PATCH/DELETE are 404 with the owner row unchanged; validation is 400/409/415; password material never appears in responses; an injection payload is stored literally; the v1→v2 migration preserves data, is idempotent, rolls back atomically and serves the index; concurrent creates keep integrity.

## Mutation checks

| Fixture | Mutation | Result | Provenance |
|---|---|---|---|
| transactional-inventory | Non-transactional sale | Fixture failed | Fixture owner |
| configuration-precedence | Environment above CLI | Fixture failed | Fixture owner |
| configuration-precedence | Secret echoed in an error | Fixture failed | Fixture owner |
| resilience-retry-breaker | Fresh idempotency key per attempt | Fixture failed | Fixture owner |
| resilience-retry-breaker | Retry a permanent error | Fixture failed | Fixture owner |
| tenant-task-api | Remove the tenant predicate on GET by id | Fixture failed | Fixture owner |
| tenant-task-api | Commit instead of roll back a failed migration | Fixture failed | Re-verified by the orchestrator |

## Not proved

- SQLite stands in for PostgreSQL in two fixtures; Prisma, Medusa and NestJS are reviewed statically, not executed.
- Concurrency is two connections or one process, not a multi-process production load.
- The L1 runner is not a complete sandbox: Docker is a privileged escape, `/tmp` may remain writable, credential hiding is best effort, and the fixture shares the runner's real UID.
- The wheel-build fixture is blocked and has no manifest: this host lacks a PEP 517 backend and `ensurepip`. It is not claimed to pass.
- The full gate (`pnpm check`) validates the repository, not these fixtures; the fixtures are exercised only by the opt-in L1 runner.
