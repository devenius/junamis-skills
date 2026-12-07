---
name: backend-testing
description: "Choose and implement backend test layers that catch real failures: integration, contract, fault-path and load-adjacent tests against pinned real dependencies with isolated fixtures. Use when adding coverage for SQL and transactions, provider timeouts, duplicate delivery or flaky CI, or when deciding what a mock can honestly prove. Does not own test strategy, browser E2E or capacity testing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend testing

A backend test earns its keep when it fails for a reason that would hurt a user or corrupt data. Backend risk lives in SQL, transactions, serialization, middleware, authorization, retries and partial failure — boundaries that mocks often hide. Map each risk to the cheapest layer that genuinely exercises it, provision real dependencies where the behaviour matters, isolate state, and prove the test can fail.

## Purpose and activation

Activate when the task is to:

- add coverage for an endpoint or job that has only happy-path unit tests;
- decide whether a case needs a unit, integration, contract or fault-path test;
- test SQL, transactions, serialization, middleware or authorization against a real database;
- provision Postgres, Redis, a broker or a provider sandbox for tests with Testcontainers, compose or an emulator;
- reproduce provider timeouts, 5xx responses, malformed payloads, duplicate webhooks or partial commits;
- diagnose tests that pass locally but fail in CI, share a schema or depend on order;
- define the backend slice of a CI pipeline: services, migrations, shards, retries and artifacts.

Outcome: a risk-to-layer map, a small number of honest tests, isolated deterministic fixtures, a failing-before/passing-after check, and a clear statement of what remains unverified.

## When not to use

- The question is overall test strategy, the pyramid, coverage policy or CI topology across the product: use `testing` (planned).
- The task is pure unit-test mechanics or test-double design: use `testing-unit` (planned).
- The task is a browser journey through the UI: use `testing-end-to-end` (planned).
- The task is load, stress or capacity testing: use `testing-load` (planned) or `performance-capacity` (planned). Diagnosing an observed bottleneck is `backend-performance`.
- The task is installing or configuring Jest, Vitest, pytest or another runner: use the official tool documentation; installation is not this skill's contract.
- The task is schema design, query tuning or migration mechanics: use `database`, `database-migrations` or `database-performance` (planned).
- The task is designing authentication, roles or sessions: use `authentication` (planned) or `authentication-authorization` (planned); this skill proves the resulting deny cases.
- The task is a security audit or penetration test: use `security` or `security-web-security` (planned).
- Tests would run against production or a shared staging database: stop; isolation is a prerequisite, not a tuning choice.

## Project discovery

Record before writing tests:

1. **Runner and language.** Test runner, version, language runtime, assertion and mocking libraries, transform and config. Read the manifest, lockfile and config.
2. **Database and broker.** Engine and version, driver, migration tool, transaction support, isolation level and pool settings in tests.
3. **Container capability.** Whether CI and developer machines can run containers; the container runtime, available memory and startup budget; whether image pulls are cached.
4. **Existing topology.** Shared schema, schema per worker, transaction rollback, truncation, seed scripts, factories and cleanup hooks.
5. **Commands.** Focused and full test commands, type check, lint, migration command and the CI job definition. Use the scripts that exist.
6. **Contract artifacts.** OpenAPI document, protobuf definitions, provider sandbox, consumer-driven contracts and versioning rules.
7. **Flake history.** Known order dependence, timezone or clock assumptions, port clashes, leaked connections and retried jobs.
8. **Risk and acceptance.** Critical endpoints, jobs and invariants; the failure paths that must be proven; what can only be checked in a deployed environment.

If the suite cannot reach a real dependency in CI, write that gap down before claiming coverage. A skipped integration test is an uncovered risk, not a pass.

## Workflow

1. **Inventory risks, not files.** List the changed endpoints, jobs and invariants with their happy, denied and failure paths. Mark each as covered, untested, or falsely covered by a mock.
2. **Baseline the suite.** Run the narrow suite, record pass/fail, duration and any order dependence before editing. Preserve the existing command contract.
3. **Choose the cheapest honest layer.** Use the table below. Put pure policy in unit tests; SQL, transactions, serialization and middleware in integration tests; external boundaries in contract or sandbox tests.
4. **Provision real dependencies where behaviour matters.** Pin image digests or versions, wait on a readiness condition rather than a sleep, apply real migrations, and fail with a clear message when the dependency is unavailable.
5. **Isolate state per test or per worker.** Choose transaction rollback, truncation or schema-per-worker deliberately and record the limits of that choice.
6. **Build data through factories or explicit SQL.** Unique keys per test, no shared seed rows, explicit tenant and ownership. Never depend on insertion order or an auto-increment value.
7. **Control the seams.** Inject the clock, ID generator, random source, retry policy and temp directory. Replace sleeps with awaited conditions or a virtual clock owned by the test.
8. **Write the negative and fault cases.** At minimum one denied path, one dependency failure and one duplicate or replay case where the operation mutates state.
9. **Prove the test can fail.** Break the behaviour or revert the fix once, observe the intended test fail, then restore. A test that passes against the broken code proves nothing.
10. **Prove determinism.** Run the new tests alone, with the file, repeatedly and in randomized order where supported; run them in parallel with the worker count CI uses.
11. **Report.** State the commands run, the cases added, the levels chosen, the gaps left and anything that could not be reproduced.

