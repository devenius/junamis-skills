# Retries

## When to load this reference

Load when classifying database errors, designing backoff, making a transaction idempotent, or handling an unknown commit outcome. Load it before adding a retry loop; an unclassified retry is usually a bug.

## Classify before retrying

| Class | Examples | Action |
|---|---|---|
| Serialization conflict | PostgreSQL `40001`; MySQL deadlock `1213`; SQLite busy snapshot | Retry the whole transaction from a fresh read. |
| Deadlock | PostgreSQL `40P01`; MySQL `1213` | Retry, and fix lock order if it recurs. |
| Lock wait timeout | MySQL `1205`; PostgreSQL lock timeout | Usually a capacity or contention signal; retry only if bounded and safe. |
| Transient infrastructure | Connection reset, failover, MongoDB `TransientTransactionError` | Retry with backoff if the operation is idempotent. |
| Unknown commit | Connection lost during commit; MongoDB `UnknownTransactionCommitResult` | Verify commit status, retry the commit, or use an idempotency key. |
| Permanent | Constraint violation, syntax error, authorization, validation | Do not retry; surface the error. |
| Unique violation | Duplicate key on insert | Resolve as a domain conflict or an idempotent duplicate. |

Never catch "all database errors" as retryable. A permanent error loop can amplify load and hide a correctness bug.

## Retry shape

```text
attempt = 0
deadline = now + total_budget
loop:
  try:
    BEGIN
    fresh read
    perform the whole unit of work
    COMMIT
    return success
  catch error:
    ROLLBACK
    if error is not retryable: raise
    attempt += 1
    if attempt > max_attempts or now > deadline: raise exhausted
    sleep(backoff(attempt) + random_jitter)
```

Rules:

- Retry the transaction, not a statement inside an aborted transaction.
- Re-read all state; discard objects loaded before the abort.
- Cap both attempts and total elapsed time.
- Add jitter to avoid synchronized retries.
- Surface the retry count and final error; do not silently swallow.
- Do not retry a partially applied batch from the start; use a checkpoint.

## Backoff

A common shape is exponential with a cap: base delay, doubled per attempt, plus random jitter, bounded by a maximum. Choose values from the workload and test them; there is no universal number. Under heavy contention, a longer jittered delay often succeeds sooner than immediate retries because it reduces the collision rate.

Watch retry rate as a metric. A rising rate means contention, a bad lock order, a hot row, or an isolation level that is too strict for the workload.

## Idempotency

A retry is safe only if repeating the effect is safe. Options:

| Mechanism | Use |
|---|---|
| Idempotency key | Store a unique key per request; a duplicate returns the prior result. |
| Unique business record | The database rejects the second insert; treat it as success or conflict. |
| Conditional update | `UPDATE ... WHERE status = 'pending'` affects zero rows on replay. |
| Outbox | Write the event in the same transaction; a relay delivers at least once. |
| Monotonic state transition | Only allow `pending -> paid`, never the reverse, so replay is harmless. |

An external provider may have its own idempotency key; use it. Do not rely on "it probably committed" after a timeout.

## Unknown commit outcome

If the connection drops while committing, the transaction may or may not have committed. Do not blindly retry a body with external effects. Instead:

1. Query for the idempotency key or the expected state.
2. If committed, return success without re-applying.
3. If not committed, retry the transaction.
4. If the state cannot be determined, return an explicit unknown result and alert.

MongoDB's `UnknownTransactionCommitResult` label is exactly this case: retry the commit, not the body. Verify driver behavior for the chosen version.

## Side effects and the outbox

Never send email, call a payment provider, publish to a broker or write a file inside the transaction and then rely on rollback. The external system does not roll back.

Use an outbox:

- insert the domain row and an outbox row in one local transaction;
- a relay reads unsent outbox rows and delivers them with at least-once semantics;
- the consumer deduplicates by event or idempotency key;
- monitor lag and failures.

`message-queues` owns the delivery design; this capability owns the local transaction that makes the outbox atomic.

## Upserts and unique races

"Check then insert" races: two transactions both see no row and both insert. Prefer:

- `INSERT ... ON CONFLICT ...` where supported;
- `INSERT ... ON DUPLICATE KEY UPDATE` in MySQL, with awareness of affected-row semantics;
- `INSERT OR IGNORE` in SQLite, with awareness that it ignores more than uniqueness in some cases;
- a plain insert plus unique-violation handling.

Always verify what the statement returns: inserted, updated, or no row. "No error" does not mean "inserted". Test the concurrent path with two sessions.

## Checklist

- [ ] Retryable and permanent errors are enumerated by code or class.
- [ ] The whole transaction is retried, with a fresh read.
- [ ] Attempts and elapsed time are capped; jitter is present.
- [ ] The body is idempotent, or a unique key prevents duplicates.
- [ ] Unknown commit is handled explicitly.
- [ ] Side effects are after commit or in an outbox.
- [ ] Retry rate and exhaustion are observable.
- [ ] The retry was exercised by a forced failure in a test.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
