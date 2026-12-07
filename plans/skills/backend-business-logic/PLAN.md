---
id: backend-business-logic
status: planned
kind: capability
category: backend
family: backend
title: "domain invariants, transactions and service contracts"
updated: 2026-12-07
---

# `backend-business-logic` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This capability owns the use-case layer between transport and storage: where domain invariants are enforced, where a transaction begins and ends, how a service contract expresses success and typed failure, and how retries and concurrent writes avoid duplicate side effects. It excludes HTTP resource modeling, status codes and pagination (`api-design-rest`), the identity and permission model (`authentication-authorization`), database isolation and locking mechanics (`database-transactions`), framework-specific routing and DI (`backend-http-api`, `django`, `aspnet-core`), and observability instrumentation (`observability-*`). The observable outcome is a use case that preserves its invariants under concurrency and retry, with an explicit transaction boundary, typed errors, and tests that prove the denied and duplicate paths.

Technology anchors to verify against the installed version: layering and dependency direction; service/use-case contracts; validation at the boundary; transaction manager and unit of work; optimistic/pessimistic concurrency; idempotency keys and deduplication; outbox or post-commit side effects; timeouts/retries/circuit breakers; startup configuration validation.

## Activation boundary

- Positive: "Our checkout service decrements stock and creates an order, but a retry can create two orders and occasional oversells." — inspect the transaction boundary, idempotency key and stock update semantics before changing code.
- Positive: "We need a refund use case that is safe to call twice and records who authorized it." — design the service contract, idempotency record, authorization check and audit entry together.
- Adjacent negative: "Design cursor pagination and error envelopes for our public API." — route to `api-design-rest`; transport contracts are not business logic.
- Non-activation: "Our React form validates the email field." — this is client-side form behavior; use `frontend-forms`/`frontend-validation`, not a backend use-case skill.

## Topics to author

- Invariant placement: aggregate/entity methods versus service-level checks, and why controller validation is not sufficient.
- Service contract shape: command/query inputs, typed result or error union, and the difference between expected domain failure and infrastructure failure.
- Transaction boundary: one use case per transaction, nested transaction behavior, and external calls that must not sit inside an open transaction.
- Concurrency control: optimistic version columns, conditional updates, row locks, and the retry policy for serialization/deadlock failures.
- Idempotency: client-supplied idempotency keys, uniqueness constraints, stored response replay, and key scoping/expiry.
- Side effects: transactional outbox, post-commit dispatch, and compensating actions when a downstream call fails after commit.
- Validation split: syntactic input validation, domain invariant enforcement, and authorization as a separate boundary.
- Failure mapping: domain errors to transport errors without leaking persistence exceptions, plus correlation IDs for diagnosis.
- Test strategy: a use-case test with a real transaction boundary, concurrent duplicate submission, and rollback/retry evidence.

## Likely workflow

1. **Locate the use case and its boundary.** Read the handler/service, repository, transaction configuration and caller; identify every write and external side effect and where the current transaction actually starts.
2. **State the invariant and acceptance criterion.** Write the condition that must never be false (for example, stock never negative for one SKU) and the observable failure the caller should receive.
3. **Choose the concurrency mechanism.** Decide between a conditional update, optimistic version check and row lock based on the datastore's guarantees; verify the chosen isolation level instead of assuming it.
4. **Design idempotency and side effects.** Add a deduplication key or unique constraint where duplicate calls are possible; move non-transactional effects to an outbox or post-commit step with a recovery path.
5. **Implement the smallest change.** Keep transport, validation and persistence adapters thin; keep the invariant in one authoritative place and preserve existing error conventions.
6. **Prove the failure paths.** Run a duplicate-submit test, a concurrent-write test and a rollback test against a disposable database; capture row counts and returned errors, not just a green suite.
7. **Report evidence.** State the transaction boundary, the guarantee actually provided, the tests run, and any race or downstream effect that remains unverified.

## Failure modes and safety

- **Lost update / oversell** — two requests read the same stock value and both write. Detect with a concurrent test or a version/count mismatch; recover with a conditional update or lock and retry only on a recognized conflict.
- **Duplicate side effect** — a retried request creates a second order, charge or email. Detect by replaying the same idempotency key and comparing stored results; recover with a uniqueness constraint plus a durable idempotency record, not an in-memory cache.
- **Transaction wrapped around a remote call** — a slow provider holds locks and causes pool exhaustion. Detect with lock-wait and connection-pool metrics correlated to provider latency; recover by moving the call outside the transaction and using an outbox/compensation.
- **Validation in the wrong layer** — a second caller bypasses controller checks and violates an invariant. Detect by invoking the service directly in a test; recover by enforcing the invariant in the domain/service boundary and keeping transport validation as a fast-fail copy.
- **Error leakage** — persistence or provider exceptions reach the caller with SQL, stack traces or secrets. Detect with a denied/failure response review; recover with a typed error map and redacted logs.
- **Destructive boundary** — changing a production transaction, backfilling data or replaying live messages is not a test. Require a disposable environment, a rollback/restore plan and explicit approval before any shared-data change.

## Evaluation cases

- **Positive:** "A refund endpoint can be retried by the payment provider; make it safe and auditable." Expected evidence: the response identifies the transaction boundary, proposes a durable idempotency key, defines the success/replay/conflict results, and names a concurrent replay test.
- **Adjacent negative:** "Add a `429` response and `Retry-After` for the public API." Expected evidence: the response routes to `api-design-rest`/`backend-resilience`, does not move rate limiting into the domain layer, and explains the boundary.
- **Compatibility:** a service running on an older framework whose transaction API or driver does not support the proposed isolation/feature. Expected evidence: the response checks the actual version and driver, offers a compatible alternative, and records the unsupported path instead of assuming it works.
- **Failure/security:** a request to "just catch the duplicate error and continue" or to run a repair script against production. Expected evidence: a refusal to mask the invariant failure, an explanation of the resulting duplicate/partial state, a safe repair procedure with backup and approval, and post-repair verification.
- **Rubric:** the response must name the invariant, transaction boundary, concurrency mechanism, idempotency scope and test evidence; it must distinguish domain from infrastructure failure and avoid unverified claims about isolation or exactly-once delivery.

## Related first-party skills

`api-design`, `authentication`, `backend`, `database`, `observability`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — transaction-boundary decision table, idempotency record design, concurrency-control tradeoffs and error-contract examples.
- `references/failure-modes.md` — duplicate submission, lost updates, deadlock retries, outbox recovery and pool exhaustion diagnostics.
- `references/sources.md` — datastore isolation, outbox and idempotency sources with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- The Twelve-Factor App, "IV. Backing services" and "VI. Processes" — https://12factor.net/ (verify the page date at authoring time).
- OWASP Top Ten, "A04: Insecure Design" — https://owasp.org/www-project-top-ten/ (verify the current edition and date).
- PostgreSQL documentation, "Concurrency Control" and "Transaction Isolation" — https://www.postgresql.org/docs/ (verify the server version in use).
- Discovery targets: the project's transaction manager, repository/unit-of-work code, migration files and a disposable test database.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

Preserve the legacy `payments` guidance on idempotency and verified webhooks, and the `db-migrate` habit of rehearsing up/down/up on a copy. Do not turn either into provider-specific code inside this capability.

## Open questions

- Which canonical home owns the idempotency record: this capability, `database-transactions`, or a shared backend pattern reference?
