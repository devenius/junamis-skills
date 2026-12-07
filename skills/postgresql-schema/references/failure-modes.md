# Schema failure modes

## When to load this reference

Load when a schema change failed, a table or index is unexpectedly large, a constraint is not enforced, a partition attach/detach is stuck, or an index is invisible to queries. Load during a review to catch the predictable failures before they reach production. This reference covers schema-level diagnosis and recovery; lock waits and MVCC depth belong to `postgresql-concurrency`, backups to `postgresql-operations`.

## Failure map

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Table grows without bound | Dead tuples, long transaction, abandoned slot, autovacuum behind | `n_dead_tup`, `xact_start`, slot age | Remove the blocker, tune autovacuum, `REPACK CONCURRENTLY` (19+) or approved `pg_repack`. |
| Index exists but is ignored | Invalid index, wrong column order, expression/collation mismatch, stale statistics | `indisvalid`, `pg_get_indexdef`, `EXPLAIN` | Rebuild or redesign; `ANALYZE`. |
| Constraint does not reject old rows | Added `NOT VALID` and never validated | `convalidated` | Repair data, then `VALIDATE CONSTRAINT`. |
| `INSERT` fails on a key | Sequence behind restored data | `pg_sequences.last_value` versus `max(id)` | Advance the sequence; migrate to `bigint` if near the limit. |
| Enum change fails or is unusable | `ADD VALUE` in the same transaction, or attempted value removal | `pg_enum` | Commit before use; build a new type to remove/reorder values. |
| `ATTACH PARTITION` blocks or fails | Default partition contains matching rows, or missing bound check | Rows in default, `pg_partition_tree` | Move rows, add a matching `CHECK`, retry. |
| `DETACH ... CONCURRENTLY` rejected | Inside a transaction, default partition present, or another detach pending | `pg_inherits`, pending state | Use plain detach in a window, or finish with `FINALIZE`. |
| DDL blocks all traffic | `ACCESS EXCLUSIVE` waiting behind a long transaction; later readers queue | `pg_locks`, `pg_blocking_pids` | Cancel the DDL, set `lock_timeout`, retry after the blocker ends. |
| Rewrite fills disk | Table plus indexes need roughly double space | `pg_total_relation_size`, free disk | Abort, free space, reschedule; never run a rewrite without headroom. |
| Large rows slow queries | TOAST compression or out-of-line storage | `pg_column_size`, table versus TOAST size | Adjust compression/target; avoid selecting large payloads unnecessarily. |
| Data vanished after crash | `UNLOGGED` table truncated on recovery | `relpersistence = 'u'` | Restore from backup; convert to logged in a planned rewrite. |
| Duplicate or redundant indexes | Overlapping column prefixes or repeated migrations | `pg_index`, `pg_get_indexdef` | Drop after checking constraints, standby use and statistics. |
| Permission or resolution errors | `search_path`, `public` grants, extension schema or ownership | `pg_extension`, `pg_namespace`, role grants | Fix ownership and explicit path; do not grant superuser. |

## Bloat, long transactions and slots

Dead tuples are normal; retained dead tuples are the problem. A long-running transaction, a prepared transaction or an inactive replication slot holds an old `xmin` and prevents vacuum from removing rows for the whole database. Autovacuum may be running but unable to clean up.

```sql
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;

SELECT pid, state, xact_start, backend_xmin, wait_event_type, wait_event
FROM pg_stat_activity
WHERE xact_start IS NOT NULL OR backend_xmin IS NOT NULL
ORDER BY xact_start NULLS LAST;

SELECT slot_name, active, age(xmin), age(catalog_xmin),
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained_wal
FROM pg_replication_slots;
```

End abandoned sessions and slots before blaming autovacuum. Plain `VACUUM` is online; `VACUUM FULL` takes `ACCESS EXCLUSIVE` and rewrites. On PostgreSQL 19 prefer `REPACK CONCURRENTLY` when its restrictions fit; on older majors use `pg_repack` only with approval and a tested rollback.

## Invalid and invisible indexes

A failed `CREATE INDEX CONCURRENTLY` leaves an invalid index that still consumes write overhead but is ignored for queries. Find and rebuild it:

