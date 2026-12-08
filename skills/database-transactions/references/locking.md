# Locking

## When to load this reference

Load when choosing a row, key-share, table or advisory lock, defining lock order, or diagnosing a blocking chain. Load it before adding `FOR UPDATE`, changing a timeout, or intervening in a live lock wait.

## Lock scope and duration

A lock is only useful if it is:

- **correct**: it conflicts with the writes that would break the invariant;
- **narrow**: the predicate is indexed and matches few rows;
- **short**: held for the smallest transaction possible;
- **ordered**: multi-row updates follow a deterministic sequence.

A lock held until commit blocks every conflicting writer for the whole transaction. Network calls, user think-time and file I/O inside that window turn a millisecond lock into an outage.

## Row and table locks

| Mechanism | Engine | Use | Caveat |
|---|---|---|---|
| `SELECT ... FOR UPDATE` | PostgreSQL, MySQL | Serialize a read-modify-write on specific rows | Predicate must be indexed; holds until commit. |
| `SELECT ... FOR NO KEY UPDATE` | PostgreSQL | Update a row without blocking key-share locks | Weaker than `FOR UPDATE`; understand the difference. |
| `SELECT ... FOR KEY SHARE` | PostgreSQL | Protect a referenced key from change | Often implicit in foreign-key checks. |
| `SELECT ... FOR SHARE` | PostgreSQL, MySQL | Share a row without exclusive ownership | Can deadlock with later upgrades. |
| `LOCK IN SHARE MODE` | MySQL (legacy) | Shared lock syntax | Prefer current `FOR SHARE` where supported. |
| `BEGIN IMMEDIATE` | SQLite | Acquire the write lock before reading | Avoids a failed read-to-write upgrade. |
| Table lock | All | Maintenance or bulk operations | Blocks broad traffic; requires a window. |
| Advisory lock | PostgreSQL, MySQL | Application-level mutual exclusion | Key design and scoping are the application's responsibility. |
| Transaction | MongoDB | Multi-document atomicity | Not a row-lock API; conflicts surface as transient errors. |

Verify the exact syntax and conflict matrix on the installed version. Lock modes differ between engines, and a mode that exists on one may be a no-op or an error on another.

## Lock ordering

Deadlocks form when two transactions acquire the same locks in opposite order. Prevent them:

1. Define a global order for multi-row updates (for example, ascending primary key).
2. Sort identifiers before locking or updating.
3. Collapse multi-row updates into one statement where possible.
4. Keep transactions short so the window for a cycle is small.
5. Use an indexed predicate so the database locks precise rows, not a range.

When order cannot be fixed, accept deadlocks and retry them with a bounded policy.

## Timeouts

| Setting | Purpose |
|---|---|
| `lock_timeout` (PostgreSQL) | Fail a statement that waits too long for a lock. |
| `statement_timeout` | Bound total statement time. |
| `idle_in_transaction_session_timeout` | Close a session that holds a transaction while idle. |
| `innodb_lock_wait_timeout` (MySQL) | Bound lock wait; error `1205`. |
| `busy_timeout` (SQLite) | Wait for a lock before returning `SQLITE_BUSY`. |
| Transaction lifetime limit (MongoDB) | Bound how long a transaction may run. |

Set the lock timeout below the statement timeout and the client timeout, so the database fails first with a clear error. Use `SET LOCAL` for transaction-scoped settings so they do not leak through a pooler.

## Job queues and `SKIP LOCKED`

`SELECT ... FOR UPDATE SKIP LOCKED` lets workers claim rows without waiting for each other. It is appropriate when:

- rows represent independent jobs;
- processing order is not strict;
- a worker that crashes can retry;
- fairness and complete visibility are not required.

It is not appropriate for strict ordering, for a queue that must show every pending item, or when a skipped row can starve. Bound the claim, record a visible run time, and monitor empty claims.

## Advisory locks

Advisory locks provide application-level mutual exclusion without locking a table row. Rules:

- Prefer transaction-scoped locks; session-scoped locks leak on pooled connections.
- Derive a stable key from the protected resource, and document collisions.
- Release on every path, including errors.
- Treat the lock as coordination, not authorization.
- Do not use an advisory lock where a unique constraint or row lock expresses the rule.

## Blocking-chain diagnosis

Read-only first:

- list active sessions, states and wait events;
- identify blockers and waiters, not just the longest query;
- inspect the specific locks and the statement each session is running;
- check whether a DDL statement is queued behind a long transaction and blocking new queries;
- check for `idle in transaction` sessions and abandoned prepared transactions.

Intervention is privileged and destructive. Cancel a specific waiter or terminate one named session only with owner confirmation; never terminate all sessions as a first response. Preserve evidence before intervening.

## Lock scope and indexes

An unindexed `FOR UPDATE` predicate can lock every row it scans, including rows that do not match. That raises deadlock probability and blocks unrelated work. Confirm the plan uses an index and that the locked row count is bounded before accepting the design.

On MySQL, next-key locks can lock gaps, so an update can block inserts that would fall inside a scanned range even when no row matches. Read committed reduces gap locking for many searches; verify the trade-off on the target.

## Checklist

- [ ] The invariant and the conflicting writes are named.
- [ ] The chosen lock mode conflicts with exactly those writes.
- [ ] The predicate is indexed and the locked set is bounded.
- [ ] Multi-row order is deterministic or collapses into one statement.
- [ ] Lock, statement and idle timeouts are set below client timeouts.
- [ ] Session-scoped state does not leak through the pooler.
- [ ] Deadlock and timeout errors are classified and retried safely.
- [ ] Any intervention has a named target and approval.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
