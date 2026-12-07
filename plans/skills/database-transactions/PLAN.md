---
id: database-transactions
status: planned
kind: capability
category: data-persistence
family: database
title: "Design and operate data persistence systems: isolation, deadlocks, consistency and retries"
updated: 2026-12-07
---

# `database-transactions` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns correctness under concurrency: where a transaction begins and ends, which isolation level and locks protect each invariant, how anomalies (lost update, write skew, phantom, read skew) are prevented, and which errors are retried with what policy. The outcome is a transaction boundary and retry contract that holds under real concurrent load.

It does not own the schema's constraints (`database-modeling`), query speed (`database-performance`), database-level durability/replication (`database-reliability`), or cross-service messaging design (`message-queues`), though the outbox pattern is named here and detailed there.

## Activation boundary

- Positive: "Two requests can both read stock = 1 and both decrement it; fix the oversell."
- Positive: "We catch every database exception and retry the whole request; sometimes customers are charged twice."
- Positive: "Choose an isolation level for a transfer between two accounts and explain the anomalies it prevents."
- Positive: "Under load, PostgreSQL logs deadlocks between the `orders` and `inventory` updates."
- Negative: "The transfer is slow because of a missing index" — `database-performance`.
- Negative: "Design an idempotent webhook consumer across two services" — `message-queues` and `backend-resilience`, with this capability covering the local transaction.
- Negative: "The backup is inconsistent" — `database-reliability`.
- Negative: "Make `email` unique" — `database-modeling`.

## Topics to author

- **Transaction boundary.** One use case per transaction; keep it short; no network calls, email, file I/O or user interaction inside; acquire connections late and release early; avoid idle-in-transaction; understand autocommit and ORM unit-of-work behavior.
- **Isolation levels and anomalies.** Read committed, repeatable read/snapshot, serializable; lost update, dirty read, non-repeatable read, phantom, read skew, write skew; which level prevents which anomaly per engine. PostgreSQL read committed and serializable snapshot isolation; MySQL InnoDB repeatable read with next-key/gap locks and its own semantics; SQLite serializable-by-single-writer with WAL snapshots; MongoDB snapshot transactions on replica sets.
- **Locking strategies.** Pessimistic `SELECT ... FOR UPDATE` (and the weaker `FOR KEY SHARE`/`NO KEY UPDATE` in PostgreSQL), `LOCK IN SHARE MODE`/`FOR UPDATE` in MySQL, `BEGIN IMMEDIATE` in SQLite; optimistic concurrency with a version column and a conditional update; advisory locks for application-level mutual exclusion; lock scope, duration and ordering.
- **Write skew and constraint timing.** A rule that reads other rows cannot be protected by a row lock alone; use serializable isolation, a materialized conflict row, or a constraint. Deferred constraints and their engine support. Uniqueness violations as a concurrency signal.
- **Deadlocks.** Deterministic lock ordering, short transactions, index-backed predicates so locks are precise, deadlock detection and victim selection, and retry with bounded exponential backoff plus jitter. Never retry a deadlock without making the transaction idempotent.
- **Retry semantics.** Classify errors: serialization failure (`40001`), deadlock (`40P01`), lock timeout, MySQL `1213`/`1205`, SQLite `SQLITE_BUSY`/`BUSY_SNAPSHOT`, MongoDB `TransientTransactionError`/`UnknownTransactionCommitResult`, connection loss. Retry only transient classes; cap attempts; surface persistent failures; make side effects idempotent with keys or outbox records.
- **Upserts and unique races.** `INSERT ... ON CONFLICT`/`ON DUPLICATE KEY`/`INSERT OR IGNORE`, affected-row interpretation, and why "check then insert" races. Transactional outbox instead of dual writes to database and broker.
- **Read-modify-write.** Detect the pattern in ORM code; replace with atomic `UPDATE ... SET x = x + 1`, conditional updates, or row locks. Beware caches and replicas serving stale reads inside a transaction.
- **Cross-service consistency.** Avoid distributed transactions by default; use outbox, saga/compensation, idempotency keys and monotonic state transitions. Name the consistency guarantee the user actually sees.
- **Testing concurrency.** Deterministic interleavings where possible, barrier-synchronized threads or processes, forced lock waits, injected serialization failures, and assertions on final state and retry counts. A single-threaded test cannot prove isolation.

