# Savepoints and retries

## Savepoints

A savepoint marks a point inside a transaction that you can roll back to without discarding the whole transaction.

```sql
BEGIN;
INSERT INTO orders ...;
SAVEPOINT before_items;
INSERT INTO order_items ...;
-- something failed for this item, but keep the order
ROLLBACK TO SAVEPOINT before_items;
INSERT INTO order_items ...;   -- retry with corrected data
RELEASE SAVEPOINT before_items;
COMMIT;
```

Semantics:

- `ROLLBACK TO SAVEPOINT` undoes work after the savepoint but keeps the transaction open.
- `RELEASE SAVEPOINT` discards the savepoint (and any later ones); it does not commit.
- Savepoints nest; rolling back to an outer one discards inner ones.
- SQLite supports savepoints; MySQL and PostgreSQL do too. Names can be reused; rolling back to a name uses the most recent one.
- Savepoints are not free: many savepoints in a long transaction cost memory and can be slow in some engines.

Use savepoints for:
- partial failure inside a larger unit (one bad item should not discard the order);
- emulating nested transactions in application code;
- retry loops that must not restart the whole transaction when only one statement failed.

Do not use them as a substitute for a correct retry: if the transaction saw a stale snapshot, retrying one statement inside the same transaction may still be wrong. On serialization failure, the whole transaction must restart.

## Error classification

| Signal | Retry? | Notes |
|---|---|---|
| PostgreSQL `40001` serialization failure | Yes | Restart the whole transaction with a fresh read |
| PostgreSQL `40P01` deadlock detected | Yes | Fix lock order if recurring; jitter |
| PostgreSQL lock/statement timeout | Usually no | Treat as contention/capacity; retry only if safe and bounded |
| MySQL `1213` deadlock | Yes | Re-run transaction; inspect `SHOW ENGINE INNODB STATUS` |
| MySQL `1205` lock wait timeout | Usually no | Blind retry repeats the wait |
| SQLite `SQLITE_BUSY` / `SQLITE_BUSY_SNAPSHOT` | Sometimes | Backoff after the writer finishes; set `busy_timeout`; `BEGIN IMMEDIATE` for write-first |
| Unique violation | No | Resolve as a domain conflict or idempotent duplicate |
| Connection lost, commit unknown | Verify first | Idempotency key or commit-status check |

Never `catch (Exception) { retry(); }`. Classify by SQLSTATE or driver error code, and surface terminal errors.

## Retry contract

Define explicitly:

- **What is retried**: the whole transaction, from a fresh connection/session read, including the re-read of all inputs.
- **Which errors**: the retryable set above, by code.
- **How many**: a small cap (e.g. 3-5) and a total elapsed budget.
- **Backoff**: exponential with jitter (full jitter or decorrelated), so clients do not synchronize.
- **Idempotency**: a key or unique record so a retry that actually committed does not duplicate.
- **What the caller sees**: success, a typed conflict, or a terminal failure after the budget.
- **Logging**: attempt count, error code, latency; redact values.

```text
for attempt in 1..max:
    try:
        return with_transaction(work)   # fresh read inside
    except Retryable as e:              # 40001, 40P01, 1213, (BUSY with backoff)
        if attempt == max: raise
        sleep(backoff(attempt) + jitter())
```

## Idempotency

A retry is only safe if repeating the effect is harmless.

- **Unique key**: the natural key (or a request id) prevents a duplicate insert; handle the violation as "already done".
- **Idempotency record**: store the request id and outcome in the same transaction as the effect; a retry reads the stored outcome.
- **Outbox**: write the event in the same transaction; a separate worker delivers it at least once; the consumer deduplicates.
- **Conditional update**: `WHERE status = 'pending'` makes the second application a no-op.

There is no exactly-once delivery; there is at-most-once and at-least-once with idempotency.

## Unknown commit outcome

If the connection dies after `COMMIT` was sent, the client may not know whether it committed. Do not blindly retry.

1. Reconnect and check for the effect by idempotency key or unique record.
2. If present, treat as success.
3. If absent and the operation is idempotent, retry.
4. If absent and not idempotent, surface an "unknown" state for reconciliation; never double-apply.

## Testing retries

- Force a serialization failure with two concurrent sessions at serializable isolation and assert exactly one retries and both effects are correct.
- Force a deadlock by locking two rows in opposite order and assert the victim retries cleanly.
- Simulate a lost connection after commit (in a test harness) and assert no duplicate.
- Assert the retry cap and the terminal response.

Never claim a retry was tested unless the concurrent test actually ran.
