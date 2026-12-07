# Locking

## When to load this reference

Load when choosing a row or table lock mode, designing a `SKIP LOCKED` worker queue, protecting a parent key, or explaining why a session is blocked. Load it before adding `FOR UPDATE` to a query or taking an explicit table lock.

## Row-level locks

Row locks are taken by `SELECT ... FOR ...` and by data-modifying statements. They are held until the transaction ends.

| Clause | Locks the row against | Use for |
|---|---|---|
| `FOR UPDATE` | All row locks, including `FOR KEY SHARE` | A row that will be updated, when key changes are possible |
| `FOR NO KEY UPDATE` | `FOR UPDATE`, `FOR NO KEY UPDATE`, `FOR SHARE` | A row update that does not change its key; weaker than `FOR UPDATE` |
| `FOR SHARE` | `FOR UPDATE`, `FOR NO KEY UPDATE` | Reading a row that must not change |
| `FOR KEY SHARE` | `FOR UPDATE` only | Protecting a referenced key; foreign-key checks use this |

Compatibility, requested mode versus held mode:

| Requested | `KEY SHARE` | `SHARE` | `NO KEY UPDATE` | `UPDATE` |
|---|---|---|---|---|
| `FOR KEY SHARE` | Compatible | Compatible | Compatible | Conflicts |
| `FOR SHARE` | Compatible | Compatible | Conflicts | Conflicts |
| `FOR NO KEY UPDATE` | Compatible | Conflicts | Conflicts | Conflicts |
| `FOR UPDATE` | Conflicts | Conflicts | Conflicts | Conflicts |

A foreign-key check acquires `FOR KEY SHARE` on the referenced parent row. `SELECT ... FOR UPDATE` on that parent conflicts with the check; `FOR NO KEY UPDATE` does not. That is why a broad `FOR UPDATE` on a parent table can block inserts into child tables.

```sql
BEGIN;
SELECT id, balance
FROM public.accounts
WHERE id = $1
FOR NO KEY UPDATE;
UPDATE public.accounts SET balance = balance - $2 WHERE id = $1;
COMMIT;
```

Use the weakest mode that protects the invariant. `FOR UPDATE` is not a default; it blocks foreign-key checks and every other row lock.

## SKIP LOCKED and NOWAIT

```sql
BEGIN;
SELECT id, payload
FROM public.jobs
WHERE status = 'pending'
  AND run_at <= now()
ORDER BY run_at
LIMIT 10
FOR UPDATE SKIP LOCKED;

UPDATE public.jobs
SET status = 'running', started_at = now(), worker_id = $1
WHERE id = ANY($2::bigint[]);
COMMIT;
```

- `SKIP LOCKED` returns only rows that are not currently locked. It gives each worker a disjoint visible subset, not a consistent view of the queue.
- Rows locked by a failed worker become available when its transaction rolls back. A worker that commits must change `status`, or the row will be claimed again immediately.
- A long transaction holds its claimed rows for its whole duration. Keep the claim transaction short; do the external work after commit or in a second step.
- Fairness is not guaranteed. A large claim can starve other workers; a small claim increases empty polls. Measure both.
- `NOWAIT` raises `55P03` (`lock_not_available`) instead of waiting. Use it when a caller can do useful work elsewhere.
- Without `LIMIT`, a claim can lock the whole queue; always bound it.
- An unindexed predicate makes the worker scan a large set and worsens contention. Index the claim order (`status`, `run_at`).

`FOR UPDATE` cannot be combined with `DISTINCT`, `GROUP BY`, `HAVING`, set operations or aggregate functions in the same query level. A locking clause in an outer query does not apply inside a `WITH` query; put the clause inside the CTE or subquery that selects the rows.

## Table-level locks

Explicit table locks are occasionally necessary for a migration or a controlled maintenance operation. They conflict with ordinary traffic far more than row locks.

```sql
BEGIN;
LOCK TABLE public.orders IN SHARE ROW EXCLUSIVE MODE;
-- operation
COMMIT;
```

