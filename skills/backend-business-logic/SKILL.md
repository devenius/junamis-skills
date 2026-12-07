---
name: backend-business-logic
description: "Use when a server use case must preserve a domain invariant under retries and concurrent writers: placing the transaction boundary, choosing optimistic or pessimistic concurrency, adding durable idempotency records and duplicate suppression, moving side effects to an outbox or post-commit step, or mapping domain failures to transport errors with tests for denied, duplicate and rollback paths."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend business logic

## Purpose and activation

Own the use-case layer between transport and storage. The deliverable is a service contract that states its invariant, commits once, survives a retry without duplicating effects, and returns a typed success or failure that the transport can map without reading database exceptions.

Activate when:

- a retry, timeout or redelivery can create a second order, charge, refund or audit entry;
- two concurrent requests read the same value and overwrite each other (lost update, oversell, double spend);
- a use case writes several rows or aggregates and the commit point is unclear;
- an external call, email, queue publish or webhook sits inside an open transaction;
- a controller or handler owns a check that a second caller can bypass;
- persistence exceptions, SQL text or provider errors reach the client;
- a denied, duplicate or partial-failure path has no test.

The task belongs here when the question is **what must always be true, where the use case commits, and what happens on retry**. It does not belong here when the question is the HTTP contract, the schema, isolation-level mechanics or instrumentation.

## When not to use

| Concern | Use instead |
|---|---|
| Resource modelling, status codes, pagination, error envelope design | `api-design-rest`; this skill supplies the domain result |
| Parsing headers, content negotiation and the transport-facing idempotency header | `backend-http-api`; this skill owns the durable record and duplicate decision |
| Syntactic validation, coercion, unknown-field rejection, body limits | `backend-validation`; this skill enforces domain invariants |
| Isolation levels, lock modes, deadlock detection and serialization-failure mechanics | `database-transactions` (planned) |
| Schema, constraints, keys, migrations and query tuning | `database`, `database-migrations`, `database-performance` (planned) |
| Repository shape, connection pooling, projections and ORM containment | `backend-data-access`; this skill decides the use-case boundary it must support |
| Authentication protocol, session handling and permission policy | `authentication-authorization` (planned), `security` |
| Job state machine, retries, dead-lettering and scheduled work | `backend-background-work`; this skill decides what must be persisted before dispatch |
| Timeout budgets, circuit breakers and ambiguous-write policy | `backend-resilience`; this skill exposes one recoverable outcome |

## Project discovery

Record evidence before changing a use case.

| Area | Evidence to collect |
|---|---|
| Use-case code | Handler/service/action, its inputs and outputs, and whether validation and authorization live inside or above it. |
| Invariants | The conditions that must never be false; where they are enforced today; the database constraints that back them. |
| Datastore | Engine and version, transaction manager or ORM version, isolation default, error codes exposed by the driver, statement and lock timeouts. |
| Writes | Every insert, update, delete and schema-visible side effect, plus the order in which they occur. |
| Concurrency | Version columns, conditional updates, row locks, unique constraints, retry loops, queue ordering. |
| Idempotency | Client key source, key scope, storage, fingerprint, expiry, replay response and concurrent-duplicate behavior. |
| Side effects | Email, payment, object storage, queue, webhook; which must be atomic with the write and which may be eventual. |
| Errors | Existing error types, transport mapping, correlation ID, redaction rules, retry classification. |
| Acceptance | The observable result: no oversell under N writers, one row per key, a rollback leaves no partial state. |

Version gates: verify the installed ORM's nested-transaction semantics, the driver's error mapping and the session isolation default; behavior differs by version and must be tested, not assumed. `Idempotency-Key` is an active IETF draft, not a published standard.

## Workflow

