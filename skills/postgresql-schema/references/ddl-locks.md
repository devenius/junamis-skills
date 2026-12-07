# DDL locks and rewrites

## When to load this reference

Load before any `ALTER TABLE`, index build, constraint addition, partition attach/detach or maintenance rewrite on a live table. Load when a deploy must stay under a lock budget, when a migration blocked traffic, or when deciding whether an operation is metadata-only or rewrites the table. The target PostgreSQL version and the actual table size decide the risk.

## Lock modes in practice

| Mode | Typical statement | Blocks |
|---|---|---|
| `ACCESS SHARE` | `SELECT` | Only `ACCESS EXCLUSIVE`. |
| `ROW SHARE` | `SELECT ... FOR UPDATE/SHARE` | `EXCLUSIVE`, `ACCESS EXCLUSIVE`. |
| `ROW EXCLUSIVE` | `INSERT`, `UPDATE`, `DELETE` | `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE`, `ACCESS EXCLUSIVE`. |
| `SHARE UPDATE EXCLUSIVE` | `VACUUM`, `ANALYZE`, `CREATE INDEX CONCURRENTLY`, `VALIDATE CONSTRAINT` | Itself, `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE`, `ACCESS EXCLUSIVE`. |
| `SHARE` | `CREATE INDEX` (non-concurrent) | `ROW EXCLUSIVE` and stronger; reads continue. |
| `SHARE ROW EXCLUSIVE` | `ADD FOREIGN KEY` | `ROW EXCLUSIVE` and stronger. |
| `ACCESS EXCLUSIVE` | Most `ALTER TABLE`, `DROP`, `TRUNCATE`, rewrites | Everything, including `SELECT`. |

A waiting `ACCESS EXCLUSIVE` request is queued ahead of later `ACCESS SHARE` requests, so a blocked DDL can stall new reads even before it runs. Set `lock_timeout` so it fails instead of becoming the head of a growing queue.

## Operation profile

| Operation | Lock | Rewrite? | Safer path |
|---|---|---|---|
| `ADD COLUMN` nullable | `ACCESS EXCLUSIVE` | No | Metadata-only; still brief. |
| `ADD COLUMN` with non-volatile default | `ACCESS EXCLUSIVE` | No (11+) | Evaluate the default once into metadata; verify the target major. |
| `ADD COLUMN` with volatile default, stored generated column, identity or constrained domain | `ACCESS EXCLUSIVE` | Yes | Add nullable, backfill batches, then validate. |
| `DROP COLUMN` | `ACCESS EXCLUSIVE` | No | Space is not reclaimed until a rewrite; use expand/contract. |
| `ALTER COLUMN TYPE` | `ACCESS EXCLUSIVE` | Usually | New column + backfill + switch; binary-coercible changes can avoid a rewrite, but indexes may rebuild. |
| `SET NOT NULL` | `ACCESS EXCLUSIVE` | No, but full scan | Validated `CHECK (col IS NOT NULL)` then `SET NOT NULL`; 18+ supports `NOT VALID`. |
| `ADD CHECK` | `ACCESS EXCLUSIVE` | No, but scan | `NOT VALID` + `VALIDATE CONSTRAINT` (`SHARE UPDATE EXCLUSIVE`). |
| `ADD FOREIGN KEY` | `SHARE ROW EXCLUSIVE` on child and parent | No, but scan | `NOT VALID` + validate; index the child first. |
| `ADD UNIQUE` / `PRIMARY KEY` | `ACCESS EXCLUSIVE` | Index build | `CREATE UNIQUE INDEX CONCURRENTLY` + `ADD CONSTRAINT ... USING INDEX`. |
| `CREATE INDEX` | `SHARE` | Index build | `CONCURRENTLY` outside a transaction. |
| `CREATE INDEX CONCURRENTLY` | `SHARE UPDATE EXCLUSIVE` | Two scans | No transaction block; drop an invalid index and retry. |
| `DROP INDEX CONCURRENTLY` | `SHARE UPDATE EXCLUSIVE` | No | Cannot drop a constraint-owned index; drop the constraint. |
| `REINDEX ... CONCURRENTLY` | `SHARE UPDATE EXCLUSIVE` | Index rebuild | 12+; not in a transaction block. |
| `VACUUM FULL`, `CLUSTER`, non-concurrent `REPACK` | `ACCESS EXCLUSIVE` | Yes | 19+ `REPACK CONCURRENTLY`; otherwise a window or `pg_repack`. |
| `TRUNCATE` | `ACCESS EXCLUSIVE` | No | Destructive; requires approval and a backup. |
| `ATTACH PARTITION` | `SHARE UPDATE EXCLUSIVE` parent; `ACCESS EXCLUSIVE` attached/default | Scan unless `CHECK` | Add a matching `CHECK` to avoid validation. |
| `DETACH PARTITION` | `ACCESS EXCLUSIVE` parent | No | `CONCURRENTLY` (14+) takes `SHARE UPDATE EXCLUSIVE`; no default partition. |
| `SET LOGGED` / `SET UNLOGGED` | `ACCESS EXCLUSIVE` | Yes | Treat as a maintenance rewrite; `UNLOGGED` loses data on crash. |
| `SET TABLESPACE` | `ACCESS EXCLUSIVE` | Moves files | Window and disk check; indexes move separately. |
| `SET ACCESS METHOD` | `ACCESS EXCLUSIVE` | Yes | Maintenance window. |
| `ALTER TYPE ... ADD VALUE` | Type lock, no table rewrite | No | Usable only after commit; not a table-lock shortcut for other DDL. |
| `RENAME` | `ACCESS EXCLUSIVE` | No | Fast, but old application code breaks immediately; expand/contract. |
| `ADD CONSTRAINT ... USING INDEX` | `ACCESS EXCLUSIVE` | No | Fast if the index is valid; primary key may still scan for not-null. |
| `SET (fillfactor ...)` | `SHARE UPDATE EXCLUSIVE` | No immediate rewrite | Existing rows keep the old layout until rewritten. |

