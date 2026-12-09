---
name: testing-integration
description: "Test real boundaries honestly: choose containers, CI service containers, in-process servers or third-party sandboxes, isolate data by transaction, truncation or schema per worker, apply real migrations, wait on readiness and clean up without residue. Use for repositories, HTTP handlers, brokers, caches and tests that collide in parallel. Does not own unit isolation, browser journeys or runner configuration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Integration testing

An integration test is only worth its setup cost when it crosses a real boundary the risk lives on. Provision the lightest real dependency that preserves that risk, give every test its own data, wait for readiness instead of sleeping, and prove that teardown leaves nothing behind.

## Purpose and activation

Activate when the task is to:

- test a repository, ORM, query, transaction or migration against a real database;
- test an HTTP handler, router, middleware, validation or error mapping through the real stack;
- verify serialization, cookies, sessions or status codes at a service boundary;
- test a broker, queue, cache, object store or filesystem interaction;
- choose between Testcontainers, Docker Compose, CI service containers, an in-process server, an embedded engine or a provider sandbox;
- diagnose integration tests that pass alone but collide, hang or leak state in CI.

Outcome: a named boundary and failure, a provisioned environment with pinned versions, an isolation strategy with stated limits, readiness and cleanup evidence, and a focused command that was actually run.

## When not to use

- The unit is pure or isolated and no real dependency is needed: use `testing-unit`.
- The test drives a browser across pages, auth and navigation: use `testing-end-to-end` or `playwright-flows`.
- The risk is compatibility between separately deployed consumer and provider: use `testing-contract`.
- The task is runner timeout, teardown hook or module-resolution configuration: use the installed runner's documentation or `vitest-tests`/`jest-tests`.
- The task is schema design, query tuning or migration authoring: use `database`, `database-migrations` or `database-performance`.
- The task is CI job wiring, service definitions, shards and artifacts: use `devops-ci-cd` or the pipeline skill; this skill states what the job must provide.
- The test would run against production or a shared staging database: stop; isolation is a prerequisite, not a tuning choice.

## Project discovery

Record before provisioning anything:

1. **Real boundary.** Database, broker, cache, HTTP stack, filesystem, object store or external API. Name the failure the test must detect.
2. **Versions.** Database engine and version, driver, ORM, migration tool, broker client, container runtime and test runner. Read manifests, lockfiles and image tags.
3. **Container capability.** Whether developer machines and CI can run containers, the runtime, memory, startup budget, registry access and image cache.
4. **CI services.** Service containers, managed ephemeral databases, network restrictions, credentials and whether the job can reach the dependency at all.
5. **Existing harness.** Shared schema, template database, transaction rollback, truncation, seed scripts, factories, worker setup and cleanup hooks.
6. **Commands.** Focused and full integration commands, migration command, service start command and the CI job definition. Use the scripts that exist.
7. **Flake history.** Port clashes, orphaned containers or volumes, order dependence, readiness timeouts, connection leaks and tests that only fail in parallel.
8. **Data policy.** Whether production data is prohibited, what synthetic data exists and who owns fixtures.
9. **Acceptance.** Which risks need this boundary, what evidence a reviewer accepts and what remains for end-to-end testing.

If containers are unavailable, choose a documented alternative before writing tests. A skipped integration suite is an uncovered risk, not a pass.

## Workflow

1. **Name the boundary and risk.** State the interaction and the failure it must catch: wrong SQL, missing constraint, broken transaction, serializer mismatch, duplicate delivery, middleware bypass. If a unit test can detect it, stop and route down.
2. **Choose provisioning.** Prefer the lightest real dependency that preserves the risk, in this order: in-process server, embedded engine, ephemeral schema on a real engine, container per worker or suite, CI service container, provider sandbox, shared environment only with explicit approval. Record startup and cleanup cost.
3. **Pin versions.** Pin image tags or digests, client versions and migration revisions. `latest` makes the suite change without a commit.
4. **Isolate data.** Choose transaction rollback, truncation, schema per worker or database per worker based on whether the code commits, pools connections or runs DDL. State the limits of the choice.
5. **Apply real migrations.** Run the project's migration path against the test database, once per worker or suite. Verify at least one upgrade path, not only a schema created from scratch.
6. **Seed deliberately.** Use factories or explicit SQL with unique identifiers per test. Never depend on a shared seed row, insertion order or auto-increment value.
7. **Design cases.** Cover the happy path, constraint or validation failure, transaction rollback or partial failure, dependency timeout, duplicate or replay, and authorization at the boundary where it applies.
8. **Make readiness explicit.** Wait on a health check, port, migration completion or log signal with a bounded timeout. On expiry, fail with the dependency's logs, not a generic timeout.
9. **Bound every wait.** Poll with an interval and deadline; never sleep. For brokers and consumers, wait for the subscription or consumer group to be ready before publishing.
10. **Prove failure and cleanup.** Break the query, migration, serializer or transaction and confirm the test fails for the right reason. Then verify that teardown leaves no rows, containers, volumes, queues or ports.
11. **Run and report.** Run the focused suite, then the full integration gate at the CI worker count. Report image and service versions, isolation strategy, migration revision, runtime, cleanup evidence and what was not tested.