1. **Trace one use case end to end.** Read the caller, service, repository calls, transaction configuration and tests. Mark every write and every external effect with the line where it happens.
2. **State the invariant and the failure contract.** Write the condition that must never be false and the observable result when it cannot be met. Distinguish expected domain failure from infrastructure failure.
3. **Fix the commit point.** One use case owns one transaction. Reads and single-statement writes may not need one; multi-write invariants do. Do not open a transaction in a transport handler and then call an opaque service that opens another.
4. **Choose one concurrency mechanism.** Prefer a database-enforced guard (conditional update, version check, unique constraint) over a read-then-write check. Verify the guarantee instead of assuming it.
5. **Design idempotency where duplication is possible.** Define key scope, fingerprint, durable record, replay result, concurrent-duplicate response and expiry before writing the handler.
6. **Move non-transactional effects out.** Persist an outbox row in the same transaction and publish after commit; use compensation when a post-commit step cannot be retried safely.
7. **Keep layering honest.** Transport validates shape and maps results; the use case authorizes and enforces invariants; the repository persists. A second caller must not bypass the invariant.
8. **Implement the smallest change.** Reuse the project's transaction manager, error type and conventions. Do not introduce a second transaction abstraction or a new idempotency store without need.
9. **Prove the denied, duplicate, concurrent and rollback paths.** Run them against a disposable real database; record row counts and returned errors, not only a green suite.
10. **Report the boundary and the residual risk.** Name the transaction owner, the guarantee actually provided, the tests run and any race or downstream effect left unverified.

### Transaction boundary

| Situation | Boundary | Why |
|---|---|---|
| Create an order and its lines | One transaction, one owner | A partial order is invalid |
| Decrement stock and create an order | One transaction plus a conditional update or lock | The check and the write must not race |
| Update a row and append an audit event | One transaction | The trail must match the change |
| Write local state then call a provider | Local transaction, outbox, then post-commit dispatch | No database transaction spans the provider |
| Publish an event after commit | Outbox row in the transaction; relay outside | A crash between commit and publish must not lose the event |
| Batch backfill or import | Batched transactions with a checkpoint | One huge transaction holds locks and snapshots |

A use case is not automatically a transaction. The rule is "one invariant, one commit point"; if two writes can fail independently without violating the invariant, they may be separate.

### Concurrency control

| Mechanism | Use when | Cost and caveat |
|---|---|---|
| Conditional update | The new state can be expressed as `UPDATE ... WHERE current_state = expected` | Caller must handle zero rows as a conflict; works well for counters and status transitions |
| Optimistic version check | The client or use case read a row and must not overwrite a newer version | Requires a version column and a retry or conflict result; no lock is held while thinking |
| Pessimistic row lock | A short read-modify-write must be serialized and contention is bounded | Holds a lock until commit; a slow path blocks others and can exhaust the pool |
| Unique constraint or idempotency record | Duplicate creation is the risk, not lost update | The database decides the winner; translate the violation, do not pre-check only |
| Serializable transaction | The invariant spans several rows and a correct predicate is hard to express | Expect serialization failures; retry the whole transaction with a bound and jitter |
| Advisory or application lock | A coarse operation must not overlap across instances | Must be released on every path; prefer a row lock or a uniqueness guard |

Retry only recognized transient conflicts (serialization failure, deadlock, lock timeout where safe). Retry the whole unit of work, never a statement inside an aborted transaction. Do not retry validation, authorization, unique-key misuse or an unknown post-commit outcome.

### Idempotency record

| Decision | Safe default |
|---|---|
| Key source | Client-supplied opaque key for non-idempotent creates; server-generated operation ID for internal retries |
| Scope | Tenant or principal + operation + key, enforced by one unique constraint |
| Fingerprint | Hash the canonical request payload and store it; a different payload under the same key is a conflict |
| State | `in_progress`, `succeeded`, `failed`; never treat an in-progress row as a completed result |
| Replay | Return the stored status and response body for the same fingerprint |
| Concurrent duplicate | Return conflict while the first request is in progress, or make the caller wait with a bounded timeout |
| Expiry | Document and enforce a retention period; after expiry the same key is a new request |
| Storage | Durable table in the same database as the business write, not an in-memory cache |

The record must be written so that the business write and the idempotency state cannot diverge. Either commit both in one transaction or derive the replay result from the business row itself with a unique key.

### Side effects

