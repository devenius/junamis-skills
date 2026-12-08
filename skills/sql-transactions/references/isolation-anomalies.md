# Isolation levels and anomalies

## ACID

| Property | Meaning | What breaks it |
|---|---|---|
| Atomicity | All or nothing | Partial commit after an error; retry that re-applies half |
| Consistency | Constraints and invariants hold across commit | Application-level rules not enforced by the DB |
| Isolation | Concurrent transactions do not interfere incorrectly | Choosing too weak a level for the invariant |
| Durability | Committed data survives a crash | `synchronous_commit` off, replication without acknowledgment |

Atomicity and durability are mostly the engine's job; isolation and the *application* notion of consistency are where bugs live.

## Isolation phenomena

- **Dirty read**: reading uncommitted data from another transaction.
- **Non-repeatable read**: re-reading a row and finding it changed (another transaction committed).
- **Phantom read**: re-running a predicate and finding new/deleted rows.
- **Serialization anomaly** (Berenson/Adya): the committed result is not equivalent to any serial order.

The SQL standard defines four levels by which phenomena must not occur. The serialization anomaly column is the later Berenson/Adya formulation (used by PostgreSQL), not part of the original standard table:

| Level | Dirty read | Non-repeatable | Phantom | Serialization anomaly |
|---|---|---|---|---|
| Read uncommitted | Allowed | Possible | Possible | Possible |
| Read committed | Not possible | Possible | Possible | Possible |
| Repeatable read | Not possible | Not possible | Allowed | Possible |
| Serializable | Not possible | Not possible | Not possible | Not possible |

This is a *minimum*. Engines may be stronger, and they often are.

## Modern anomalies beyond the standard table

The standard table is incomplete; the anomalies that actually bite are often these:

- **Lost update**: two transactions read the same value and both write, one overwrites the other.
- **Write skew**: two transactions read overlapping data, each writes a different row, and the combined result violates a cross-row invariant (e.g. two doctors both on call go off call, leaving zero).
- **Read skew**: a transaction sees inconsistent snapshots across statements.
- **Phantom write / predicate anomaly**: a new row matching a predicate changes the meaning of an earlier decision.

Write skew is the important one: it is *not* prevented by snapshot isolation (repeatable read in PostgreSQL, repeatable read in MySQL InnoDB for many cases). Only serializable (or explicit locks/constraints) prevents it.

## Engine behavior (verify per version)

**PostgreSQL** (19.0):
- Read committed is the default. Each statement gets a fresh snapshot; a concurrent update can cause re-evaluation of the `WHERE`.
- Repeatable read is snapshot isolation. It also prevents phantoms (stronger than the standard requires), but allows serialization anomalies and can abort with `40001` on concurrent update.
- Serializable is SSI: it detects dangerous read/write dependencies and aborts with `40001`; it does not block like two-phase locking. Applications must retry.

**MySQL InnoDB** (8.4 LTS):
- Repeatable read is the default; it uses consistent nonlocking reads plus next-key locks for locking reads and writes, which prevents phantoms for many searches.
- Read committed disables gap locking for many searches (still used for foreign-key and duplicate-key checks).
- Serializable converts plain `SELECT` to `SELECT ... FOR SHARE` where appropriate.
- Lost updates are possible under repeatable read with a read-then-write unless you lock or use an atomic update.

**SQLite**:
- It serializes writers (one write transaction at a time). In WAL mode readers see a snapshot while a writer proceeds.
- Isolation is effectively serializable for writers because only one writer exists; `SQLITE_BUSY` is the contention signal, and `BEGIN IMMEDIATE` avoids a deferred upgrade failure.

**SQL Server / Oracle** differ again (Oracle defaults to read committed with statement-level consistency and offers serializable/snapshot; SQL Server offers snapshot via row versioning). Do not carry one engine's table to another.

## Choosing a level

1. State the invariant.
2. Try to enforce it with a constraint or a single atomic statement; that is independent of isolation.
3. If a lock on a specific indexed row suffices, `SELECT ... FOR UPDATE` at read committed is often enough.
4. If the rule spans rows/predicates and you cannot write it as one statement, use serializable and a retry, or a conflict row / advisory lock.
5. Measure contention; do not default to serializable everywhere, and do not use repeatable read and assume it is serializable.

## Lost update examples

```sql
-- Lost update under read-modify-write
BEGIN;
SELECT balance FROM accounts WHERE id = 1;      -- reads 100
-- another session reads 100, adds 20 and commits 120
UPDATE accounts SET balance = 130 WHERE id = 1; -- based on the stale 100 (+30), loses the other +20
COMMIT;

-- Fix 1: atomic update
UPDATE accounts SET balance = balance + 20 WHERE id = 1;

-- Fix 2: optimistic version
UPDATE accounts SET balance = 120, version = version + 1
WHERE id = 1 AND version = 7;   -- zero rows means conflict

-- Fix 3: lock the row
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;
UPDATE accounts SET balance = balance + 20 WHERE id = 1;
COMMIT;
```

## Write skew example

Doctors on call; the rule is "at least one doctor on call".

```sql
-- T1 and T2, both at repeatable read:
SELECT COUNT(*) FROM doctors WHERE on_call;  -- both see 2
UPDATE doctors SET on_call = false WHERE id = 1; -- T1
UPDATE doctors SET on_call = false WHERE id = 2; -- T2
-- Both commit: zero on call. Snapshot isolation did not prevent it.
```

Fixes: serializable (one aborts), a constraint (materialize the invariant, e.g. a row with a count and a check), or locking the set (a conflict row) with `FOR UPDATE`.

## Retry requirement

Every level above read committed can produce serialization failures on some engines. The retry is part of the contract (see `savepoints-retries.md`), not an afterthought.