## Rewrite detection

An operation rewrites the heap and all indexes when it must produce new row versions. Common triggers:

- a volatile `DEFAULT` (`clock_timestamp()`, `random()`), because each row needs a distinct value;
- a stored generated column, an identity column, or a domain with constraints on `ADD COLUMN`;
- most `ALTER COLUMN ... TYPE` changes; binary-coercible cases and unconstrained domains can avoid a rewrite, but collation changes rebuild indexes;
- `SET LOGGED`/`SET UNLOGGED`, `SET ACCESS METHOD`, `SET TABLESPACE` (file move);
- `VACUUM FULL`, `CLUSTER`, `REPACK` without `CONCURRENTLY`.

Adding a column with a non-volatile default is metadata-only on PostgreSQL 11+, even when it is declared `NOT NULL`; the missing value satisfies existing rows. `ALTER COLUMN ... SET NOT NULL` and adding a not-null constraint to an existing column do require a full scan unless a valid check proves the column or 18+ `NOT VALID` is used. Do not conflate the two forms.

A rewrite needs up to double the table and index size in free disk, generates a large amount of WAL, and is not MVCC-safe: concurrent snapshots taken before the rewrite can see the table as empty. Schedule it; do not hide it in a normal deploy.

## Safe change patterns

1. **Measure first.** Record table size, row estimate, index sizes, current locks and replication lag. Run the DDL on a production-like copy and time it.
2. **Prefer metadata-only.** Add nullable columns, use non-volatile defaults, and avoid type changes in place.
3. **Separate add from validate.** `ADD CONSTRAINT ... NOT VALID` is brief; `VALIDATE CONSTRAINT` scans under `SHARE UPDATE EXCLUSIVE`.
4. **Build indexes concurrently.** Run outside a transaction, watch for invalid indexes, and attach per-partition builds on partitioned tables.
5. **Attach a unique index instead of building a constraint.** `CREATE UNIQUE INDEX CONCURRENTLY` then `ADD CONSTRAINT ... UNIQUE USING INDEX`.
6. **Expand, migrate, contract.** Add the new structure, dual-write, backfill in batches, switch reads, then drop the old structure in a later release.
7. **Bound the session.** Set `lock_timeout`, `statement_timeout` and `idle_in_transaction_session_timeout`; retry the DDL later rather than blocking traffic.
8. **Stage rewrites.** Use a maintenance window, verified backup, free disk and a rehearsal on production-like data.

## Diagnosing locks

```sql
SELECT pid, locktype, relation::regclass, mode, granted, waitstart
FROM pg_locks
WHERE NOT granted OR relation = 'app.orders'::regclass
ORDER BY pid;

SELECT pid, pg_blocking_pids(pid) AS blockers, state, query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

`pg_blocking_pids()` names the sessions to inspect; do not terminate a backend until you know its role and transaction. `log_lock_waits` logs waits over `deadlock_timeout`; PostgreSQL 19 enables it by default, earlier majors may not.

## Version gates

- Metadata-only `ADD COLUMN` with a non-volatile default: 11+.
- `REINDEX CONCURRENTLY`: 12+.
- `DETACH PARTITION CONCURRENTLY`: 14+.
- `ALTER TABLE ... SET EXPRESSION`: 17+.
- `NOT NULL NOT VALID` and `NOT NULL` in `pg_constraint`: 18+.
- `REPACK` and `REPACK CONCURRENTLY`: 19+.
- `CHECK ... NOT ENFORCED`: 19+.
- `CREATE INDEX CONCURRENTLY` on a partitioned table: still unsupported in 19.

## Sources

- PostgreSQL 19 `ALTER TABLE` notes on locks, rewrites, `NOT VALID` and partitions, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX` and `CONCURRENTLY`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 explicit locking and lock modes, accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19 `VACUUM`, `REPACK` and `CLUSTER`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-repack.html
- PostgreSQL 19 release notes (REPACK, lock defaults, JIT), accessed 2026-12-07: https://www.postgresql.org/docs/19/release-19.html
- PostgreSQL 19 `pg_locks` and `pg_blocking_pids`, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
