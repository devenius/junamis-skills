# Backend test implementation

## When to load this reference

Load this when you are writing the suite: choosing fixtures, starting containers, isolating state, asserting a contract or injecting a fault.

## 1. Risk worksheet

Fill one row per changed behaviour before writing code.

| Column | Content |
|---|---|
| Behaviour | Endpoint, job or invariant in one sentence |
| Harm | Data loss, double charge, cross-tenant read, outage, silent error |
| Happy path | Existing test? Command? |
| Denied path | Unauthenticated, wrong role, wrong tenant, expired session |
| Failure path | Timeout, 5xx, malformed payload, reset, duplicate, partial commit |
| Cheapest honest layer | Unit, integration, contract or fault-path |
| Evidence | Assertion that would fail if the behaviour broke |

If the harm column is empty, the test is probably not worth writing.

## 2. Provisioning a real dependency

1. Pin the image by digest or exact version, not `latest`, and record it in test config so a pull cannot change behaviour silently.
2. Start the dependency from a fixture shared per suite or per worker, and expose host and mapped port through the test context.
3. Wait on a readiness condition — a successful query or health endpoint — with a bounded timeout. A fixed sleep is a race with a delay attached.
4. Apply the real migrations through the project's migration command. A schema created by another path can pass while production fails.
5. Register cleanup that stops the container even when a test fails; leaked containers exhaust ports and memory in CI.
6. Surface startup logs on failure. "Container did not become ready" without the log is not diagnosable.

Checklist: image pinned; no fixed host port; readiness probe is a real request; migrations run in the fixture, not each test; cleanup runs on failure; startup fits the CI timeout.

## 3. Isolation recipes

**Transaction rollback.** Open a transaction before the test, run the code on that connection, roll back after. Fast and parallel-safe per worker. It fails when the code commits, opens its own connection, uses another pool or executes DDL. Verify that the code under test joins the transaction.

**Truncation.** Truncate affected tables in dependency order between tests, or use a single cascade truncate where the engine supports it. Works with commits and DDL; costs time at scale and needs ordering across workers.

**Schema per worker.** Create a uniquely named schema per worker, migrate once, set the search path or database. Works with commits, DDL and parallelism. Watch migration cost and objects that ignore the search path.

**Container per worker.** Maximum isolation, highest cost. Use when tests mutate global server state, extensions or roles, or when a pooler changes semantics. Bound memory and startup.

| Symptom | Likely cause | Fix |
|---|---|---|
| Rows from another test appear | Shared schema or missing cleanup | Schema per worker or ordered truncation |
| Passes alone, fails in suite | Order dependence or leftover state | Create data per test; randomise order to confirm |
| Workers collide on IDs | Shared sequence or fixed fixture IDs | Unique keys; do not assert exact sequence values |
| Rollback test leaves rows | Code committed or used another connection | Use truncation or schema isolation |
| Container startup times out | Pull, memory or readiness probe | Pre-pull in CI, raise budget, fix probe |

## 4. Factories and deterministic seams

- Factories create the minimum valid row and accept overrides. Defaults must be unique per call, not a fixed email or order number.
- Create related rows explicitly; do not rely on a global seed another test may mutate. Assert on returned identifiers or queried rows, never assumed sequence values.
- Inject the clock, ID generator, random source, retry/backoff policy and temp directory. A test that reads the wall clock or the network is not deterministic.
- For scheduled work, expose the scheduler or advance a virtual clock; do not wait for a real interval.
- Keep the fake and the real implementation behind the same port. If the fake has behaviour the real provider lacks, the test proves the fake.

## 5. Contract assertions

| Boundary | Assert | Tool shape |
|---|---|---|
| HTTP API | Status, content type, schema, required fields, error shape | OpenAPI schema validation against recorded responses |
| Consumer/provider | Consumer expectations verified by the provider | Consumer-driven contract (for example Pact) |
| Message/event | Envelope, type, version, payload schema, idempotency key | Schema registry or JSON Schema |
| Database mapping | Column types, nullability, round-trip of edge values | Integration test with real engine |

