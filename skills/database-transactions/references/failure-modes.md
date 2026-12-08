# Failure modes

## When to load this reference

Load when diagnosing deadlocks, write skew, duplicate side effects, long transactions or a retry loop that makes contention worse. Load it before intervening in a live database.

## Deadlocks

Symptom: the engine aborts one transaction with a deadlock error (`40P01` in PostgreSQL, `1213` in MySQL) and the other proceeds.

Cause: two transactions acquire locks in opposite order, or a range lock blocks an insert that the other transaction needs.

Diagnosis:

1. Read the deadlock detail in the engine log or status output.
2. Identify the statements and rows involved, not only the sessions.
3. Check whether the predicate was indexed; an unindexed scan widens the lock set.
4. Check whether a foreign-key check or trigger introduced an unexpected lock.

Recovery: fix the order or collapse the updates into one statement, then retry the victim with bounded backoff. If deadlocks are rare and the retry is safe, accepting them can be valid; document the rate and the cap.

## Write skew

Symptom: both transactions commit, but a rule that reads other rows is false.

Cause: each transaction sees a consistent snapshot and writes a disjoint row, so no row-level conflict occurs.

Examples: two doctors go off call; two withdrawals each check the total balance; two bookings each check capacity.

Fix:

- serializable isolation, with retry on `40001`;
- a conflict row both transactions update;
- a constraint that makes the state unrepresentable;
- an application-level lock only when the rule is genuinely global and the throughput cost is accepted.

A row lock on the rows being written does not help. Prove the fix with the interleaving in `testing-concurrency`.

## Duplicate side effects

Symptom: two charges, emails, events or orders after a retry or timeout.

Cause: an external call inside the transaction, a retry of non-idempotent work, or an unknown commit treated as failure.

Fix:

- move the effect to an outbox committed with the data;
- give every request an idempotency key and enforce it with a unique record;
- on an unknown commit, query the recorded outcome before retrying;
- make the consumer deduplicate by event key.

Never "retry on any exception so we do not lose the order". That trades a rare unknown for a duplicate charge.

## Long and idle transactions

Symptom: locks held, snapshots old, vacuum or purge lagging, DDL queued.

Cause: a transaction spans a network call, user think-time, a large report or a batch loop.

Fix:

- set `idle_in_transaction_session_timeout` and a transaction lifetime bound;
- move external calls out of the transaction;
- batch large work with commits and checkpoints;
- run reports on a replica or with a bounded statement timeout;
- find the leaked code path before raising limits.

On PostgreSQL, an old transaction or replication slot can hold back vacuum for the whole database. On MySQL, long transactions delay purge. On SQLite, an open write transaction blocks all other writers.

## Lock-wait cascade

Symptom: one blocked DDL or update causes a queue of waiting sessions; latency spikes even for unrelated queries.

Cause: a strong lock waits behind a long transaction, and later requests queue behind the waiter.

Fix: set `lock_timeout` so the DDL fails fast instead of blocking the queue; reschedule; cancel the specific waiter; only then consider the blocker. Preserve evidence first.

## Retry storms

Symptom: retries increase load, which increases conflicts, which increases retries.

Cause: immediate retries, no jitter, too many attempts, or retrying permanent errors.

Fix: classify errors, cap attempts and elapsed time, add jitter, shed load, and alert on retry rate. Fix the underlying hot row or lock order rather than tuning the loop.

## Isolation surprise after migration

Symptom: behavior changes after moving from PostgreSQL to MySQL, or after changing a default.

Cause: repeatable read means different things; gap locks, snapshot semantics and error codes differ.

Fix: re-read the target's documented behavior, re-run the concurrency test on that engine, and do not port a retry list without checking the codes.

## Forgotten transaction state

Symptom: a later request sees another request's settings, temporary table or advisory lock.

Cause: session-scoped state on a pooled connection.

Fix: use `SET LOCAL`, reset session state on release, avoid session-scoped advisory locks, and test through the pooler rather than a direct connection.

## Recovery order

1. Stop the harmful transaction or intervention.
2. Preserve logs, lock state and the failing statement.
3. Identify whether the cause is order, scope, isolation, retry or side effect.
4. Fix the smallest layer that restores the invariant.
5. Re-run the concurrent test and the failure injection.
6. Record residual risk and the owner.

## Stop list

Require approval and evidence before:

- terminating sessions or cancelling a migration;
- changing isolation for a whole application;
- disabling foreign keys or triggers for a load;
- raising lock or statement timeouts globally;
- re-running a partially applied batch from the start;
- retrying a payment or other external effect.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