### Provisioning options

| Option | Fidelity | Startup | Isolation | Fits | Watch out for |
|---|---|---|---|---|---|
| In-process server or router | High for HTTP semantics | Very fast | High | Handler, middleware, serialization | Does not prove network, proxy or deployment config |
| Embedded engine | Medium to high | Fast | High | Local development and small suites | Different engine version or extensions than production |
| Container per worker | High | Moderate to slow | High | Database, broker, cache | Image pull, memory and port allocation |
| Container per suite | High | Moderate | Medium; shared across tests | Read-only or serial tests | Cross-test residue and serialisation |
| CI service container | High | Fast after job start | Medium | Pipelines with a service block | Local/CI drift and lifecycle outside the test |
| Managed ephemeral database | High | Slow to moderate | High | Cloud-managed engines and extensions | Cost, credentials and cleanup |
| Provider sandbox | Medium | External | Shared externally | Third-party API behaviour | Rate limits, eventual consistency and sandbox-only behaviour |
| Shared fixed environment | Variable | Fast | None | Never for mutation tests | Order dependence, unsafe data and cross-team interference |

Prefer in-process when the risk is application semantics; prefer a container or real service when the risk is the engine, protocol or configuration.

### Isolation strategies

| Strategy | Speed | Handles commits and DDL | Parallel-safe | Limits |
|---|---|---|---|---|
| Transaction rollback per test | Fast | No; a commit escapes the rollback | Yes with a connection per worker | Code that opens its own connection, commits or uses another pool |
| Truncate between tests | Medium | Yes | Needs ordering and unique data | Locks, foreign keys, sequences and cost at scale |
| Schema per worker | Medium | Yes | Yes | Migration cost and search-path configuration |
| Database per worker | Slow | Yes | Yes | Provisioning and cleanup cost |
| Template database | Fast after creation | Yes | Yes with a clone per worker | Template drift and engine-specific clone support |
| Read-only fixtures | Fast | No writes | Yes | Only proves reads |

Do not assume rollback isolates code that commits. Do not disable foreign keys globally to make truncation easy; fix the data order or use a schema boundary.

### Lifecycle and readiness

- Start dependencies before the suite, not inside every test, unless per-test isolation requires it.
- Wait for a positive signal: health endpoint, `pg_isready`, broker management API, migration table, log line. A mapped port is not readiness.
- Bound startup and teardown with a timeout that fails with container or service logs.
- Close pools, consumers, producers and file handles before removing the resource.
- Remove containers, volumes, schemas, queues, topics, buckets and temp directories on success and failure.
- Make teardown idempotent and log what it removed; a failed cleanup should be visible, not swallowed.
- Handle termination signals so an interrupted run still cleans up where the platform allows.

## Correctness, security, performance and operations

**Correctness.** Assert the persisted rows, response status and body, emitted messages and transaction outcome. Break the query, constraint or serializer once and confirm the intended test fails. Assert the absence of partial state where a failure could leave residue.

**Security.** Never use production credentials, customer data or a shared staging database. Use ephemeral identities and synthetic records. Do not disable authorization or constraints to simplify setup. Keep secrets out of logs, container output and artifacts; scan new fixtures before commit. Require approval for any test that writes outside an isolated environment.

**Performance.** Keep startup proportional to the risk: reuse a container per suite where isolation still holds, but never trade isolation for speed. Avoid sleeps, oversized seeds and migrations per test. Measure suite duration and separate setup time from test time. Do not turn a correctness suite into a load test.

**Operations.** Capture dependency logs on failure, record image digests, migration revision and seed set, and make cleanup observable. Parallelism must be worker-scoped. A test that passes only when run serially is not isolated; report the constraint if serial execution is a deliberate, temporary choice.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Database mocked while claiming integration coverage | No real SQL, constraints or transaction behaviour | Move the case to a real engine or relabel the coverage |
| Shared schema across workers | Intermittent unique-key or isolation failures | Schema or database per worker; unique identifiers per test |
| Rollback does not isolate | Committed rows visible to other tests; pools diverge | Use truncation or schema isolation for committing code |
| Fixed sleep for readiness | Passes locally, times out in CI | Health check or log signal with a bounded wait |
| Leaked container, volume, schema or queue | Next run collides or disk fills | Idempotent teardown; explicit orphan cleanup; fail on residue |
| `latest` image or unpinned client | Suite changes without a commit | Pin tags or digests and record them |
| Only the final schema is tested | Migration path breaks in production | Apply real migrations, including an upgrade from the previous revision |
| Test schema drifts from production | Column, type or constraint mismatch | Generate schema through the same migration path; compare revisions |
| Sandbox treated as production | Rate limits and sandbox-only behaviour hide defects | Document sandbox limits; add contract tests for the assumed behaviour |
| Real data or credentials in fixtures | Privacy or security exposure | Remove and rotate; synthesise data; scan the suite |
| Destructive cleanup on a shared target | Deletes another team's data | Stop; scope cleanup to resources the test created |
| Unavailable runtime or service | Suite skipped silently | Report the uncovered risk and the fallback; do not claim a pass |

