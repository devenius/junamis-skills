# Integration failure modes and diagnosis

## When to load this reference

Load when integration tests fail intermittently, pass alone but collide, hang, leak resources or give false confidence about a boundary. Use it to classify the failure before changing timeouts or adding retries. Provisioning and isolation design are covered in the sibling references.

## 1. Diagnosis table

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Passes alone, fails with the file | Shared data or module state | Rows, caches, sequences and singletons | Unique data per test; reset state; schema or transaction isolation |
| Passes alone, fails with parallel workers | Shared schema, port, queue or bucket | Worker-scoped resources and connection counts | Per-worker schema, port and queue; unique prefixes |
| Fails on the first CI run only | Image pull, missing service or credentials | CI job services and registry access | Pre-pull or cache images; configure the service; fail visibly |
| Fails after a few minutes | Readiness race or connection leak | Startup logs, pool usage and open sockets | Wait on a readiness signal; close clients; bound the pool |
| Hangs after tests finish | Open handles, consumers or pools | Runner open-handle output; broker connections | Close clients and consumers in teardown; stop the resource |
| Timeout on every query | Wrong host, port or credentials | Connection target and service health | Fix configuration; do not raise the test timeout |
| Unique-key violation | Shared sequence or fixed fixture ID | Which test created the row | Unique IDs; reset sequences; delete by test prefix |
| Foreign-key violation during cleanup | Wrong deletion order or global truncate | Cleanup SQL and schema relationships | Delete in dependency order within an owned scope |
| Test reads another test's data | Shared tenant or unfiltered query | Tenant and prefix filters | Isolate tenant and assert the filter |
| Schema mismatch | Test schema built outside migrations | Migration revision and table definition | Apply the real migration path; detect drift |
| Sandbox behaves differently | Rate limits, eventual consistency or test-mode endpoints | Provider test-mode limits | Document limits; add a contract test for assumed behaviour |
| Cleanup deleted too much | Broad predicate on a shared target | Cleanup scope and target | Stop; scope to the test's own identifiers |
| Skipped suite reported as green | Missing runtime, service or credentials | Skip condition and report | Mark the risk uncovered; do not claim a pass |

## 2. Collision triage

1. Run the failing test alone. If it passes, the problem is shared state or ordering.
2. Run the file. If it fails, look for a prior test's rows, cache or module state.
3. Run two workers with the same test. If it fails, the resource is not worker-scoped.
4. Run at the CI worker count. Connection limits and port allocation appear here.
5. Inspect the data after failure: rows with fixed IDs, sequences advanced, queues with leftover messages, schemas not dropped.
6. Fix the resource scope, not the order. Serialising the suite is a temporary diagnostic, not a fix.

## 3. Readiness and timing

| Mistake | Effect | Fix |
|---|---|---|
| Sleep for a fixed duration | Fast machine passes, slow CI fails | Wait on the actual readiness signal |
| Treating an open port as ready | First query fails or hangs | Query, health check or log signal |
| Waiting on the container but not the schema | Missing tables | Wait for migration completion |
| Waiting on the broker but not the subscription | Published message is lost | Wait for consumer readiness |
| Retrying the test | Hides a startup race | Fix the wait; remove the retry |
| Timeout raised repeatedly | Failures become slower, not rarer | Measure startup and test time separately |

Every wait needs a deadline, an interval and a diagnostic on expiry. The diagnostic should include the dependency's logs and the signal that was expected.

## 4. False integration coverage

A test labelled integration can still prove nothing about the boundary:

| Pattern | What is missing | Correction |
|---|---|---|
| Repository mocked | SQL, schema, constraints, transactions | Use a real engine |
| HTTP client stubbed inside the handler test | Router, middleware, serialization | Invoke the real app or handler stack |
| Broker replaced by an in-memory emitter | Delivery, acknowledgement, redelivery | Use a real broker for those semantics |
| Cache replaced by a map | TTL, eviction, serialization, multi-instance | Use a real cache server when those are the risk |
| Database created by a test-only DDL script | Migration path and drift | Apply real migrations |
| Only the happy path | Constraint, timeout, duplicate and rollback behaviour | Add failure cases at the boundary |
| Sandbox treated as production | Rate limits and eventual consistency | Document the gap; add a contract test |

State the real boundary and the failure it detects in the test or its report. "Integration" without a named boundary is a label, not evidence.

## 5. Transaction and rollback traps

- The code commits, so the test transaction does not contain it.
- The code uses a second connection or pool, so it cannot see uncommitted test data.
- A background worker or listener commits independently.
- DDL implicitly commits in some engines.
- A retry opens a new transaction after the first failure.
- A sequence increment is not rolled back, so IDs advance between tests.
- A test asserts on uncommitted data from another connection.

Verify the actual transaction boundary with a deliberate commit. If another connection sees the row, rollback is not isolating the test.

## 6. Drift

| Drift | Detection | Prevention |
|---|---|---|
| Test image behind production | Compare tags or digests | Pin and review upgrades deliberately |
| Test schema differs from production | Diff migrated schema against production | Apply the same migration path; run a schema comparison |
| Client library version differs | Lockfile and runtime output | Pin the client; run the suite on upgrade |
| Engine extension missing | Migration or query failure | Install the extension in the test image |
| Collation or timezone differs | Sort and date assertions differ | Configure the same collation and timezone |
| Managed-service behaviour differs | Works locally, fails against the managed instance | Run a smoke test against the managed service |
| Sandbox API differs | Works in sandbox, fails in production | Contract-test the assumed behaviour; record the limit |

Drift is not always a test bug. If the test environment is the only place the difference appears, the production configuration may be the real defect.

## 7. Cleanup failures

- Teardown runs after the assertion, so a failing test skips cleanup. Use the runner's teardown semantics and ensure cleanup still runs.
- A client is closed before a consumer acknowledges, losing or redelivering a message.
- A schema drop fails because another connection holds a lock.
- A container stops before the volume is removed, leaving data for the next run.
- A cleanup command has a broad predicate and deletes another team's rows.
- A skipped test leaves the resource it created.

Make cleanup idempotent, scoped and logged. Report cleanup failure as a suite failure even when the assertions passed.

## 8. Reporting an unavailable dependency

When the runtime, image, service or credential is missing:

1. Name the dependency and the version or image required.
2. State which risks remain uncovered.
3. Offer the highest-fidelity fallback and its limits.
4. Keep the release decision open; a skipped suite is not a pass.
5. Record the owner and the condition that unblocks it.

## Sources

- Testcontainers for Node.js, *Containers* (accessed 2026-12-07; lifecycle and wait strategies): https://node.testcontainers.org/features/containers/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07): https://docs.docker.com/compose/how-tos/startup-order/
- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07; commits, DDL and visibility): https://www.postgresql.org/docs/current/transaction-iso.html
- Vitest, *Guide* (accessed 2026-12-07; isolation, hooks and timeouts, anchor 5.1.2): https://vitest.dev/guide/
- Jest, *Setup and Teardown* (accessed 2026-12-07; teardown ordering, anchor 30.5.2): https://jestjs.io/docs/setup-teardown
- Martin Fowler, *IntegrationTest* (accessed 2026-12-07; boundary definition): https://martinfowler.com/bliki/IntegrationTest.html
- 12factor.net, *Dev/prod parity* and *Disposability* (accessed 2026-12-07): https://12factor.net/dev-prod-parity
