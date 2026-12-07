# Business-logic failure modes

## When to load this reference

Load when a use case has already failed or is suspected: a retry created a duplicate, two writers overwrote each other, the outbox is lagging, retries are storming, a transaction is holding locks, or a client received database detail. Load it before changing production data; containment comes first.

## 1. Triage

Establish five facts before editing code:

1. **Use case and boundary** — which service owns the transaction, and which writes participate.
2. **Whether the effect committed** — compare the business row, the idempotency record and the provider/queue state.
3. **Caller path** — HTTP handler, job, message consumer, CLI or another service; a second caller may bypass the guard you are looking at.
4. **Concurrency** — single retry, concurrent duplicate, hot-row contention or a retry storm.
5. **Containment need** — money, inventory, personal data or audit integrity is at risk.

Do not paste tokens, full request bodies or personal data into a ticket. Preserve correlation IDs and row identifiers.

## 2. Duplicate effects

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Two orders from one submit | Client retried after a timeout; no durable key | Cancel/merge the duplicate with a recorded reason; refund or reconcile | Unique idempotency record plus fingerprint |
| Two charges | Blind retry of an unknown provider outcome | Reconcile by provider idempotency key; refund one | Local intent row and provider key |
| Two emails | Post-commit send retried without an ID | Check delivery log; accept one duplicate if harmless | Notification ID and a sent table |
| Duplicate audit rows | Retry reran the transaction after a partial failure | Identify by correlation ID and deduplicate if policy allows | One transaction for state and audit |
| Same key returns wrong result | Key reused with a different payload; no fingerprint | Return a conflict; audit both requests | Store and compare a canonical request hash |
| Duplicate consumer effect | Outbox delivers at least once | Deduplicate by event ID; replay idempotently | Consumer inbox table |

Never "catch the unique violation and continue" as a fix. That converts a visible duplicate into a silent lost update. Decide which request wins, record why, and repair the other side explicitly.

## 3. Lost updates and oversell

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Stock goes negative | Read-then-write with no guard | Stop sales for the SKU; reconcile counts; compensate orders | Conditional `UPDATE ... WHERE available >= n` or lock |
| Two edits overwrite | Last write wins with no version | Restore from history/audit; notify owners | Version column plus `If-Match` or conflict result |
| Double spend | Balance checked before a separate write | Freeze account; reconcile ledger; reverse | Atomic debit with a balance guard |
| Lost counter increment | Read-modify-write in application code | Recompute from the ledger | `SET n = n + 1` or atomic upsert |
| Phantom duplicate key | Check passed, concurrent insert won | Merge duplicates; enforce uniqueness | Unique constraint, not application pre-check |

A concurrency test must run against the real engine with enough writers to force the race. A mocked repository cannot prove a database guarantee.

## 4. Deadlocks, serialization failures and retry storms

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Occasional `40001` / deadlock | Expected under Serializable or multi-row updates | Retry the whole transaction with jitter | Bound attempts; order writes consistently |
| Retry latency grows | Retries nested around each statement or no backoff | Stop the loop; shed load; check pool | One retry loop around the unit of work |
| Duplicate after retry | Retry of an operation that already committed | Reconcile by key/status | Idempotency record; do not retry unknown outcomes |
| Pool exhausted during conflicts | Locks held while retrying or calling remote services | Reduce concurrency; shorten transactions | No remote I/O in transaction; lock timeout |
| Retry of terminal error | Validation or auth error classified as transient | Stop retrying immediately | Classify by stable code; retry only known conflicts |

PostgreSQL documents retry of the whole transaction for serialization failures; MySQL/InnoDB documents deadlock detection and rollback of one transaction. Both are normal under contention. Retrying a partial callback or a statement inside an aborted transaction is not safe.

## 5. Transaction and side-effect failures

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Locks held during provider latency | Remote call inside transaction | Let it time out; reduce pool pressure; move call out | Outbox or post-commit dispatch |
| Event published but write rolled back | Publish inside transaction without outbox | Consumers may see a phantom event; compensate | Outbox row in the same transaction |
| Write committed but event lost | Publish after commit with no durable record | Backfill from state and replay | Outbox plus relay checkpoint |
| Partial graph after failure | Two writes committed separately | Repair missing rows with an idempotent script | One unit of work |
| Outbox lag grows | Relay stopped, stuck row or poison message | Restart; inspect row; dead-letter after bound | Lag alert, ordered relay, dead-letter |
| Duplicate event after relay crash | Publish succeeded, mark failed | Consumer deduplication | At-least-once contract and inbox |

The outbox does not provide exactly-once delivery. It provides atomic local state plus a durable intent. Say "at least once" and prove the consumer is idempotent.

## 6. Validation, authorization and error leakage

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Invariant violated by a job | Check lived only in the controller | Disable the path; repair; move check into use case | Shared use-case guard plus database constraint |
| Owner can act on another tenant | Principal trusted from input | Contain, audit access, notify | Resolve principal inside the use case; scope query |
| Client sees SQL or stack | Repository exception escaped | Rotate any exposed secret; fix mapping | Typed domain errors; redacted logs |
| Status code lies | `200` with `{ error }` or `500` for validation | Correct the contract; version if clients depend on it | Explicit result-to-status matrix |
| Idempotency key probes another tenant | Key scope is global | Invalidate leaked responses; audit | Scope key by principal and operation |
| Retry after a denied call | Denial classified as transient | Stop client retry loop | Non-retryable authorization result |

Error mapping is not cosmetic. A wrong retry classification can duplicate a charge or turn an authorization failure into a retry storm.

## 7. Production repair rules

- Reproduce on a disposable copy with production-like data before touching shared data.
- Write a reviewed, idempotent repair script with a dry run, a bounded target set and a checkpoint.
- Take or verify a backup and state the restore path. A down migration is not a data restore.
- Record who approved the repair, what rows are in scope and the expected counts.
- Verify after repair: row counts, invariant query, sampled records and the duplicate/denied tests.
- If the repair cannot be made idempotent, stop and report `blocked` with the exact state and risk.

## 8. Reporting

Report: the invariant, transaction owner, observed state before and after, whether the effect committed, the tests run, the repair performed, and anything still unverified. Do not claim an isolation guarantee or exactly-once behavior that was not demonstrated.

## Sources

- PostgreSQL 19, *Transaction Isolation* (serialization failure and retry), accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *Deadlocks in InnoDB* and *Transaction Isolation Levels*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html
- RFC 9110, *HTTP Semantics*, June 2022, sections 9.2.2 and 15.5, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- IETF HTTPAPI Working Group, *The Idempotency-Key HTTP Header Field*, draft-09, 2026-11-21 (active Internet-Draft), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- OWASP API Security Top 10 2023, API1 and API6, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Chris Richardson, *Pattern: Transactional outbox*, accessed 2026-12-07: https://microservices.io/patterns/data/transactional-outbox.html
- Stripe, *Idempotent requests*, accessed 2026-12-07: https://docs.stripe.com/api/idempotent_requests
