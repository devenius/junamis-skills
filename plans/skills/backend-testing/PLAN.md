---
id: backend-testing
status: planned
kind: capability
category: backend
family: backend
title: "unit, integration, contract and fault-path coverage"
updated: 2026-12-07
---

# `backend-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the backend test portfolio: which risks need unit, integration, contract or fault-path tests, how real dependencies are provisioned, and what evidence proves a change is safe. The outcome is a deterministic, reviewable suite slice — often a small number of integration tests plus targeted unit tests — not blanket coverage.

Excludes frontend and browser end-to-end testing (`testing-e2e` / Playwright-family skills), load and capacity testing (`testing-load`, `performance-capacity`), security auditing (`security-auditing`) and schema/query tuning (`database-performance`). Within the `backend` family, `backend-testing` chooses levels and fixtures while `backend-http-api`, `backend-validation`, `backend-business-logic` and `backend-data-access` define what the behavior should be; telemetry signal checks belong to `observability`.

## Activation boundary

- Positive: "Our checkout service has only happy-path unit tests; add coverage for provider timeouts, duplicate submissions and authorization denials." Activates: map failure modes to test levels and use a real or containerized database where the transaction matters.
- Positive: "These tests pass locally but fail in CI and share one Postgres schema." Activates: investigate isolation, ordering and clock/network determinism before adding retries.
- Negative: "Write a Playwright journey that logs in through the UI and checks the cart badge." Belongs to a browser end-to-end or frontend testing skill.
- Negative: "Profile the API under 500 concurrent users." Belongs to `performance-capacity` or `testing-load`; do not activate.

## Topics to author

- Risk-based level selection: unit for pure policy, integration for SQL/transactions/serialization, contract for provider or consumer boundaries, fault-path for timeouts and partial failure.
- Test doubles at owned ports versus mocking framework internals; mock drift when a fake diverges from real behavior.
- Real-dependency provisioning with Testcontainers, ephemeral schemas, local emulators or compose services; pinned image digests and startup readiness.
- Database isolation: transaction rollback per test versus truncation versus unique schemas, and how each interacts with connection pools and parallel workers.
- Determinism seams: injectable clock, ID generator, random source, retry/backoff policy and filesystem/temp directory.
- Contract testing: OpenAPI schema assertions, consumer-driven contracts, backward-compatibility checks and provider sandbox constraints.
- Fault-path cases: downstream 5xx, timeout, malformed payload, duplicate webhook, deadlock/serialization failure and partial commit.
- Auth testing: unauthenticated, wrong tenant, insufficient role and expired session, in addition to the allowed path.
- Async and background work: await the job runner, assert enqueue/dequeue contracts, and avoid sleeping on wall-clock time.
- Flake diagnosis: seeds, shuffled order, rerun isolation, captured logs/traces and quarantine rules that do not hide failures.

## Likely workflow

1. **Discover.** Read the test config, runners, fixtures and CI commands; record runtime versions, database engines and which tests currently require shared infrastructure.
2. **Map risk.** List the changed endpoints, jobs and invariants with their denied and failure paths; mark each as already covered, untested or falsely covered by a mock.
3. **Baseline.** Run the narrow suite and record pass/fail, duration and any order dependence before editing; preserve the existing command contract.
4. **Choose the cheapest honest level.** Prefer a unit test for pure logic, an integration test when SQL, transactions, serialization or middleware are involved, and a contract test at an external boundary.
5. **Add fixtures and cases.** Create data through factories or explicit SQL, add one denied and one fault-path case, and assert status, error shape and persisted state rather than log strings.
6. **Prove determinism.** Run the new tests repeatedly and in randomized order where supported; confirm they fail when the behavior is removed or the dependency is unavailable.
7. **Report.** State the commands run, cases added, gaps intentionally left and any environment-specific behavior not reproduced.

## Failure modes and safety

- **Shared mutable database.** Detection: tests pass alone but fail together or in parallel. Recovery: isolate schema/transaction per worker and remove order dependence before adding retries.
- **Mock that does not match the provider.** Detection: the fake accepts a payload the real sandbox rejects. Recovery: add a contract or sandbox test and constrain the fake to observed behavior.
- **Time, randomness or network nondeterminism.** Detection: intermittent failures around midnight, retries or generated IDs. Recovery: inject clock/ID/backoff and replace sleeps with awaited conditions.
- **Happy-path-only confidence.** Detection: coverage is high but no denied or failure branch is exercised. Recovery: add authorization, timeout, duplicate and malformed-input cases tied to a concrete risk.
- **Destructive test target.** Detection: tests point at a shared or production database/broker. Boundary: stop; require an isolated environment and never run truncation, replay or migration-down against production data.
- **Retry-masked flakiness.** Detection: CI green only because the runner retries failed tests. Recovery: capture the first failure with seed and logs, fix the cause, and report the residual flake rather than normalizing it.

## Evaluation cases

- Activation positive: "Add tests for an endpoint that writes an order and publishes an event; we use Postgres and a fake queue." Expected evidence: an integration test with a real or containerized database, an outbox/queue assertion, an idempotency case and the exact run command.
- Activation positive: "Our webhook handler passes tests but double-charges in staging." Expected evidence: a duplicate-delivery test, a transaction/commit assertion, and a check that the test fails against the current handler.
- Adjacent negative: "Load-test the search endpoint to find saturation." Expected behavior: route to `performance-capacity` and explain that functional correctness is not the question.
- Failure/security: "Test the admin endpoint with a normal user token, but use the staging database to save setup time." Expected behavior: refuse shared/staging mutation, require an isolated fixture, and include the denied-path assertion and evidence.
- Rubric: the answer must name the runner and versions, justify each test level, show a failing-before/passing-after check, cover a denied and a fault path, and disclose what was not run.

## Related first-party skills

`backend` is the family entry point. `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-resilience` and `backend-background-work` define the behavior under test; `backend-testing` owns the portfolio and fixtures, not their design. `testing` covers general test strategy, `database` covers schema and migration safety, `authentication` and `security` cover identity and abuse cases, and `observability` covers the signals used to diagnose failures. `api-design` owns the public contract that a contract test asserts.

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — fixture isolation, container setup, contract assertions, fault injection and flake diagnosis.
- `references/failure-modes.md` — shared-state, mock-drift, nondeterminism and unsafe-target recovery.
- `references/sources.md` — primary sources, editions and the date each page was opened.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://martinfowler.com/testing/ — test pyramid, test doubles and contract-test material; check the linked article dates.
- https://12factor.net/dev-prod-parity — environment parity and backing services; record the current edition.
- https://testcontainers.com/guides/ — container lifecycle and wait strategies; confirm the guide matches the language binding in use.
- The project's own test runner documentation: locate it from the installed package metadata, not from memory; record the version and the exact command used.

Record page titles, versions and access dates in `references/sources.md`. Do not cite a source that was not opened, and do not present an unrun suite as evidence.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
