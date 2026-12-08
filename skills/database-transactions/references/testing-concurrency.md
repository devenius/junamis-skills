# Testing concurrency

## When to load this reference

Load when building or reviewing a test for an invariant under concurrent writers: stock, balance, bookings, uniqueness, retries or duplicate side effects. Load it before claiming a transaction design is proven.

A single-threaded test cannot prove isolation. It can prove that the happy path works, not that two writers cannot both pass a check.

## Test shape

A useful concurrency test has:

1. **A stated invariant** and the exact breaking interleaving.
2. **Two or more real sessions or connections**, not two calls on one session.
3. **A barrier** so both sessions reach the dangerous point before either proceeds.
4. **A deterministic outcome** to assert: one success and one conflict, or a specific final state.
5. **A failure injection** for serialization, deadlock or timeout.
6. **Assertions on retries and side effects**, not only the final row.
7. **Cleanup** that leaves no open transaction or held lock.

## Barrier harness

Pseudo-code; adapt to the driver and language.

```text
setup: stock = 1 for product P

session A                    session B
begin                        begin
read stock (= 1)             read stock (= 1)
barrier.wait()               barrier.wait()
update stock = stock - 1     update stock = stock - 1
commit                       commit

assert final stock >= 0
assert successes + conflicts = 2
assert no order exists without stock
```

Without the barrier, one session may finish before the other starts and the test proves nothing. With a conditional update, the expected result is one success and one zero-row conflict, not two successes.

## What to assert

| Assertion | Why |
|---|---|
| Final invariant holds | The business rule survived. |
| Exactly the expected number of commits | Proves the mechanism, not luck. |
| Losers received the expected conflict or retry | Confirms error classification. |
| Retry count is bounded | Catches retry storms. |
| No duplicate external effect | Idempotency works. |
| No session left in transaction | The harness releases locks. |
| Lock wait stayed within budget | The design does not stall the system. |

For a queue claim test, assert that each job is claimed once and that an empty claim is distinguishable from a lost job.

## Deterministic interleavings

Real thread scheduling is nondeterministic. Make the test deterministic where possible:

- barriers or latches at named points;
- explicit commit/rollback control;
- injected delay after a read, before a write;
- a test hook that forces a serialization failure or deadlock;
- separate connections with known isolation levels.

If the only tool is repeated random concurrency, run enough iterations to be meaningful and record the count. Do not call one passing run proof.

## Failure injection

| Failure | How to force it | Expected behavior |
|---|---|---|
| Serialization failure | Two serializable transactions with a read-write dependency | One aborts with `40001`; retry succeeds. |
| Deadlock | Two sessions lock rows in opposite order | One victim aborts; the other commits; retry is safe. |
| Lock timeout | Hold a lock longer than the configured timeout | Bounded error, no partial write. |
| Unique violation | Concurrent insert of the same key | One wins; the other gets a domain conflict. |
| Connection loss at commit | Proxy or test hook drops the connection | Unknown result is detected, not blindly retried. |
| Duplicate delivery | Run the consumer twice with the same key | Effect applied once. |

## Engine notes

- **PostgreSQL**: use separate connections; set isolation explicitly per transaction. `pg_sleep` can widen the window but makes tests slow and timing-dependent. Check `pg_locks` and `pg_stat_activity` after the test.
- **MySQL**: separate sessions; note that repeatable read and gap locks change which statement blocks. Inspect `SHOW ENGINE INNODB STATUS` after a forced deadlock.
- **SQLite**: use separate connections to the same file and `BEGIN IMMEDIATE` for writers. Expect `SQLITE_BUSY`/`SQLITE_BUSY_SNAPSHOT` rather than row-level blocking; set `busy_timeout`.
- **MongoDB**: transactions need a replica set; use the driver's `withTransaction` where available. Assert on labels and on the final document state.

## Test data and isolation

- Give each test its own tenant or key space; concurrent tests sharing rows produce false failures.
- Reset state between cases, including sequences and soft-deleted rows.
- Do not run destructive concurrency tests against shared staging or production.
- Control the clock where time-based rules matter; do not sleep for long periods.
- Record the engine, version, isolation level, connection count and retry policy with the result.

## Common mistakes

| Mistake | Consequence |
|---|---|
| Two calls on one connection | No concurrency; the test always passes. |
| No barrier | The race window is never entered. |
| Asserting only "no error" | Duplicate or lost writes go unnoticed. |
| Retrying in the test harness | Hides the behavior the production code must implement. |
| Ignoring side effects | A duplicate charge passes because the row count is right. |
| Leaving a transaction open | Later tests block or fail mysteriously. |
| Using sleeps as synchronization | Slow and flaky; use barriers or hooks. |

## Checklist

- [ ] The invariant and breaking interleaving are documented in the test.
- [ ] At least two real connections are used.
- [ ] A barrier or hook makes the race deterministic.
- [ ] The test fails on the old implementation and passes on the fix.
- [ ] Serialization failure, deadlock and unique conflict paths are exercised.
- [ ] Final state, retry count and side effects are asserted.
- [ ] No transaction or lock is left behind.
- [ ] Results record engine, version, isolation and concurrency.
- [ ] Unrun or flaky cases are reported, not claimed as passed.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
