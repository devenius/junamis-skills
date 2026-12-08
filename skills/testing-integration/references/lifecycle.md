# Lifecycle: readiness, migrations, teardown

## When to load this reference

Load when integration setup or cleanup is slow, flaky or leaves residue, or when migration state and test schema drift. It covers startup ordering, readiness signals, migration application, teardown and orphan cleanup for provisioned dependencies.

## 1. Lifecycle at a glance

```text
create resource → start → wait for readiness → apply migrations
→ seed per test → run test → assert → clean data → close clients
→ stop resource → remove volumes/schemas/queues → verify no residue
```

Register cleanup before each step that can fail. A partially started container still needs removal.

## 2. Ordering

| Order | Action | Failure if skipped |
|---|---|---|
| 1 | Create network, container, database or sandbox | Nothing to connect to |
| 2 | Register teardown | Orphans after an early failure |
| 3 | Start the resource | Timeouts and connection refused |
| 4 | Wait for a readiness signal | Queries fail while the process is starting |
| 5 | Apply migrations | Missing tables or wrong schema |
| 6 | Create per-test data | Collisions or missing fixtures |
| 7 | Run and assert | — |
| 8 | Delete per-test data or roll back | Cross-test contamination |
| 9 | Close pools, consumers and producers | Hangs, leaked connections, lost messages |
| 10 | Stop and remove the resource | Port, disk and cost leaks |
| 11 | Verify absence | Silent residue that breaks the next run |

For brokers, add: create topic or queue, wait for the consumer subscription, publish, await delivery, then delete the topic or drain the queue.

## 3. Readiness signals

| Signal | Use | Do not assume |
|---|---|---|
| Health endpoint returning success | HTTP service is ready | The endpoint checks downstream dependencies |
| Database accepts a query | Schema server is ready | Migrations are applied |
| Broker management API reports the broker | Control plane is ready | The topic or consumer group exists |
| Log line matching the pinned version | Process reached its ready state | The log pattern is stable across upgrades |
| Migration table at the expected revision | Schema is ready | The application can use every feature |
| Port accepts a TCP connection | Something is listening | The protocol is ready |

Rules:

- Wait on the strongest signal the test actually needs.
- Bound the wait with a deadline and an interval. Typical values depend on the dependency; measure rather than guess.
- On timeout, fail with the last logs, the signal attempted and the elapsed time.
- Do not sleep for a fixed duration after a readiness signal; if a second signal is needed, wait for it explicitly.
- Do not retry the test itself to mask a readiness race.

## 4. Migrations

- Apply the project's real migration tool and files. A schema built by a test-only script can pass while production fails.
- Run migrations once per worker or suite, not once per test.
- Record the revision applied and whether the run used an upgrade path or a fresh schema.
- Test at least one upgrade from the previous production revision where migrations are part of the risk.
- Verify that a failed migration leaves a clear error and does not continue with a partial schema.
- Check for drift between the migrated schema and the production schema: missing columns, types, constraints, indexes, extensions and defaults.
- Do not let tests mutate the schema outside migrations. A test that creates a table or column hides the need for a migration.
- Seed reference data through an idempotent, versioned path; do not insert it ad hoc per test.

| Migration risk | Test |
|---|---|
| New non-null column | Upgrade from the previous revision with existing rows |
| Type change | Data conversion and constraint behaviour |
| Index or constraint added | Duplicate or invalid rows rejected as intended |
| Destructive change | Backup or rollback plan; test against a representative dataset |
| Extension or collation | Engine version and extension availability |
| Seed change | Idempotent re-run and rollback where supported |

## 5. Teardown

- Close clients before stopping the dependency; otherwise the close can hang or log misleading errors.
- Drain or delete queues and topics the test created. Stop consumers before deleting their subscription.
- Roll back or delete per-test rows; drop worker schemas and databases.
- Remove containers, anonymous volumes and networks; keep named caches only when reuse is deliberate and safe.
- Remove temp directories and test-prefixed objects from buckets.
- Make teardown idempotent: running it twice must not fail the suite.
- Log what was removed and what was retained. A silently swallowed teardown error is a future flake.
- Ensure teardown runs after a failed assertion, a timeout and an interrupted run where the platform allows signal handling.

| Teardown step | Check |
|---|---|
| Close pool | No active connections remain |
| Stop consumer | No in-flight message is acknowledged after deletion |
| Delete rows | Count by test prefix is zero |
| Drop schema | Schema absent; migrations table gone |
| Stop container | Container exited and removed |
| Remove volume | Volume absent; disk reclaimed |
| Remove temp dir | Directory absent |
| Verify | The next run starts clean |

## 6. Failure handling

| Failure | Response |
|---|---|
| Container fails to start | Capture logs and image digest; fail the suite, do not skip |
| Readiness never arrives | Fail with logs and elapsed time; check port, credentials, memory and health route |
| Migration fails | Stop; report the revision and error; do not run tests on a partial schema |
| Seed fails | Report the constraint or duplicate key; fix data, not the assertion |
| Test times out | Capture the dependency's state, open connections and logs before teardown |
| Teardown fails | Report it as a suite failure; leave the resource identifiable for cleanup |
| Interrupted run | Use signal handlers to stop and remove resources; record anything retained |
| Dependency unavailable in CI | Report the uncovered risk and the fallback; never claim the suite passed |

## 7. Orphan cleanup

Orphans come from cancelled jobs, crashes, failed teardown and reused volumes.

- Label resources with the suite, run and worker identifiers.
- Provide a cleanup command that removes resources older than a stated age or matching a run prefix.
- Run the cleanup before the suite as well as after; a previous crash should not poison the next run.
- Do not let the cleanup command target a shared or production resource. Scope by labels and ownership.
- Verify disk, port and container-count limits in CI after repeated runs.

A cleanup command that can delete another team's data is a production incident waiting for a trigger.

## 8. Timing budget

Record separately:

- image pull or service startup;
- readiness wait;
- migration;
- seed;
- test execution;
- cleanup.

If setup dominates, reuse a resource per suite only when isolation still holds, cache images, or move read-only cases to a lighter boundary. Do not shorten a readiness deadline below observed startup variance; fix the startup or the signal instead.

## 9. Checklist

- [ ] Cleanup registered before startup.
- [ ] Readiness signal named, bounded and logged on failure.
- [ ] Migrations use the production path and the revision is recorded.
- [ ] Per-test data is unique and removed or isolated.
- [ ] Clients and consumers close before resources stop.
- [ ] Teardown is idempotent and visible in output.
- [ ] Orphan cleanup is scoped and safe.
- [ ] Setup, test and teardown timings are recorded.
- [ ] The next run starts clean without manual repair.

## Sources

- Testcontainers for Node.js, *Containers* (accessed 2026-12-07; startup, waits and cleanup): https://node.testcontainers.org/features/containers/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07; health checks and dependency ordering): https://docs.docker.com/compose/how-tos/startup-order/
- Docker, *Compose services reference* (accessed 2026-12-07; `healthcheck`, `depends_on`): https://docs.docker.com/reference/compose-file/services/
- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07; DDL and transaction limits): https://www.postgresql.org/docs/current/transaction-iso.html
- Vitest, *Setup and Teardown* and *Test Timeout* (accessed 2026-12-07; hook ordering is version-dependent, anchor 5.1.2): https://vitest.dev/api/
- Jest, *Setup and Teardown* (accessed 2026-12-07; hook ordering and async teardown, anchor 30.5.2): https://jestjs.io/docs/setup-teardown
- 12factor.net, *Disposability* (accessed 2026-12-07; graceful shutdown and cleanup): https://12factor.net/disposability
