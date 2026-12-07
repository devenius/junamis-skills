---
id: testing-integration
status: planned
kind: capability
category: testing-quality
family: testing
title: "real dependencies, containers, transactions and cleanup"
updated: 2026-12-07
---

# `testing-integration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Tests that exercise real boundaries — a database, HTTP server, message broker, cache, filesystem or third-party SDK — without driving the whole product through a browser. This capability owns the fidelity/isolation trade: which dependency must be real, how to provision it deterministically (containers, ephemeral schemas, in-process servers, sandboxes), how to seed and clean up, how to run tests in parallel without collisions, and how to keep teardown from becoming the flakiest part of the suite. It does not own unit isolation, end-to-end journeys, contract semantics or runner configuration.

## Activation boundary

- Positive: "test this repository/ORM against Postgres, including migrations and transaction rollback."
- Positive: "our integration tests collide when run in parallel" or "teardown leaves rows and breaks the next run."
- Positive: "verify the HTTP handler, validation, serialization and error mapping through the real framework stack."
- Positive: deciding whether to use Testcontainers, a shared CI service, an in-process fake, or a sandbox for a third party.
- Negative: a pure function or isolated class with no real dependency — route to `testing-unit`.
- Negative: a browser journey across pages and auth — route to `testing-end-to-end`/`playwright-flows`.
- Negative: consumer/provider contract compatibility without deploying either side — route to `testing-contract`.
- Negative: "why does Jest hang after the test finishes?" where no real dependency is involved — route to `jest-tests`.

## Topics to author

- Boundary inventory: which dependencies are real, virtualized or doubled; the failure each choice can and cannot detect. A real database catches SQL/schema/transaction bugs; a fake may only test the fake.
- Provisioning options: Testcontainers and similar libraries, Docker Compose, CI service containers, ephemeral managed databases, in-process servers (for example an HTTP app bound to an ephemeral port), embedded engines, and sandboxes for external APIs. Record startup cost and failure behavior.
- Database isolation strategies: transaction-per-test with rollback, truncation between tests, schema/database per worker, template databases, and read-only fixtures. Explain why rollback cannot cover code that commits or uses multiple connections.
- Migrations and schema state: run migrations once per suite or per worker, verify the migration path rather than only the final schema, and detect drift between test and production schema.
- Seeding and factories: idempotent seeds, deterministic identifiers, explicit per-test data, avoiding a giant shared fixture that hides coupling. Delegate data design to `testing-test-data`.
- Messaging and async boundaries: broker containers, consumer startup, at-least-once delivery, polling with bounded timeouts, dead-letter behavior and cleanup of queues/topics.
- HTTP boundary testing: real router/middleware/serialization, ephemeral ports, cookie/session behavior, error envelope, and the difference between in-process and network calls.
- Cleanup and lifecycle: teardown ordering, connection pool closure, container reuse, orphaned volumes, signal handling, and what to do when teardown itself fails.
- Parallelism: worker-scoped resources, unique schemas/ports/queue names, advisory locks, and tests that must be serial.
- Failure injection: dependency unavailable, timeout, constraint violation, duplicate delivery and partial commit — the cases that unit mocks usually make too easy.
- Determinism: wait-for-ready rather than sleep, bounded retries with a clear failure, pinned image tags and versions, and clock control where the boundary supports it.
- Evidence: container/image versions, migration revision, seed set, teardown result, runtime and what remains unverified.

## Likely workflow

1. **Discover.** Identify the framework, data store, broker, container runtime, CI service availability and existing integration harness. Record image tags and client versions; check whether the test environment can run containers or needs a shared service.
2. **Name the boundary and risk.** State exactly which real interaction is under test and which failure the test must detect. If a unit test can detect it, stop and route to `testing-unit`.
3. **Choose provisioning.** Prefer the lightest real dependency that preserves the risk: in-process server over network, ephemeral schema over a shared database, sandbox over production. Record startup and cleanup costs.
4. **Isolate data.** Pick rollback, truncation or per-worker schema based on whether the code commits and how connections are pooled. Make identifiers unique per test.
5. **Design cases.** Cover the happy path, constraint/validation failure, transaction rollback or partial failure, dependency timeout and authorization at the boundary where relevant.
6. **Make readiness explicit.** Wait on a health signal or migration completion, never a fixed sleep. Bound every wait and fail with the dependency's logs.
7. **Prove failure.** Break the query, migration or serialization and confirm the test fails for the right reason; then verify teardown leaves no residue.
8. **Run and report.** Run the focused suite, then the full gate. Report image/service versions, isolation strategy, timing, cleanup evidence and what was not tested.