### Layer selection

| Level | Proves | Use when | Avoid when |
|---|---|---|---|
| Unit | Pure policy, validation rules, mapping, permission predicates | No I/O or framework runtime is needed | SQL, transactions, serialization or middleware are involved |
| Integration | Real database, repository, transaction, migration, DTO shape | Persistence or wiring is the risk | A pure function can prove the same rule |
| Contract | Request/response schema, status codes, compatibility | A provider or consumer boundary can drift | The contract is not versioned or asserted anywhere |
| Fault-path | Timeout, 5xx, malformed payload, reset, duplicate delivery | Failure handling is the risk | The fake replaces the very logic under test |
| Load-adjacent | Bounded retries, idempotency under repetition | Concurrency changes state | The question is capacity or saturation |

Backend testing owns the functional layers. Capacity, saturation and soak design remain with the performance family.

### Isolation choices

| Strategy | Speed | Works with commits and DDL | Parallel-safe | Watch out for |
|---|---|---|---|---|
| Transaction rollback per test | Fast | No; a committed transaction escapes the rollback | Yes, with a connection per worker | Code that opens its own connection or commits |
| Truncate between tests | Medium | Yes | Needs per-worker ordering | Locks, sequences, foreign keys and cost at scale |
| Schema per worker | Medium | Yes | Yes | Migration cost and connection search path |
| Container per suite or worker | Slow start | Yes | Yes | Port allocation, memory and CI startup budget |
| Shared fixed database | Fast | Yes | No | Order dependence, cross-test interference, unsafe data |

A shared mutable schema is the most common cause of "passes alone, fails together". Fix isolation before adding retries.

### Fault injection

| Failure | Inject at | Assert |
|---|---|---|
| Timeout | Client or proxy delay above the deadline | Deadline error, no partial commit, bounded retry |
| 5xx / 429 | Provider stub or sandbox | Retry or degrade path, budget respected, no duplicate write |
| Malformed body | Provider stub returns invalid JSON or schema | Parse error mapped to a stable error, no crash |
| Connection reset | Proxy or container stop | Reconnect or fail fast, pool recovers, no leaked connection |
| Duplicate delivery | Send the same event or idempotency key twice | One effect, identical response, stored key |
| Commit failure | Constraint violation or injected database error | Rollback, no orphan row, event not published |
| Slow dependency | Deterministic delay via proxy | Timeout shorter than the client deadline; queue bounded |

Inject at the boundary the production code actually uses. A mock that returns the error type you invented tests your mock, not the provider.

## Correctness, security, performance and operations

**Correctness.** Assert the HTTP status, error shape, persisted rows and emitted messages, not a log string or an internal call count. For a mutation, assert both the new state and the absence of the wrong state. Apply the mutation check: break the behaviour and confirm the test fails.

**Security.** Never point tests at production, shared staging or a database containing real customer data. Use ephemeral identities and synthetic records; do not commit tokens, credentials or production URLs. Cover unauthenticated, wrong role, wrong tenant and expired session, and assert the denial at the server boundary rather than through hidden UI. Scan new fixtures before committing.

**Performance.** Keep unit tests fast and reserve containers for integration risk. Reuse a container per suite where the runner supports it, but never trade isolation for speed. Remove sleeps, avoid oversized snapshots, and measure suite duration and flake rate rather than guessing. Do not turn a correctness suite into a load test.

**Operations.** Make failures diagnosable: name the scenario, capture the container log or query on failure, record the seed and command. Retries are for triage, not a substitute for determinism. Quarantine a flaky test only with an owner and a fix date; deleting it silently hides a real risk.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Shared mutable database | Passes alone, fails together or in parallel | Isolate schema or transaction per worker; remove order dependence before any retry |
| Mock drifts from provider | Fake accepts a payload the sandbox rejects | Add a contract or sandbox test; constrain the fake to observed behaviour |
| Time, randomness or network nondeterminism | Failures near midnight, around retries or generated IDs | Inject clock, ID and backoff; replace sleeps with awaited conditions |
| Happy-path-only confidence | High coverage, no denied or failure branch | Add authorization, timeout, duplicate and malformed-input cases tied to a risk |
| Destructive test target | Tests point at shared staging or production | Stop; require an isolated environment and never run truncation or replay there |
| Retry-masked flakiness | CI green only because failed tests are retried | Capture the first failure with seed and logs, fix the cause, report residual flake |
| Test asserts a mock call | Refactor breaks the test but not behaviour | Assert the response, persisted state or visible outcome |
| Suite depends on order | Randomised order fails | Remove shared state; make each test create its own data |
| Slow, unbounded container startup | CI timeouts or port clashes | Pin images, add readiness checks, reuse per suite, bound startup |
| Contract test asserts the implementation | Provider refactor fails the test without a contract change | Assert the published schema and status codes |
| Real data or secrets in fixtures | PII or credentials in repo or logs | Remove and rotate; replace with synthetic data; run secret scanning |
| Blocked or unverified work | Dependency or CI capability missing | State the uncovered risk and the highest-fidelity fallback; do not claim it passed |

