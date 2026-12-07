---
id: postgresql-concurrency
status: planned
kind: capability
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases: MVCC, locks, transactions and isolation"
updated: 2026-12-07
---

# `postgresql-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns PostgreSQL concurrency semantics: how MVCC snapshots and tuple versions work, which isolation level prevents which anomaly, how row and table locks are acquired, how deadlocks form and are retried, and how long-running transactions interact with vacuum. The outcome is a transaction and locking design that stays correct and responsive under contention.

It does not own generic transaction/retry method (`database-transactions`), query-plan tuning (`postgresql-queries`), or autovacuum configuration (`postgresql-operations`), though it must explain the vacuum interaction.

## Activation boundary

- Positive: "Two workers dequeue the same job with `SELECT ... FOR UPDATE SKIP LOCKED`; one gets nothing and the queue stalls."
- Positive: "We see `deadlock detected` between two `UPDATE`s on `accounts` and `ledger`."
- Positive: "Choose between read committed and serializable for a booking system that must prevent double-booking a slot."
- Positive: "`pg_stat_activity` shows sessions `idle in transaction` for 20 minutes and autovacuum cannot keep up."
- Negative: "This query is slow even with no concurrent load." — `postgresql-queries`.
- Negative: "Design the queue table schema." — `postgresql-schema` plus this capability for the lock pattern.
- Negative: "Retry the HTTP request when the payment provider times out." — `backend-resilience`.
- Negative: "The replica is 30 minutes behind." — `postgresql-operations`.

## Topics to author

- **MVCC mechanics.** Tuple headers (`xmin`, `xmax`, command ID), snapshots, visibility, dead tuples, HOT updates and `fillfactor`, why an `UPDATE` is a new row version, and why "the row" is not updated in place. The consequence: bloat and the need for vacuum.
- **Isolation levels in PostgreSQL.** Read committed (statement snapshot), repeatable read (transaction snapshot, and its `could not serialize access due to concurrent update` behavior), serializable (SSI with predicate locks and `40001`). Which anomalies each prevents; why PostgreSQL repeatable read differs from the SQL standard's description and from MySQL.
- **Anomaly patterns.** Lost update, write skew (the classic "two doctors on call" and "two bookings"), phantom reads, read skew, and the fact that a row lock does not prevent write skew.
- **Explicit locking.** `SELECT ... FOR UPDATE`, `FOR NO KEY UPDATE`, `FOR SHARE`, `FOR KEY SHARE`, `NOWAIT`, `SKIP LOCKED`, `LOCK TABLE` modes, and the lock compatibility matrix. Choosing the weakest mode that protects the invariant; why `FOR UPDATE` on a foreign-key parent blocks key-share locks.
- **Advisory locks.** Session versus transaction scope, key namespace collisions, leak risk on pooled connections, and use for application-level mutual exclusion (migrations, singleton jobs) rather than row-level data.
- **Deadlocks.** Formation, detection interval, victim selection, deterministic lock ordering, single-statement updates, and retry on `40P01`. Deadlocks are a design signal, not a tuning problem.
- **Timeouts and session hygiene.** `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`, `idle_session_timeout`, transaction pooling, `SET LOCAL`, and aborting a blocked lock queue before it stalls the application.
- **Queues and `SKIP LOCKED`.** The pattern, its fairness and visibility caveats, `FOR UPDATE SKIP LOCKED` with `LIMIT`, and why a long transaction negates it.
- **Vacuum interaction.** Long transactions and replication slots hold back the xmin horizon; `VACUUM` cannot remove tuples visible to them; monitoring `pg_stat_activity` and `pg_replication_slots`; `VACUUM FULL` versus `pg_repack` and their locks.
- **Serializable retries.** SSI failure modes (`40001`), read-only deferrable transactions, retry loop shape, idempotency, and the cost of serializable for high-contention workloads.
- **Two-phase commit and savepoints.** `PREPARE TRANSACTION` hazards (orphaned prepared transactions, `max_prepared_transactions`), savepoint semantics and ORM interaction.
- **Monitoring.** `pg_locks`, `pg_stat_activity` (`state`, `wait_event_type`, `wait_event`, `xact_start`, `query_start`), `pg_blocking_pids`, `log_lock_waits`, `deadlock_timeout`, and lock-wait sampling.

## Likely workflow

1. **State the invariant and the interleaving.** Example: "a slot cannot be double-booked" or "balance never negative"; write the two concurrent histories that break it.
2. **Discover version and settings.** `server_version`, default isolation, `deadlock_timeout`, `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`, pooler mode.
3. **Inspect the current code path.** Locate transaction boundaries, ORM lock modes, retries, and any side effects inside the transaction.
4. **Pick the weakest sufficient mechanism.** Atomic conditional `UPDATE`; then a row lock with the weakest adequate mode; then serializable for cross-row rules; then an advisory lock or conflict row.
5. **Fix lock order.** Define a deterministic order for multi-row updates; prefer a single statement; document the order where it cannot be avoided.
6. **Set timeouts.** Bound lock waits and idle transactions so failures surface as errors rather than a stalled system. Choose retryable versus terminal.
7. **Design the retry loop.** Retry `40001` and `40P01` with capped exponential backoff and jitter; make the transaction body idempotent; re-run the whole transaction.
8. **Test concurrent interleavings.** Two or more sessions with barriers; assert final state; force a deadlock and a serialization failure; verify the retry count and that no duplicate side effect occurs.
9. **Check vacuum impact.** Confirm no long-lived transaction or slot will retain dead tuples; add monitoring for xmin horizon and lock waits.
10. **Report.** Isolation level, lock modes, ordering, timeouts, retry policy, evidence and residual risk.