- Validate the published contract, not the internal implementation. A provider refactor that keeps the contract should not fail the test.
- Version the artifact and assert backward compatibility when a field is removed, renamed or made stricter.
- Run the provider side in CI when the consumer contract changes; a consumer-only test cannot prove the provider still honours it.
- Pin the schema version used by the assertion and record it in the report.

## 6. Fault injection

- Prefer a proxy or stub at the network boundary over replacing an internal module. The code path must include the real client, timeout and retry logic.
- Make failures deterministic: a rule keyed by path or header, not a random failure rate.
- Inject what the code claims to handle: connect timeout, response timeout, 5xx, 429 with `Retry-After`, malformed body, reset, partial response.
- Assert the mapped error, the absence of a partial commit and the retry count or budget. "Did not throw" misses the duplicate write.
- For duplicate delivery, send the same event ID or idempotency key twice and assert one effect and a stable response.
- For commit failure, use a real constraint violation or an injected database error inside the transaction; assert rollback and that no side effect escaped.
- Reset the fault rule after each test so a later test does not inherit the failure.

## 7. Async and background work

- Await the runner's completion signal or drain the queue; never sleep for a worker interval.
- Assert the enqueue contract (payload, key, delay) and the consumer effect (state transition, emitted event, idempotent replay).
- Test retry and dead-letter paths by failing the handler deterministically; assert attempt count, backoff and final state.
- Invoke scheduled handlers with a fixed clock rather than waiting for the schedule.
- If the broker cannot run in CI, use an in-process implementation with the same contract and state the fidelity gap.

## 8. Authorization matrix

| Case | Assert |
|---|---|
| No credentials | 401, no data in the body, no side effect |
| Valid but wrong role | 403, no mutation, audit event if the system records one |
| Valid but wrong tenant | 404 or 403 per contract, never another tenant's data |
| Expired or revoked session | 401, no refresh bypass |
| Resource owned by another user | Denied at the data boundary, not only in the handler |
| Admin operation called directly | Denied without the UI, proving the server check |

Test the endpoint directly, not only through a UI that hides the control.

## 9. Flake diagnosis runbook

1. Reproduce with the recorded seed, command and environment; capture the first failure, not a retry.
2. Run alone, with the file, with the suite, then in randomized order and at CI worker count.
3. Check shared state: rows, schema, ports, temp files, environment variables, module singletons, caches.
4. Check time and network: clock, timezone, date boundaries, sleeps, fixed ports, DNS, rate limits.
5. Check resource limits: container memory, pool, file descriptors, test timeout. Fix the cause; if quarantine is unavoidable, record owner and fix date and keep the test visible.

## 10. CI topology

- Start services through service containers or compose, with health checks and pinned images; cache layers, never mutable data volumes.
- Shard by measured duration, keep integration in its own job, and upload logs and artifacts on failure.
- Retry only infrastructure faults and report the count. Pin timezone and locale, seed randomness, and run one job in randomized order.
- Keep container-free jobs runnable without a container runtime.

## Sources

- Testcontainers, *Getting Started Guides* (checked 2026-12-07): https://testcontainers.com/guides/
- Testcontainers for Node.js (checked 2026-12-07): https://node.testcontainers.org/
- Martin Fowler, *Test Pyramid* and *Contract Test* (checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html, https://martinfowler.com/bliki/ContractTest.html
- 12factor.net, *Dev/prod parity* (checked 2026-12-07): https://12factor.net/dev-prod-parity
- Pact, *Introduction* (checked 2026-12-07): https://docs.pact.io/
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- PostgreSQL 19, *Transaction Isolation* (version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/transaction-iso.html
- WireMock, *Simulating Faults* (checked 2026-12-07): https://wiremock.org/docs/simulating-faults/