| Effect | Placement | Recovery |
|---|---|---|
| Audit event that must match the change | Same transaction, same database | Roll back with the change |
| Domain event for another service | Outbox row in the transaction | Relay polls or tails the log and publishes at least once; consumers deduplicate |
| Email or notification | Post-commit job or queue | Retry with a job identity; do not promise delivery at commit time |
| Payment or third-party mutation | Provider idempotency key plus local intent record | Reconcile by provider status; never blind-retry an unknown outcome |
| File or object storage | Write before commit only if an orphan is acceptable, else store intent and clean up | Idempotent key per object; lifecycle cleanup |

## Correctness, security, performance and operability

### Correctness

- The invariant has one authoritative enforcement point. Database constraints back it up; controller checks are only fast feedback.
- The use case owns its transaction, and every participating write uses the same handle.
- A duplicate request either returns the original result or a defined conflict. It never performs the effect twice.
- A retry of an aborted transaction starts from a fresh read; do not reuse entities loaded before the abort.
- An outbox row commits with the state change or not at all. The relay is at-least-once, so consumers must deduplicate.

### Security

- Authorize inside the use case, not only in the route. A job, message consumer or second service can call it too.
- Derive owner, tenant, price, role and status transitions server-side; never trust them from the request body.
- Scope idempotency keys to the authenticated principal and operation, or one tenant can probe another's stored responses.
- Keep persistence and provider exception detail in server logs with a correlation ID; return a stable code and safe message.
- Do not include personal data, secrets or full provider payloads in an idempotency record or outbox row.

### Performance

- Keep transactions short. No network calls, file writes, sleeps or model calls inside an open transaction.
- Bound retry attempts, add jitter and cap total elapsed time; a retry storm turns a conflict into an outage.
- A pessimistic lock is a throughput decision. Measure wait time and pool occupancy before widening its scope.
- Outbox tables need an index on unpublished status and age, plus a bounded relay batch.
- Clean up expired idempotency records in batches; an unbounded table slows every key lookup.

### Operability

- Log use-case name, outcome, correlation ID, attempt number and safe identifiers. Never log request bodies or tokens.
- Emit counters for duplicates replayed, conflicts, retries, outbox lag and failed compensations.
- Set statement, lock and transaction timeouts so a stuck use case fails before it exhausts the pool.
- Version-dependent advice: transaction callback behavior, retryable error codes and isolation defaults differ by ORM, driver and engine. Record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Lost update or oversell | Two requests read the same stock and both succeed | Replace read-then-write with a conditional update, version check or lock; add a concurrent test |
| Duplicate side effect | Retry creates a second order, charge or email | Add a durable idempotency record and unique constraint; reconcile the duplicate before cleanup |
| Same key, different payload | A caller receives another request's result | Store a fingerprint and return a conflict; never replay a mismatched response |
| Transaction around a remote call | Locks held during provider latency, pool exhaustion, timeouts | Move the call outside the transaction; use outbox or compensation |
| Validation in the wrong layer | A job or second service bypasses the controller and violates the invariant | Move the check into the use case or domain object; keep transport validation as a copy |
| Error leakage | SQL, constraint names, stack traces or provider messages reach the client | Map to a small domain error set; log detail with a correlation ID |
| Blind retry after unknown commit | Duplicate write or inconsistent status | Stop; use the idempotency key or a status read to reconcile before retrying |
| Outbox relay publishes twice | Duplicate consumer effect | Make consumers idempotent by event ID; outbox guarantees at-least-once, not exactly-once |

Recovery order: stop the duplicate source, preserve evidence, determine whether the write committed, reconcile by key or status, then fix the boundary. Do not "catch the duplicate and continue": swallowing a uniqueness violation hides a lost invariant. A production repair needs a backup, a reviewed script and post-repair verification.

## Verification and completion criteria

