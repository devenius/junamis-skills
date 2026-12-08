# Failure modes: SQL transactions

## Anomalies

**Lost update.**
Symptom: a counter or balance is lower than the sum of the updates.
Cause: read-modify-write without a lock or version check, under read committed or repeatable read.
Diagnose: two sessions read the same value; both write.
Fix: atomic `SET x = x + 1`, a `WHERE version = :v` conditional update, or `SELECT ... FOR UPDATE`.

**Write skew.**
Symptom: each transaction looks valid, but the combined state violates a cross-row rule (two doctors off call, balance still positive per row but negative in sum).
Cause: snapshot isolation does not detect disjoint writes based on overlapping reads.
Diagnose: write the two histories; both read the same set, each writes a different row.
Fix: serializable (with retry), a materialized conflict row locked with `FOR UPDATE`, or a constraint that encodes the invariant.

**Phantom-driven decision.**
Symptom: a new row appears between a check and an act.
Cause: predicate read without a lock, at a level that allows phantoms.
Fix: serializable, or lock the predicate's range/conflict row, or a unique constraint.

## Contention

**Deadlock.**
Symptom: `40P01` (PostgreSQL) or `1213` (MySQL).
Cause: inconsistent lock order or multi-statement cycles.
Diagnose: engine deadlock log; identify the two statements and rows.
Fix: one global lock order, or one statement, then retry.

**Lock wait timeout.**
Symptom: `LOCK WAIT TIMEOUT` / `1205` / `lock_timeout` error.
Cause: a long holder, an unindexed locking predicate, or a hot row.
Fix: shorten the holder, index the predicate, reduce scope; do not just raise the timeout.

**Idle in transaction.**
Symptom: locks held by a session doing nothing (waiting on a client or network).
Cause: transaction opened around application think-time or an external call.
Fix: shorten the boundary; set `idle_in_transaction_session_timeout`.

**Queue stampede.**
Symptom: many workers wait on the same job rows.
Cause: `FOR UPDATE` without `SKIP LOCKED`.
Fix: `FOR UPDATE SKIP LOCKED LIMIT n` where supported, or a claim-by-update with a status guard.

## Retry and idempotency

**Duplicate effect.**
Symptom: two orders, charges or emails after a timeout.
Cause: retry of a non-idempotent operation, or retry after an unknown commit.
Fix: idempotency key/unique record, outbox, verify commit status.

**Retry storm.**
Symptom: contention worsens as clients retry.
Cause: unbounded or synchronized retries.
Fix: cap attempts and elapsed time, exponential backoff with jitter, load shedding.

**Retrying permanent errors.**
Symptom: an endless loop on a constraint or validation error.
Fix: classify by code; surface terminal errors.

**Stale retry.**
Symptom: the retried transaction still acts on old data.
Cause: reusing objects read before the abort.
Fix: restart with a fresh read inside the new transaction.

## Isolation mismatches

**Porting assumptions.**
Symptom: code correct on PostgreSQL fails on MySQL or SQLite.
Cause: different defaults and implementations (MySQL RR with next-key locks; SQLite single writer; PostgreSQL RR = snapshot).
Fix: read the target's documented semantics; test on it; do not copy one engine's table.

**Serializable surprise.**
Symptom: frequent `40001` under load.
Cause: SSI detects conflicts; no retry or too much contention.
Fix: add retry, shorten transactions, reduce the read/write set, or use a targeted lock instead.

## Recovery procedure

1. Stop the harmful work; do not kill sessions as a first move.
2. Capture evidence: statements, lock graph, deadlock log, isolation, retry logs.
3. Identify the invariant and the breaking interleaving.
4. Contain: rollback your transaction, fix lock order, add a constraint.
5. Re-test with a concurrent harness that fails before and passes after.
6. State what remains unverified.
