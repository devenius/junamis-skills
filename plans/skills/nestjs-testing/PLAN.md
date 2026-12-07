---
id: nestjs-testing
status: planned
kind: capability
category: backend
family: nestjs
title: "testing modules, mocks, integration and E2E"
updated: 2026-12-07
---

# `nestjs-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own test architecture for NestJS: `TestingModule` construction, provider overrides, unit tests for services/guards/pipes/interceptors, integration tests with real infrastructure, HTTP E2E tests per adapter, test database lifecycle, queue/scheduler fakes and global setup/teardown. This capability answers "what level of test proves this behavior, and how do we construct just enough of the Nest graph to run it?"

It does not own generic test strategy (`testing`), test-data design (`testing-test-data`), legacy regression testing (`testing-regression`) or load testing (`testing-load`). It owns the NestJS-specific mechanics and the common traps: tests that accidentally boot the full app, mocks that diverge from production, shared databases and open handles.

## Activation boundary

- Positive: "Write unit tests for a service with three injected dependencies and one request-scoped provider."
- Positive: "Our NestJS E2E tests pass with mocked repositories but the SQL migration fails in production."
- Positive: "Override a global guard in one test module without disabling it everywhere."
- Positive: "Test a gateway or queue consumer without a real broker in the unit suite, plus one real integration test."
- Negative: "Design the overall test pyramid for a monorepo" — `testing`/`testing-strategy`.
- Negative: "Seed deterministic test data across services" — `testing-test-data`.
- Negative: "Load-test this endpoint" — `testing-load`.

## Topics to author

- Discovery: test runner (Jest, Vitest, node:test), NestJS major, adapter, `test` scripts, global setup, coverage policy, CI services and existing test-module helpers.
- `Test.createTestingModule`: `providers`, `imports`, `controllers`, `overrideProvider`, `overrideGuard`, `overrideInterceptor`, `overridePipe`, `useValue`/`useClass`/`useFactory`; `compile()` versus `init()` and when to call `app.close()`.
- Unit-test boundaries: construct the service with fakes for repositories, clocks, IDs and external clients; test business behavior rather than call choreography. Avoid one giant test module for every unit.
- Request-scoped and transient providers: how overrides work, how request context is supplied, and why a request-scoped dependency changes the testing module.
- Guards, pipes, interceptors and filters: test them in isolation where possible, and integration-test their order and short-circuit behavior. A guard test that calls the method directly proves nothing about the framework chain.
- Controllers and HTTP: Supertest against a real Nest app, adapter differences (Express/Fastify), global prefix/versioning, `ValidationPipe`, exception filters and serialization. E2E must exercise the same bootstrap configuration as production.
- Real infrastructure: disposable databases/containers, migration-before-test, per-test transaction/rollback or schema isolation, broker containers, Redis, and cleanup that does not depend on test order.
- Test data: factories and fixtures, unique keys, time freezing, deterministic IDs, tenant isolation, and never using production data or credentials.
- Scheduled and background work: fake timers, run handlers directly, test retries and DLQ with a real or in-memory broker, and assert idempotency under duplicate delivery.
- WebSocket tests: a real client connection, handshake auth, room isolation and disconnect cleanup; do not test gateways only by calling methods.
- Contract and compatibility: DTO/schema snapshots, OpenAPI drift checks, message payload versions, and tests against supported client versions.
- Reliability: open handles, leaked timers, unclosed Nest apps, test flakiness, parallel database conflicts, coverage that rewards trivial assertions and suppressed failures.

## Likely workflow

1. **Discover the existing test topology.** Read test scripts, config, helpers, CI services and representative unit/integration/E2E tests. Record the runner, Nest major, adapter, database/broker availability and coverage policy.
2. **Map behavior to level.** Put pure decisions in unit tests, framework wiring and SQL/broker behavior in integration tests, and the public contract in a thin E2E path. Avoid duplicating the same assertion at every level.
3. **Construct the smallest module.** Provide only the dependencies under test, override external boundaries explicitly, and initialize only what the test needs. Close every app/module and clear fakes.
4. **Use real infrastructure where the risk is real.** Run migrations and queries against a disposable database, and test consumer/broker semantics against a real or faithful container. Mock only what cannot be exercised deterministically.
5. **Cover failure and security paths.** Include validation failure, unauthorized/forbidden, not-found, conflict, duplicate delivery, timeout and shutdown where relevant.
6. **Make it repeatable.** Isolate data, control time, avoid order dependence, run the narrow suite locally and the full suite in CI. Report exactly which commands and environments were exercised.

## Failure modes and safety