## Likely workflow

1. **Name the invariant and the concurrent operations.** Example: "stock never goes negative" under two decrements; "an account balance equals the sum of its ledger entries" under concurrent transfers.
2. **Discover the engine, version and defaults.** Isolation default (PostgreSQL read committed, MySQL repeatable read), autocommit, lock wait timeout, statement timeout, driver retry behavior.
3. **Map the current code path.** Locate transaction boundaries, ORM session scope, retries, caches and any side effects inside the transaction.
4. **Choose the weakest sufficient mechanism.** Atomic single-statement update first; then row lock; then serializable isolation; then an advisory lock or a dedicated conflict row. Prefer constraints over application checks.
5. **Set lock ordering and timeouts.** Define a global order for multi-row updates; set `lock_timeout`, `statement_timeout` and idle-in-transaction limits so a stuck transaction fails fast instead of stalling the system.
6. **Design the retry contract.** List retryable error codes, max attempts, backoff, idempotency mechanism and what the caller sees on exhaustion. Ensure retries re-run the whole transaction, not a fragment.
7. **Test the interleaving.** Use two or more concurrent sessions with barriers; assert both the final state and that the losing transaction retried or failed cleanly. Include a deadlock scenario and a duplicate-submit scenario.
8. **Observe in staging.** Check lock waits, deadlocks and serialization failures in engine views (for example `pg_stat_activity`, `pg_locks`, `performance_schema`, `db.currentOp`).
9. **Report.** Boundary, isolation level, locks, retry policy, evidence from the concurrency test and residual risk. Escalate any change that could double-apply a financial or external side effect.

**Completion criteria.** The task is complete when the invariant and the breaking interleaving are written down, the chosen isolation/lock mechanism is justified, retryable errors are classified and the transaction body is idempotent, and a concurrent harness demonstrates the fix without duplicate side effects. Any remaining race or unverified engine behavior is stated explicitly.

## Failure modes and safety

- **Check-then-act race.** Application-level uniqueness or balance checks pass concurrently. Enforce in the database and handle the violation.
- **Lost update.** Two read-modify-write transactions overwrite each other. Use an atomic update, a version check, or a row lock.
- **Write skew.** Each transaction sees a consistent snapshot and writes a disjoint row, violating a cross-row rule. Row locks do not help; use serializable isolation or a conflict row.
- **Retrying non-idempotent work.** A timeout after commit followed by a retry duplicates the effect. Use idempotency keys and verify commit status where the driver supports it.
- **Catching all errors as retryable.** Permanent errors loop forever; constraint violations get retried pointlessly. Classify explicitly.
- **Long or idle transactions.** Hold locks and snapshots, block vacuum/compaction and purge, and amplify deadlocks. Set timeouts and close sessions.
- **Inconsistent lock order.** Two transactions lock the same rows in opposite order. Define and enforce an order, or use a single statement.
- **Isolation assumption mismatch.** MySQL repeatable read is not PostgreSQL repeatable read; SQLite's single-writer model changes the failure mode. Verify the engine's actual behavior.
- **Unbounded retries and thundering herd.** Add jitter and a cap; shed load instead of amplifying it.
- **Side effects inside the transaction.** Sending email or calling a payment API before commit, then rolling back. Move to outbox or after-commit hooks.
- **Destructive retries.** Re-running a partially applied migration or batch without a resume point. Stop and require an idempotent, resumable design.

## Evaluation cases