| Mode | Typical acquirer | Conflicts with |
|---|---|---|
| `ACCESS SHARE` | `SELECT` | `ACCESS EXCLUSIVE` |
| `ROW SHARE` | `SELECT FOR UPDATE/SHARE` | `EXCLUSIVE`, `ACCESS EXCLUSIVE` |
| `ROW EXCLUSIVE` | `INSERT`, `UPDATE`, `DELETE` | `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE`, `ACCESS EXCLUSIVE` |
| `SHARE UPDATE EXCLUSIVE` | `VACUUM`, `ANALYZE`, `CREATE INDEX CONCURRENTLY` | Itself, `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE`, `ACCESS EXCLUSIVE` |
| `SHARE` | `CREATE INDEX` (non-concurrent) | `ROW EXCLUSIVE`, `SHARE UPDATE EXCLUSIVE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE`, `ACCESS EXCLUSIVE` |
| `SHARE ROW EXCLUSIVE` | Explicit maintenance | `ROW EXCLUSIVE`, `SHARE UPDATE EXCLUSIVE`, `SHARE`, itself, `EXCLUSIVE`, `ACCESS EXCLUSIVE` |
| `EXCLUSIVE` | Explicit maintenance | All but `ACCESS SHARE` |
| `ACCESS EXCLUSIVE` | `ALTER TABLE`, `DROP TABLE`, `TRUNCATE`, `VACUUM FULL` | Everything |

The matrix is symmetric; the table lists one direction to keep it readable. `ACCESS EXCLUSIVE` waits for every existing lock and, because of lock queue ordering, later `ACCESS SHARE` requests queue behind it. A long report can therefore block a DDL statement and every query that arrives after it.

DDL lock levels to remember:

- `CREATE INDEX` takes `SHARE`: reads continue, writes block.
- `CREATE INDEX CONCURRENTLY` takes `SHARE UPDATE EXCLUSIVE`: writes continue, but it cannot run in a transaction block and can leave an invalid index.
- `VACUUM` and `ANALYZE` take `SHARE UPDATE EXCLUSIVE`.
- Most `ALTER TABLE` forms take `ACCESS EXCLUSIVE`.

## Advisory locks

Advisory locks are application-defined locks with no connection to table rows. They are useful for a singleton job, a migration guard or a coarse mutual exclusion, not for protecting individual rows.

| Function | Scope | Released by |
|---|---|---|
| `pg_advisory_lock(key)` | Session | `pg_advisory_unlock` or session end |
| `pg_advisory_xact_lock(key)` | Transaction | Commit or rollback |
| `pg_try_advisory_lock(key)` | Session, non-blocking | Explicit unlock or session end |
| `pg_try_advisory_xact_lock(key)` | Transaction, non-blocking | Commit or rollback |
| Shared variants | Session or transaction | Same as the corresponding exclusive form |

```sql
-- Migration guard: transaction-scoped, no leak on a pooled connection.
BEGIN;
SELECT pg_try_advisory_xact_lock(742193);
-- if false, another instance holds it; exit without work
-- migration work
COMMIT;
```

Risks:

- A session-scoped lock survives `COMMIT` and can leak when a pooled connection is reused. Prefer transaction scope.
- Keys are application-defined identifiers; choose a documented namespace to avoid collisions.
- Any role that can execute the function can take the lock. It is not an authorization control.
- `pg_locks` shows advisory locks with `locktype = 'advisory'`; monitor them.
- On a pooler in transaction mode, a session-scoped advisory lock can outlive the request and leak to the next client on that connection. Avoid it.

## Choosing a mechanism

| Situation | Mechanism | Why not a stronger one |
|---|---|---|
| One row, simple state transition | Conditional `UPDATE ... WHERE status = 'pending'` | No lock held while the caller thinks |
| One row read-modify-write | `FOR NO KEY UPDATE` on the primary key | `FOR UPDATE` needlessly blocks FK checks |
| Parent key must not change | `FOR KEY SHARE` or rely on the FK | `FOR SHARE` is stronger than needed |
| Cross-row rule | Serializable, conflict row or constraint | Row locks do not prevent write skew |
| Queue claim | `FOR UPDATE SKIP LOCKED` with `LIMIT` | `FOR UPDATE` would serialize all workers |
| Global singleton | Transaction-scoped advisory lock | A row lock would require a sentinel row and schema coupling |

## Verification

1. Run two sessions with the intended clauses; assert which one blocks and which one proceeds.
2. Check the plan uses an index for the locking predicate; count the rows locked.
3. Confirm locks are released on commit and rollback.
4. For `SKIP LOCKED`, assert disjoint claims, bounded claim size and recovery after a rolled-back worker.
5. For advisory locks, assert release on every path and test through the real pooler mode.

## Sources

- PostgreSQL 19, *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *SELECT* — locking clause, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-select.html
- PostgreSQL 19, *LOCK*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-lock.html
- PostgreSQL 19, *Advisory Locks*, accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html#ADVISORY-LOCKS
- PostgreSQL 19, *pg_locks*, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-locks.html
- PostgreSQL 19, *CREATE INDEX* — `CONCURRENTLY`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