- **Duplicate submit:** send the same key and payload twice; assert one business row, one idempotency record and an identical response. Send a different payload with the same key; assert conflict.
- **Concurrent duplicate:** fire both requests at once against a real database; assert one winner and a defined conflict or replay, not two effects.
- **Concurrent write:** run N writers against one hot row; assert the invariant holds and count successes and conflicts. Record the exact N and result.
- **Rollback:** force a failure after the first write; assert no partial state and no outbox row.
- **Denied path:** call the use case as an unauthenticated and a wrong-owner caller; assert refusal before any write.
- **Error contract:** assert each domain failure maps to one transport status and code, and that no driver text appears in the body.
- **Outbox:** crash or stop the relay after commit; assert the event remains pending and is delivered after restart without a second business effect.
- **Evidence:** record the engine and versions, commands, row counts and observations. Never claim a check passed unless it was run.

Complete when the invariant is stated and enforced in one place, the use case has one transaction owner, concurrency is guarded by a database-enforced mechanism, idempotency is durable and scoped, side effects are post-commit or outboxed, errors are typed and redacted, and the denied, duplicate, concurrent and rollback tests pass against a real database.

## Related first-party skills

Load only what the task needs. Planned cross-domain skills are marked `(planned)`; batch siblings are ready.

| Skill | Load when | Boundary |
|---|---|---|
| `backend-data-access` | The use case needs a repository, unit of work, projection or connection policy | Data access provides the mechanism; this skill sets the commit point |
| `database-transactions` (planned) | Isolation level, lock mode, deadlock or serialization-retry mechanics dominate | Transaction policy; this skill places the boundary |
| `database` | Engine, schema or persistence approach is still open | Family entry point |
| `database-migrations` | The invariant needs a constraint or schema change | Migrations own the change sequence |
| `backend-http-api` | The transport-facing idempotency header, status or retry signal is being designed | HTTP mechanics; this skill owns duplicate suppression |
| `backend-validation` | Input shape, coercion or mass-assignment risk is unresolved | Syntactic validation; this skill owns invariants |
| `backend-background-work` | Outbox relay, job retries or dead-letter handling must be built | Job contract and delivery |
| `backend-resilience` | Timeout, retry budget or ambiguous-write policy is the question | Resilience policy |
| `backend-testing` | The real-database, concurrency or fault test harness is missing | Test implementation |
| `api-design-rest` | The error contract or status mapping must match a public API | Contract design |
| `security` | Sensitive data, audit or abuse controls cross the use case | Security review |
| `observability` (planned) | Duplicate, retry and outbox signals need instrumentation | Telemetry |

## External recommendations

None. The workflow is first-party and uses the project's existing transaction manager, error types and idempotency storage. Provider idempotency documentation and outbox implementations may be consulted as implementation examples, but they are not bundled, not required, and do not replace the tests above.

## Sources

- PostgreSQL 19, *Transaction Isolation* and *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels* and *Deadlocks in InnoDB*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- RFC 9110, *HTTP Semantics*, June 2022, sections 9.2.2 and 15.5, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 9457, *Problem Details for HTTP APIs*, July 2023, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9457.html
- IETF HTTPAPI Working Group, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09, 2026-11-21 (active Internet-Draft; expires 2027-05-25), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- OWASP ASVS 5.0.0, published 2025-05-30, accessed 2026-12-07: https://owasp.org/www-project-application-security-verification-standard/
- OWASP API Security Top 10 2023, API6 and API10, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Chris Richardson, *Pattern: Transactional outbox*, accessed 2026-12-07: https://microservices.io/patterns/data/transactional-outbox.html
- Martin Fowler, *Unit of Work* (2003), accessed 2026-12-07: https://martinfowler.com/eaaCatalog/unitOfWork.html
- Stripe, *Idempotent requests*, accessed 2026-12-07: https://docs.stripe.com/api/idempotent_requests

## Reference map

| File | Load when |
|---|---|
| [Implementation patterns](references/implementation.md) | Designing the service contract, transaction boundary, concurrency guard, idempotency record, outbox and error map |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicates, lost updates, retry storms, outbox gaps, pool exhaustion and error leakage |
| [Sources and version notes](references/sources.md) | Confirming an isolation, idempotency or outbox claim against the installed engine and the cited edition |