## Verification and completion criteria

Use the project's real commands and record the output:

- Focused run for each changed spec or file.
- Full suite, then type check and lint.
- Integration run with the real or containerised dependency, including migrations.
- Repetition: the new tests several times, in randomized order where supported, at the CI worker count.
- Mutation check: one deliberate behaviour break observed to fail the intended test.
- Flake check: first failure captured with seed, logs and environment.

Complete when:

- every high-harm risk has a named layer that can actually detect it;
- each test level is justified and no mock hides the behaviour under test;
- data, sessions, clock and IDs are isolated and deterministic;
- at least one denied path and one fault path are covered where the risk exists;
- the new tests fail against the broken behaviour and pass against the fix;
- the focused and full commands ran, or the report marks exactly what did not;
- no secret or real customer data appears in fixtures, logs or artifacts.

## Related first-party skills

Load only what the task needs.

- `backend` — family entry point and request-lifecycle context.
- `backend-http-api` — status codes, headers, error envelope, idempotency enforcement and pagination behaviour to assert.
- `backend-validation` — validation and output-shaping rules that become test cases.
- `backend-business-logic` — transaction boundaries, invariants, concurrency and outbox behaviour.
- `backend-data-access` — repository, unit-of-work and connection lifecycle seams.
- `backend-resilience` — timeout, retry, breaker and shutdown behaviour to fault-inject.
- `backend-background-work` — job state machine, idempotent consumers and replay.
- `backend-architecture` — process model and seams that make a case testable.
- `backend-performance` — measurement and bottleneck diagnosis when a test is slow for a real reason.
- `api-design`, `api-design-rest` — the public contract a contract test asserts.
- `database`, `database-migrations` — schema, isolation and migration safety for test databases.
- `nodejs`, `typescript` — runner, module resolution, typed factories and fixtures on a Node.js stack.
- `security` — safe handling of credentials, tenants and test data.
- `reliability` — failure semantics that the fault tests encode.
- `testing` (planned), `testing-unit` (planned), `testing-integration` (planned), `testing-end-to-end` (planned), `testing-load` (planned) — canonical strategy and technique.
- `observability` (planned) — signals used to diagnose a failing test or service.
- `authentication` (planned), `authentication-authorization` (planned) — identity and permission design behind the deny cases.
- `security-web-security` (planned), `database-performance` (planned) — deeper security and query work.

## External recommendations

None. The `backend` family records `external_recommendations: []` for this skill; nothing is required, bundled or assumed. Use the official documentation for the installed runner, database, container runtime and contract tooling. Any framework-specific testing guide is conditional advice; the isolation, determinism and evidence rules here remain authoritative.

## Sources

- Testcontainers, *Getting Started Guides* (container lifecycle and wait strategies; checked 2026-12-07): https://testcontainers.com/guides/
- Testcontainers for Node.js, *Introduction* (checked 2026-12-07; language-binding specific): https://node.testcontainers.org/
- Martin Fowler, *Test Pyramid* (checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Martin Fowler, *Contract Test* (checked 2026-12-07): https://martinfowler.com/bliki/ContractTest.html
- Martin Fowler, *Mocks Aren't Stubs* (test doubles and coupling; checked 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- 12factor.net, *Dev/prod parity* (checked 2026-12-07): https://12factor.net/dev-prod-parity
- Pact, *Introduction* (consumer-driven contracts; checked 2026-12-07): https://docs.pact.io/
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (latest at access; checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- PostgreSQL 19, *Transaction Isolation* (version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/transaction-iso.html
- Node.js 26.14.0, *Test runner* (version-dependent; checked 2026-12-07): https://nodejs.org/api/test.html
- Vitest, *Getting Started* (checked 2026-12-07; verify the installed major): https://vitest.dev/guide/
- WireMock, *Simulating Faults* (checked 2026-12-07): https://wiremock.org/docs/simulating-faults/
- Toxiproxy, *README* (network condition simulation; checked 2026-12-07): https://github.com/Shopify/toxiproxy
- Google Testing Blog, *Test Sizes* (small, medium, large; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- IETF, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09 (Internet-Draft, not a standard; checked 2026-12-07): https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- Docker, *Dockerfile reference* (health checks and startup; checked 2026-12-07): https://docs.docker.com/reference/dockerfile/

Version-dependent note: runner APIs, container modules, database isolation defaults and image tags change. Confirm the installed versions before copying an example or claiming a behaviour is supported.

## Reference map

- `references/implementation.md` — layer map, container and fixture setup, isolation recipes, contract assertions, fault injection and flake diagnosis. Load when writing or reviewing the suite.
- `references/failure-modes.md` — shared state, mock drift, nondeterminism, unsafe targets and CI recovery. Load when tests are failing, flaky or contested.
- `references/sources.md` — verified sources, version gates and citation rules. Load when a claim depends on a version or date.