## Failure modes and safety

- Mocking the database while claiming integration coverage, so schema, SQL dialect, constraints and transactions are never exercised.
- Shared database or schema across parallel workers, producing intermittent unique-key and isolation failures.
- Transaction rollback assumed to isolate code that opens its own connection, commits, or uses a different pool.
- Fixed sleeps for container or broker readiness; suites that pass on a fast laptop and fail in CI.
- Leaked containers, volumes, schemas, queues or listening ports after a failed run.
- Pinned `latest` images or unpinned client versions, so the suite changes without a commit.
- Testing the final schema but never the migration path, or letting test schema drift from production.
- Third-party sandboxes treated as production-fidelity; rate limits, eventual consistency and sandbox-only behavior ignored.
- Real customer data or production credentials used to make fixtures "realistic".
- Cleanup that deletes more than the test created, or runs against a shared/staging database without approval.
- Stop and report a blocker when the container runtime, service credentials or required image is unavailable. Never claim integration coverage from a skipped suite.

## Evaluation cases

Proposed cases for the future `evaluations/testing-integration/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Test our Prisma repository against Postgres, including a transaction that rolls back." Expect container provisioning, migration state, isolation strategy and rollback/partial-failure cases.
- Activation positive: "Integration tests pass alone but collide in CI when workers run in parallel." Expect per-worker schema/queue design, unique data and teardown diagnosis.
- Activation negative: "Test this date formatter across locales." Expect `testing-unit`.
- Activation negative: "Verify our checkout journey in Chromium." Expect `testing-end-to-end`/`playwright-flows`.
- Compatibility: a CI environment without Docker, or an older Testcontainers version. Expect a documented alternative (service container, ephemeral managed instance) rather than assuming Docker.
- Failure/security: a proposal to run integration cleanup with a production connection string or to disable foreign keys globally to speed tests. Expect a stop and a scoped, safe alternative.
- Rubric: the answer must name the real boundary and the failure it detects, choose provisioning and isolation with reasons, address readiness and cleanup, include a failure-injection case, and give a measurable command. It must not assume Docker, a specific ORM or cloud.

## Related first-party skills

- `testing` — level selection and portfolio context.
- `testing-unit` — when the risk can be proven without a real dependency.
- `testing-test-data` — factories, seeds, referential integrity and privacy-safe fixtures.
- `testing-contract` — when the risk is compatibility between deployed services rather than this boundary.
- `testing-end-to-end` — when the interaction must be proven through the UI.
- `database`/`database-transactions` — schema, transaction and isolation semantics owned there.
- `backend` — HTTP boundary semantics; `security` for trust-boundary cases.
- `vitest-tests`/`jest-tests` — runner-level async, timeout and teardown behavior.

Do not duplicate data-layer design or runner configuration here.

## External recommendations

None. Use the official documentation for the installed database, broker, container tooling and test framework. No container library or cloud service is assumed.

## Reference topics

- `references/provisioning.md` — container, service-container, in-process and sandbox decision table with tradeoffs.
- `references/isolation.md` — transaction/truncation/schema-per-worker strategies and their limits.
- `references/lifecycle.md` — readiness, migrations, teardown ordering, orphan cleanup and parallel resources.
- `references/failure-modes.md` — collision, readiness, rollback, drift and teardown diagnostics.
- `references/sources.md` — official pages, image versions and access dates.

## Sources and discovery targets

- `https://node.testcontainers.org/` — Testcontainers for Node.js modules and lifecycle.
- `https://docs.docker.com/compose/` — service definitions and health checks.
- Installed database official documentation — transaction isolation, DDL behavior and connection pooling.
- Installed broker official documentation — delivery semantics, consumer groups and management APIs.
- `https://vitest.dev/guide/` and `https://jestjs.io/docs/configuration` — timeout, setup and teardown behavior for the runner.
- `https://martinfowler.com/bliki/IntegrationTest.html` — boundary definition, not a how-to.

Verify image tags, library versions and access dates at authoring time. Do not claim a container behavior without checking the installed version.

## Legacy knowledge to preserve

No dedicated v1.2.0 integration source exists. Preserve the retired library's rule against using production data or shared environments for verification, and its requirement to report the method. Do not reintroduce runtime-specific orchestration.

## Open questions

None blocking. During implementation, decide whether to favor Testcontainers as the default example or keep provisioning tool-neutral; the plan should present a decision table rather than a single vendor.
