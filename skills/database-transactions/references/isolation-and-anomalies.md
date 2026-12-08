# Isolation and anomalies

## When to load this reference

Load when choosing an isolation level, explaining why a row lock did not protect a rule, or interpreting a serialization failure. Load it before changing a session default or copying another engine's anomaly table.

## Anomalies in plain language

| Anomaly | History | Result |
|---|---|---|
| Dirty read | One transaction reads another's uncommitted write | Sees data that may disappear. |
| Nonrepeatable read | Same row read twice, another transaction commits between | Two different values. |
| Phantom | Same predicate read twice, another transaction inserts | A new row appears. |
| Read skew | Two reads see parts of different committed states | An inconsistent snapshot. |
| Lost update | Two transactions read, then each writes a derived value | One update disappears. |
| Write skew | Two transactions read a set, each writes a disjoint row | A cross-row rule is violated. |
| Serialization anomaly | Committed group has no equivalent serial order | A business invariant breaks. |

## Level by outcome

| Level | Dirty | Nonrepeatable | Phantom | Lost update | Write skew |
|---|---|---|---|---|---|
| Read committed | No | Yes | Yes | Yes | Yes |
| Repeatable read / snapshot | No | No | Usually no | Usually detected | Yes |
| Serializable | No | No | No | No | No |

This table is a teaching summary, not a portable contract. The engine's documented behavior governs.

## Engine differences that matter

### PostgreSQL

- Default is read committed: a new snapshot per statement, and an `UPDATE` re-evaluates its predicate on a concurrently updated row.
- Repeatable read is snapshot isolation. It prevents phantoms, and a concurrent update to a row read earlier raises `40001`.
- Serializable adds SSI predicate tracking. It can abort a transaction that would create a cycle; `40001` is expected under contention.
- A `READ ONLY` transaction can still participate in a dangerous structure, though it is often able to release predicate locks early.
- `SERIALIZABLE READ ONLY DEFERRABLE` waits for a safe snapshot; useful for reports, but it can wait.

### MySQL / InnoDB

- Default is repeatable read. Consistent nonlocking reads use a snapshot; locking reads use next-key locks.
- Next-key locking combines a record lock with the gap before it, preventing inserts into the gap for scanned ranges.
- Read committed disables gap locking for many searches; gap locks remain for foreign-key and duplicate-key checks.
- Deadlock detection aborts a victim with error `1213`; lock wait timeout is `1205` and is a timeout, not a serialization decision.
- There are no deferred constraint checks. A load that temporarily violates a foreign key must be ordered or checks disabled deliberately.

### SQLite

- One writer at a time. WAL lets readers use a snapshot while a writer proceeds, but writers serialize.
- `BEGIN DEFERRED` starts a read transaction on the first read and may fail to upgrade on the first write with `SQLITE_BUSY`.
- `BEGIN IMMEDIATE` acquires the write lock up front and is usually the right choice for read-modify-write.
- `SQLITE_BUSY_SNAPSHOT` means the snapshot can no longer be upgraded; retry the transaction.
- `busy_timeout` makes a connection wait rather than fail immediately, but it does not remove the single-writer limit.

### MongoDB

- Multi-document transactions provide snapshot isolation on a replica set or sharded cluster; standalone servers do not support them.
- Read concern and write concern are transaction-level choices; majority write concern affects durability, not isolation alone.
- Errors carry labels: `TransientTransactionError` means retry the transaction; `UnknownTransactionCommitResult` means retry the commit, not necessarily the body.
- A single-document update is atomic; design most invariants to fit one document before reaching for a transaction.

## Concrete interleavings

### Lost update

```text
T1: read balance = 100
T2: read balance = 100
T1: write balance = 90   -- withdraw 10
T2: write balance = 80   -- withdraw 20 from the stale 100
final: 80, but 70 was intended
```

Fix: `UPDATE accounts SET balance = balance - 10 WHERE id = ? AND balance >= 10`, or a version check, or a row lock. Under repeatable read, the second writer may receive a serialization failure instead.

### Write skew

```text
Rule: at least one doctor is on call.
T1: count(on_call) = 2; set doctor 1 off call
T2: count(on_call) = 2; set doctor 2 off call
final: 0 on call; both committed
```

A row lock on each doctor's row does not help: the transactions write different rows. Fixes: serializable isolation, a conflict row both transactions update, or a constraint that makes the state unrepresentable.

### Phantom

```text
T1: select count(*) from bookings where slot = 'A'  -- 0
T2: insert booking for slot 'A'; commit
T1: insert booking for slot 'A'                      -- relies on the earlier count
```

Fix: a unique or exclusion constraint on the slot, not a wider isolation level alone. The constraint is cheaper and precise.

## Serializable Snapshot Isolation

SSI tracks read/write dependencies and aborts when a cycle could not be serialized. It does not block up front; it detects at execution or commit.

Consequences:

- Retry the whole transaction from a fresh read.
- False positives are possible; retry rate is a design metric.
- Very large read sets or memory pressure can increase aborts.
- Encourage index scans; a sequential scan can take a relation-level predicate lock.
- Do not use serializable everywhere; use it where a constraint or single statement cannot express the rule.

## Constraints as concurrency control

| Rule | Mechanism |
|---|---|
| One active record per owner | Partial unique index |
| No duplicate booking for a slot | Unique or exclusion constraint |
| Balance cannot go negative | `CHECK` plus conditional update |
| No overlapping periods | Exclusion constraint or conflict row |
| Parent must exist | Foreign key, with the referencing column indexed |
| At least one on-call doctor | Hard to express; serialize or use a conflict row |

A deferrable constraint changes when the failure appears, not whether a concurrent conflict occurs. Prefer immediate constraints unless a multi-statement load genuinely needs deferral.

## Choosing a level

1. Can a constraint make the bad state unrepresentable? Use it; keep the weakest isolation.
2. Can one atomic statement preserve the invariant? Use it at read committed.
3. Does the rule span rows that different transactions write? Use serializable or a conflict row.
4. Is the workload read-mostly and long? Consider a deferrable read-only serializable transaction for reports.
5. Measure abort and retry rates before widening isolation to the whole application.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