```sql
SELECT indexrelid::regclass AS index_name, indisvalid, indisready
FROM pg_index WHERE NOT indisvalid;

DROP INDEX CONCURRENTLY app.orders_status_idx;
CREATE INDEX CONCURRENTLY app.orders_status_idx ON app.orders (status);
```

If a valid index exists but is not chosen, check column order, predicate implication, expression and collation match, statistics freshness and the actual plan. Do not add a duplicate index to "force" the planner.

## Constraint and key failures

- **Unvalidated constraint.** `NOT VALID` still checks new rows. Repair existing violations in batches, then `VALIDATE CONSTRAINT`; do not drop and re-add under a long lock.
- **Sequence behind restored data.** After a restore or bulk import with explicit ids, the sequence may be behind. Compare `last_value` with `max(id)` and advance it; this is a data-repair step, not a schema redesign.
- **Key exhaustion.** An `integer` sequence approaching 2,147,483,647 requires a `bigint` migration: a new column, backfill, index rebuild, foreign-key switch and cutover. Start before the limit, not after.
- **Unique rule cannot be attached as a named constraint.** A unique expression or partial rule still enforces uniqueness through its unique index; the limitation is that `ADD CONSTRAINT ... UNIQUE USING INDEX` accepts only a plain, non-partial B-tree. Keep the index as the enforcement mechanism and document why it cannot be attached.

## Enum and partition traps

- `ALTER TYPE ... ADD VALUE` inside a transaction cannot be used until commit. Removing or reordering values requires a new type, a column rewrite and a cutover; plan it as expand/contract.
- A default partition blocks `DETACH CONCURRENTLY` and forces a scan on `ATTACH`. Move rows that belong in the new partition, add a matching `CHECK`, attach, then drop the redundant check.
- An interrupted `DETACH CONCURRENTLY` leaves a pending detach; finish it with `ALTER TABLE ... DETACH PARTITION ... FINALIZE` before another detach.
- A parent index created `ONLY` stays invalid until every partition index is attached. Queries will not use it; check `indisvalid` on the parent.

## Locks, rewrites and disk

Use `lock_timeout` on every DDL session. A waiting `ACCESS EXCLUSIVE` can block later reads, so a failed fast attempt is safer than a long queue. Before a rewrite, record free disk, table and index size, WAL growth and replica lag; a rewrite needs roughly double the space and is not MVCC-safe for old snapshots.

```sql
SELECT pid, locktype, relation::regclass, mode, granted, waitstart
FROM pg_locks WHERE NOT granted OR relation = 'app.orders'::regclass;

SELECT pid, pg_blocking_pids(pid) AS blockers, state, query
FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

Never terminate a backend or fail over a primary as a first response; identify the transaction owner and the business impact first.

## Ownership, search_path and extensions

- An extension installed in `public` or an unexpected schema can change resolution and permissions. Check `pg_extension.extnamespace` and qualify calls.
- A `SECURITY DEFINER` function with a mutable `search_path` is a privilege-escalation risk; recreate it with a fixed path and a narrowly privileged owner.
- A table owned by the application role can bypass RLS; use a separate owner and `FORCE ROW LEVEL SECURITY` where required.
- A migration run as the wrong role can create objects the application cannot use, or grant more than intended. Verify ownership after the change.

## Prevention checklist

- [ ] DDL rehearsed on a production-like copy with timing, locks and disk.
- [ ] `lock_timeout` and `statement_timeout` set for migrations.
- [ ] Concurrent builds checked for `indisvalid` and retried cleanly.
- [ ] Constraints validated, not merely added `NOT VALID`.
- [ ] Autovacuum, long transactions and slots monitored.
- [ ] Partition bounds created ahead of time; default partition kept small or absent.
- [ ] Indexes reviewed for duplication, constraint ownership and real use.
- [ ] Destructive change has a backup, approval and rollback or containment.

## Sources

- PostgreSQL 19 `ALTER TABLE` (locks, rewrites, `NOT VALID`), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX` (invalid concurrent builds), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 routine vacuuming and wraparound, accessed 2026-12-07: https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19 partitioning and `DETACH ... FINALIZE`, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-partitioning.html
- PostgreSQL 19 `REPACK`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-repack.html
- PostgreSQL 19 system catalogs (`pg_index`, `pg_constraint`, `pg_sequence`), accessed 2026-12-07: https://www.postgresql.org/docs/19/catalogs.html
