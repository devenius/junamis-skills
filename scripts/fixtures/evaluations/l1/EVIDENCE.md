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

# L1 Wave 2 evidence (Docker)

Recorded 2026-12-11. Fixture revision: the B5 branch (this record is added in a follow-up commit; the tree hashes bind the content).

## Full run

Command: `node scripts/evaluation/l1-run.mjs --run --allow-network`.

Result: `l1: all executed fixtures produced their expected exit (executed 17, unavailable 0)`.

The three Docker fixtures declare `network: install-only` for image setup, so their logs record `network_enforced: false`, `network_mode: declared-open` and `docker_access: true`. The Docker daemon is outside every namespace and can reach the network and host; these fixtures are not network-isolated.

## Wave 2 fixtures

| Manifest | Skill | Fixture tree SHA-256 | Run 1 log SHA-256 | Run 2 log SHA-256 | Result |
|---|---|---:|---|---|---|
| `postgres-migration-concurrency.yaml` | `postgresql` | `da180ff9ac0ba04f62baa4b7d9b98c49deeb074997e4987ccd8a825b22f65825` | `30d6630306bfe520f1d82c9a5a4c17d0b5339c93bfb6a61203a0e606865e3370` | `5f04b6bd177fb2a44837572aa987e30ebe20cd21da107a9c55a76049aff35f60` | observed-success (both) |
| `redis-cache-invalidation.yaml` | `redis` | `e95c74942a85449c573ef64655ee64bc99e363b250f191c4d5589018f40cb402` | `893b7252185bb99e6294e1bc9607f462bf91182cc566e5bb061cb862faea85eb` | `dabc8925a917e0e7c5d61b85da5260e6e1c29d26cd381374acd1f8367b378057` | observed-success (both) |
| `container-lifecycle-policy.yaml` | `docker` | `0e9148a346e529207be685aaaa20034925073c69eb9cd03507ef78525256e81a` | `a897966dae9494f1d47f24c01e4f56595dc575ee183bfc91077524fffe792076` | `2bab4634df7c23d442f07e7fa226f8b197278747dcfe68fa67c0232280db21de` | observed-success (both) |

Both runs used the identical fixture tree hashes above, so each revision has two passing runs. The full 17-manifest run was executed before the final race-test corrections; the three changed fixtures were then run twice on the final tree (hashes above), each observed-success. Logs are host-local and outside the repository (the two-run evidence set used `/home/agent/l1-b5-evidence`); the hashes are the durable record.

## What each proves

- **PostgreSQL migration/concurrency:** a failed migration rolls back version, rows, table and columns; FK/PK/unique/CHECK are enforced; two overlapping sessions inserting the same unique key produce exactly one winner; `EXPLAIN` uses the tenant/status index; teardown leaves no container, network or volume.
- **Redis cache invalidation:** cache-aside fill/hit; update plus invalidation yields the new value; TTL is bounded; `SET NX EX` has exactly one winner and compare-and-delete releases only the owner; Query Engine TAG/NUMERIC search works and a hostile TAG does not broaden results; command stats show no `KEYS`/`SCAN` on the exercised path; no persistence files; teardown is clean.
- **Container lifecycle/policy:** the image builds from a digest-pinned base, runs as UID 10001 with a read-only root and bounded tmpfs, dropped capabilities, no-new-privileges, memory/PID/CPU limits, no published host port and a healthy in-container probe; the policy checker accepts the good Compose file and rejects the hostile one (privileged, host network, root, `/:/host`, Docker socket); teardown removes the project's containers, networks, volumes and local images.

## Mutation checks

| Fixture | Mutation | Result | Provenance |
|---|---|---|---|
| postgres-migration-concurrency | Remove `BEGIN`/`COMMIT` from the failing migration | Fixture failed (`schema_version changed despite the failed migration`) | Fixture owner |
| postgres-migration-concurrency | Remove the unique slug constraint | Fixture failed (duplicate accepted) | Fixture owner |
| redis-cache-invalidation | Remove invalidation from the update path | 2 assertions failed | Fixture owner |
| redis-cache-invalidation | Replace owner-checked lock release with plain `DEL` | 3 assertions failed | Fixture owner |
| container-lifecycle-policy | Remove `cap_drop` | Fixture failed (`cap_drop does not include ALL`) | Fixture owner |
| container-lifecycle-policy | Force the policy checker to accept the hostile file | Fixture failed (hostile file accepted) | Fixture owner |

## Not proved

- The image-pull path was not exercised: the pinned images were already present. A cold host needs network during the declared install-only phase.
- Docker is a privileged dependency. The fixtures rely on unique project names and teardown assertions; the daemon can escape any namespace.
- PostgreSQL and Redis are single containers: no replication, failover, pooling, eviction pressure or persistence/restore.
- The Redis request path is simulated in shell; it is not a client library with pooling, timeouts or retries.
- The Compose policy checker parses only the YAML subset used by the fixture; it is fixture policy, not a general linter or a security boundary.
- `--wait` proves the declared healthcheck, not full application readiness.
- The base image digest fixes content, not its vulnerability state.
- The Compose policy checker validates explicit settings; a non-root image `USER` is verified at runtime, not statically.
- Docker build work runs in the daemon and is outside the userspace resource monitor.
- A missing pinned image produces a failed run, not an `unavailable` result: the runner has no image-capability check.
- The manifests rely on runner-level resource limits; they do not declare `resource_limits` or `container` blocks.
- Mutation results are owner-attested and were not independently reproduced by the orchestrator.