- A test module that imports the full `AppModule`, making unit tests slow and coupled to unrelated infrastructure.
- Mocking the repository while claiming to test SQL, constraints, migrations or transactions.
- Overriding a guard globally and accidentally disabling the security path in all tests.
- E2E tests that bootstrap a different pipe/filter configuration than production, hiding validation or error-shape bugs.
- Shared database state without cleanup or transaction isolation, causing order-dependent flakes.
- Tests run against production or shared staging data; secrets committed in test config.
- `app.close()` omitted, leaving open handles and hanging CI.
- Fake timers not restored, or scheduled work running in the background during unrelated tests.
- Assertions on internal method calls instead of observable behavior; tests that pass when the feature is broken.
- Swallowing errors or skipping tests to make the suite green.
- Gateway, queue and shutdown behavior only unit-tested, never exercised through the real lifecycle.
- Coverage thresholds treated as proof of correctness.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-testing/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Test a NestJS service that uses a request-scoped tenant provider and a repository." Expect a minimal testing module, explicit request context, a fake repository and a behavior assertion, with notes on scope.
- Activation positive: "Our E2E suite passes but production rejects valid DTOs." Expect comparison of bootstrap configuration, global pipes/filters, adapter and validation options, plus a failing test that reproduces the gap.
- Activation positive: "Test a queue consumer's retry and duplicate-delivery behavior." Expect a real or faithful broker integration, idempotency assertion and a terminal-failure/DLQ case.
- Activation negative: "Design a property-based test for a pricing function" — `testing-property` and `testing-unit`, with NestJS mechanics only if the function is injected.
- Activation negative: "Load-test the new endpoint to 5k RPS" — `testing-load`/`performance`.
- Compatibility: an older NestJS project using Jest with `ts-jest`, or a Fastify adapter. Expect version- and adapter-specific bootstrap and request injection.
- Failure/security: a test setup that points at a shared staging database, disables auth globally, or asserts only the happy path. Expect a stop and an isolated, security-negative test design.
- Rubric: the answer must choose a test level for the risk, show the minimal module and overrides, preserve production bootstrap behavior, isolate data/time, include a failure or security case, and name the exact command to run. No claim that tests passed unless they were run.

## Related first-party skills

- `nestjs` — family entry point and discovery.
- `nestjs-architecture` — provider/module graph and test seams.
- `nestjs-controllers` — DTO/pipe/serialization behavior to assert.
- `nestjs-security` — guard/filter/auth paths and the risk of global overrides.
- `nestjs-persistence` — real-database tests, migrations and transaction isolation.
- `nestjs-workers` — queue/scheduler lifecycle, retries and shutdown tests.
- `nestjs-realtime` — gateway client tests and connection lifecycle.
- `nestjs-deployment` — bootstrap parity and health/shutdown checks.
- `testing`/`testing-unit`/`testing-integration`/`testing-end-to-end` — strategy and level selection.
- `testing-test-data` — deterministic fixtures and isolation.
- `testing-contract` — API and message contract tests.
- `software-engineering-code-review` — judging whether tests prove the change.

Do not duplicate generic test theory; keep the NestJS module, adapter and lifecycle mechanics here.

## External recommendations

None required. The optional `nestjs-community` family recommendation is not a testing authority. Use the official NestJS testing documentation and the installed test runner's documentation.

## Reference topics

- `references/test-modules.md` — minimal module construction, overrides, scope and lifecycle.
- `references/e2e-and-infrastructure.md` — adapter-aware E2E, database/broker containers and cleanup.
- `references/failure-and-async-tests.md` — guards, retries, timers, gateways and shutdown.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/fundamentals/testing` — `TestingModule`, overrides and E2E setup. Verify the Nest major.
- `https://docs.nestjs.com/fundamentals/lifecycle-events` — shutdown hooks and app close behavior in tests.
- `https://docs.nestjs.com/techniques/validation` — production validation configuration that E2E must mirror.
- `https://docs.nestjs.com/websockets/gateways` — gateway lifecycle if realtime is in scope.
- `https://docs.nestjs.com/techniques/queues` — queue testing options for the installed integration.
- The installed test runner and HTTP assertion library documentation — record versions.
- `https://github.com/nestjs/nest` — release notes for testing utilities.

Do not present example test code as proof that a project's tests pass.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0): unit-test services with mocked repositories; E2E-test controllers with a test module; never run E2E against production and use a separate test database. Preserve these, but add the missing warnings: mocks do not prove SQL/migrations, E2E must mirror production bootstrap, and every app/module must be closed.

## Open questions

None blocking. During implementation, decide whether to include runner-specific examples for both Jest and Vitest or keep them as short adaptation notes. Avoid making one runner the default.