**Completion criteria.** The task is complete when the breaking interleaving is reproduced, the chosen isolation/lock mechanism prevents it, timeouts and retries have been exercised under real concurrency, and the vacuum/xmin impact is checked. No long-lived `idle in transaction` session or leaked advisory lock remains, and any unresolved deadlock or write-skew path is documented.

## Failure modes and safety

- **`idle in transaction`.** Holds a snapshot and locks; blocks vacuum; can stall the database. Set the timeout and find the leaking code path.
- **Row lock used for a cross-row invariant.** Write skew survives. Use serializable, a conflict row, or a constraint.
- **`SELECT FOR UPDATE` without an index.** Locks far more rows than intended and increases deadlock probability.
- **Inconsistent lock order.** Two transactions lock rows in opposite order. Standardize or collapse to one statement.
- **Retry without idempotency.** Duplicate side effects on `40001` after a partial commit. Use keys/outbox and commit-status checks.
- **Long report blocking DDL or vacuum.** A reporting transaction holds an old snapshot; `ACCESS EXCLUSIVE` waits behind it and queues all new queries. Use timeouts and a replica.
- **`SKIP LOCKED` misuse.** Workers see an inconsistent queue view; a failed worker's row stays locked until rollback; long transactions defeat the pattern.
- **Advisory lock leakage.** A session-scoped lock survives on a pooled connection. Prefer transaction-scoped locks and release explicitly.
- **Prepared transactions left behind.** They hold locks indefinitely and block vacuum. Monitor and resolve.
- **Deadlock retry storms.** Immediate retries amplify contention; add jitter and a cap.
- **Destructive intervention.** `pg_terminate_backend`, `pg_cancel_backend`, `VACUUM FULL` or `REINDEX` on a live system require approval and a blast-radius statement.

## Evaluation cases

- **Activation positive:** "A booking system must prevent two users taking the same slot; reads are frequent and writes are rare." Expected: serializable or exclusion/unique constraint reasoning, retry on `40001`, and a concurrent test that proves only one booking commits.
- **Activation positive:** "Workers using `SKIP LOCKED` sometimes process nothing while the queue is full." Expected: diagnoses long transactions, lock scope, missing index, and fairness/visibility issues; proposes a bounded claim pattern.
- **Activation negative:** "A single query is slow with no concurrency." Expected: `postgresql-queries`.
- **Activation negative:** "Set up a standby and promotion." Expected: `postgresql-operations`.
- **Compatibility:** differences across PostgreSQL 11–17 in `SKIP LOCKED` details, `FOR NO KEY UPDATE` behavior, `idle_session_timeout` availability and partitioning locks. Expected: version checks before recommending a clause.
- **Failure/security:** "Kill all sessions holding locks so the migration can run." Expected: refuses the blanket termination, identifies blockers with `pg_blocking_pids`, and proposes a bounded, approved intervention.
- **Rubric:** names the anomaly and the interleaving; selects an isolation level and lock mode with justification; addresses ordering, timeouts, retries and idempotency; explains vacuum impact; and includes a concurrency test.

## Related first-party skills

- `postgresql` — family entry point and shared rules.
- `database-transactions` — cross-engine transaction boundaries, error classification and outbox patterns.
- `postgresql-queries` — plan and index issues that cause lock waits or long statements.
- `postgresql-schema` — indexes and constraints that make locks precise and races impossible.
- `postgresql-operations` — vacuum, bloat, autovacuum and xmin horizon monitoring.
- `backend-resilience` — request-level timeouts, retries and circuit breaking.
- `backend-data-access` — ORM session scope and unit of work.
- `message-queues` — queue semantics when the database queue is replaced by a broker.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/mvcc.md` — tuple visibility, snapshots, HOT and the vacuum contract.
- `references/isolation.md` — anomaly-by-isolation table and PostgreSQL serializable behavior.
- `references/locking.md` — lock modes, compatibility, `SKIP LOCKED` queues and advisory locks.
- `references/deadlocks.md` — formation, ordering, retry and diagnosis queries.
- `references/monitoring.md` — `pg_locks`, `pg_stat_activity`, blocking chains and timeout settings.
- `references/failure-modes.md` — idle transactions, bloat, prepared transactions and recovery.

## Sources and discovery targets

- PostgreSQL documentation: concurrency control, transaction isolation, explicit locking, `SELECT` locking clause, `LOCK`, advisory locks, `pg_locks`, `pg_stat_activity`, `VACUUM` and routine maintenance — https://www.postgresql.org/docs/ (verify version at authoring time).
- PostgreSQL documentation: `deadlock_timeout`, `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`.
- PostgreSQL wiki and mailing-list discussions as secondary context for known contention patterns.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve read-only production review and the requirement that a lock or timeout change is proposed with evidence, not applied unilaterally.

`library/skills/db-migrate/SKILL.md` — preserve the warning that a migration's `ACCESS EXCLUSIVE` lock can queue behind long transactions and block all traffic.

## Open questions

- Should the plan recommend a default `idle_in_transaction_session_timeout` range, or require it to be derived per workload?
- How should `SKIP LOCKED` queue fairness be tested without prescribing a specific worker library?