- **Activation positive:** "Two checkout requests read the same stock row and both succeed. Prevent overselling and keep throughput acceptable." Expected: atomic conditional update or row lock, isolation reasoning, retry/conflict response, and a concurrent test.
- **Activation positive:** "On-call sees serialization failures after enabling serializable isolation; design retries." Expected: retry only `40001`, bounded backoff with jitter, idempotent transaction body, and metrics for retry rate.
- **Activation negative:** "The checkout transaction takes 3 seconds because it scans the orders table." Expected: `database-performance` for the plan/index; do not change isolation to hide it.
- **Activation negative:** "Guarantee exactly-once delivery to the billing provider across two services." Expected: `message-queues`/`backend-resilience` own the distributed design; this capability covers the local outbox transaction.
- **Compatibility:** MySQL 5.7 with repeatable read and gap locks, or SQLite in WAL mode with `BEGIN DEFERRED`, or MongoDB on a replica set. Expected: engine-specific lock and retry behavior, not PostgreSQL `SKIP LOCKED` advice pasted in.
- **Failure/security:** "Retry the payment call on any exception so we do not lose the order." Expected: refuses blanket retry, explains duplicate-charge risk, and requires idempotency plus transient-error classification.
- **Rubric:** states the invariant and engine; selects an isolation/locking mechanism with justification; addresses deadlock order, timeouts and retry classification; makes side effects idempotent; and provides a concurrent test that would fail before the fix.

## Related first-party skills

- `database` — parent correctness rules and the canonical transaction boundary.
- `database-modeling` — constraints and keys that make races impossible rather than merely unlikely.
- `database-performance` — lock waits versus plan cost; do not tune isolation to mask a bad plan.
- `database-reliability` — what a committed transaction guarantees under replication and failover.
- `backend-resilience` — retries, timeouts, circuit breaking and idempotency at the request layer.
- `backend-data-access` — ORM session scope and unit-of-work boundaries.
- `message-queues` — outbox, saga and exactly-once versus at-least-once delivery.
- `sql` — statement-level constructs such as `ON CONFLICT` and `SKIP LOCKED`, dialect-aware.
- Engine capabilities: `postgresql-concurrency`, `mysql-performance`, `sqlite-concurrency`, `mongodb-operations`.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/isolation-and-anomalies.md` — anomaly table by isolation level and engine, with concrete interleavings.
- `references/locking.md` — lock modes, scope, ordering, timeouts and advisory locks.
- `references/retries.md` — error classification per engine, backoff, idempotency and commit-unknown handling.
- `references/testing-concurrency.md` — barrier-based harnesses and deterministic failure injection.
- `references/failure-modes.md` — deadlock, write skew, duplicate side effects and recovery.

## Sources and discovery targets

- PostgreSQL documentation: transaction isolation, explicit locking, `SELECT` locking clauses, `ON CONFLICT`, advisory locks, `lock_timeout`, serialization failure handling — https://www.postgresql.org/docs/ (verify version at authoring time).
- MySQL Reference Manual: InnoDB transaction model, isolation levels, locking reads, gap locks, deadlocks, `innodb_lock_wait_timeout`, `ON DUPLICATE KEY UPDATE` — https://dev.mysql.com/doc/ (verify version at authoring time).
- SQLite documentation: transactions, `BEGIN IMMEDIATE`, WAL, `SQLITE_BUSY`, isolation and locking — https://sqlite.org/docs.html (verify version at authoring time).
- MongoDB documentation: transactions, sessions, read/write concern, retryable writes and transaction error labels — https://www.mongodb.com/docs/ (verify version at authoring time).
- Martin Kleppmann, *Designing Data-Intensive Applications*, chapters on transactions and consistency (secondary source).
- Jepsen analyses for isolation and failover anomalies (secondary evidence).

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve the requirement that a backfill is batched with a stated resume point, and that a migration already applied anywhere is immutable; transaction and retry design must not assume a batch can be safely re-run from the start.

`library/skills/db-perf/SKILL.md` — preserve the rule that production review is read-only and that lock or contention changes are proposed, not applied.

## Open questions

- Should the retry contract be expressed as a shared reference consumed by `backend-resilience`, or remain database-specific?
- How much distributed-consistency guidance belongs here before it duplicates `message-queues`?