## Verification and completion criteria

Use the project's real commands and record the output:

- Focused integration run for each changed spec, with the real dependency and migrations applied.
- Full integration gate at the CI worker count, then the project's type check and lint.
- Readiness check: the command and signal used; the failure output when the dependency is absent.
- Residue check: containers, volumes, schemas, rows, queues and ports after success and after an induced failure.
- Failure proof: one broken query, migration or serializer observed to fail the intended test.
- Parallel check: the suite at CI worker count and in randomized order where supported.

Complete when:

- the real boundary and the failure it detects are named;
- provisioning uses pinned versions and the lightest option that preserves the risk;
- every test creates its own data and the isolation strategy's limits are stated;
- migrations follow the production path and the revision is recorded;
- readiness and teardown are bounded, observable and leave no residue;
- failure, rollback, timeout and duplicate cases are covered where the risk exists;
- the focused and full commands ran, or the report names exactly what did not;
- no secret or real customer data appears in fixtures, logs or artifacts.

## Related first-party skills

Load only what the task needs.

- `testing` — level selection and portfolio context.
- `testing-unit` — when the risk can be proven without a real dependency.
- `testing-test-data` — factories, seeds, referential integrity and privacy-safe fixtures.
- `testing-contract` — compatibility between deployed services rather than this boundary.
- `testing-end-to-end` — when the interaction must be proven through the UI.
- `database` / `database-migrations` — schema, transaction and migration semantics.
- `database-transactions` — isolation levels, rollback limits and connection behaviour.
- `backend` — HTTP boundary semantics; `security` for trust-boundary and data cases.
- `vitest-tests` / `jest-tests` — runner-level async, timeout and teardown behaviour.
- `devops-ci-cd` — service wiring, shards and artifacts; report the gap if unavailable.

Do not duplicate data-layer design or runner configuration here.

## External recommendations

None. Use the official documentation for the installed database, broker, container runtime, cloud service and test framework. No container library, ORM or cloud provider is assumed; the provisioning table is deliberately tool-neutral. Treat any framework-specific integration guide as conditional advice while the isolation, readiness, version-pinning and cleanup rules here remain authoritative.

## Sources

- Testcontainers for Node.js, *Containers* and module guides (accessed 2026-12-07; lifecycle, wait strategies and modules): https://node.testcontainers.org/features/containers/
- Testcontainers, *Guides* (accessed 2026-12-07; language-independent concepts): https://testcontainers.com/guides/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07; health checks and dependency ordering): https://docs.docker.com/compose/how-tos/startup-order/
- Docker, *Compose services reference* (accessed 2026-12-07; `healthcheck` and service definitions): https://docs.docker.com/reference/compose-file/services/
- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07; isolation levels and read phenomena): https://www.postgresql.org/docs/current/transaction-iso.html
- Vitest, *Getting Started* (accessed 2026-12-07; setup, timeouts and environment, verify the installed major): https://vitest.dev/guide/
- Jest, *Configuration* (accessed 2026-12-07; setup, teardown and timeouts, verify the installed major): https://jestjs.io/docs/configuration
- Martin Fowler, *IntegrationTest* (accessed 2026-12-07; boundary definition, not a how-to): https://martinfowler.com/bliki/IntegrationTest.html
- 12factor.net, *Dev/prod parity* (accessed 2026-12-07; environment fidelity): https://12factor.net/dev-prod-parity

Version-dependent note: container modules, database defaults, migration tools and runner hooks differ by version. Confirm installed versions and image digests before copying an example.

## Reference map

- `references/provisioning.md` — container, service-container, in-process, embedded and sandbox decision table, wait strategies and version pinning. Load when choosing how to provide the dependency.
- `references/isolation.md` — transaction, truncation, schema-per-worker and template-database strategies with limits and parallel design. Load when tests collide or share state.
- `references/lifecycle.md` — startup, migrations, readiness, teardown ordering, orphan cleanup and signal handling. Load when setup or cleanup is flaky.
- `references/failure-modes.md` — collision, readiness, rollback, drift and teardown diagnosis. Load when integration tests fail intermittently.
- `references/sources.md` — verified pages, image and library version gates, and citation rules. Load when a claim depends on a version or date.
- `references/api-client-collections.md` — Bruno, Postman/Newman and `.http` collections as request drivers: artifacts, environments and secrets, CI invocation, what they prove and do not, and CI hygiene. Load when a collection is proposed as integration or smoke coverage.
