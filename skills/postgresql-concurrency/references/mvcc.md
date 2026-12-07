# MVCC and the vacuum contract

## When to load this reference

Load when explaining why an `UPDATE` creates bloat, why a long transaction delays cleanup, why an index-only scan still fetches heap pages, or how `fillfactor` and HOT updates interact. Load it before promising that "the row is updated in place" or that a delete frees disk immediately.

## Tuple versions, not in-place rows

PostgreSQL stores multiple physical versions of a row. A tuple header carries:

| Field | Meaning |
|---|---|
| `xmin` | Transaction that inserted this tuple version |
| `xmax` | Transaction that deleted it, or a transaction holding a row lock |
| `cmin` / `cmax` | Command identifiers for visibility within the same transaction |
| `ctid` | Physical location `(block, offset)` of this version |
| `t_infomask` bits | Hint bits for committed/aborted and frozen state |

```sql
SELECT ctid, xmin, xmax, id, balance
FROM public.accounts
WHERE id = 42;
```

`ctid` is not a stable identifier: an update can move the row. Never store it as a primary key across transactions.

An `UPDATE` writes a new tuple version and marks the old one deleted by setting its `xmax` to the updating transaction. Readers use a snapshot to decide which version is visible; readers do not block writers and writers do not block readers. This is the source of both concurrency and bloat.

## Snapshots and visibility

A snapshot records which transactions are visible:

- `xmin`: oldest active transaction at snapshot time;
- `xmax`: first not-yet-assigned transaction ID;
- `xip`: transactions in progress that must be treated as invisible.

```sql
SELECT txid_current_snapshot();          -- xmin:xmax:xip_list
SELECT pg_current_snapshot();            -- newer spelling where available
SELECT backend_xmin, state, xact_start
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL;
```

Visibility rules, simplified: a tuple is visible if its `xmin` committed before the snapshot and its `xmax` is absent, aborted, or not visible to the snapshot. The executor follows the tuple chain and checks commit status, using hint bits to avoid repeated clog lookups.

Read committed takes a new snapshot per statement. Repeatable read and serializable take one snapshot for the transaction. A long-lived snapshot keeps old tuple versions visible and therefore unvacuumable.

## Dead tuples and bloat

A tuple is dead when no snapshot can see it: its deleting transaction committed and no active snapshot still needs the old version. Dead tuples remain in the heap until vacuum removes them.

```sql
SELECT relname, n_live_tup, n_dead_tup,
       last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables
WHERE relname = 'accounts';

SELECT relname, relpages, reltuples,
       age(relfrozenxid) AS xid_age
FROM pg_class
WHERE relname = 'accounts';
```

Bloat is space occupied by dead or free tuples that is not reused efficiently. A bulk delete creates many dead tuples; the table file does not shrink. New inserts can reuse free space inside pages, but not necessarily the space at the end of the file.

## HOT updates and fillfactor

A Heap-Only Tuple (HOT) update avoids new index entries when:

1. no indexed column changed, and
2. the new version fits on the same page.

The new tuple is linked from the old one, and index entries continue to point at the old tuple; the executor follows the HOT chain. This reduces index write amplification and vacuum work.

`fillfactor` reserves free space per page for future updates:

```sql
ALTER TABLE public.accounts SET (fillfactor = 80);
-- Applies to subsequently written pages; a rewrite or VACUUM FULL may be needed
-- before existing pages reflect it.
```

A lower fillfactor leaves room for HOT updates but makes the table larger. It is most useful for tables with frequent updates to non-indexed columns and few inserts. Updating an indexed column defeats HOT regardless of free space.

```sql
SELECT relname, n_tup_upd, n_tup_hot_upd,
       round(100.0 * n_tup_hot_upd / NULLIF(n_tup_upd, 0), 1) AS hot_pct
FROM pg_stat_user_tables
WHERE relname = 'accounts';
```

The percentage is a hint, not a target; a workload with indexed-column updates cannot achieve a high HOT rate.

## What vacuum can and cannot do

| Operation | Removes dead tuples | Returns space to OS | Lock |
|---|---|---|---|
| `VACUUM` | Yes, where no snapshot needs them | Only trailing empty pages | `SHARE UPDATE EXCLUSIVE` |
| `VACUUM FULL` | Yes, by rewriting the table | Yes | `ACCESS EXCLUSIVE` |
| `pg_repack` | Yes, by rebuilding | Yes, with brief exclusive locks | Extension-dependent |
| `TRUNCATE` | Removes all rows | Yes | `ACCESS EXCLUSIVE` |

`VACUUM` also updates the visibility map and freezes old transaction IDs. `VACUUM FULL` rewrites the table and all indexes, needs free disk equal to the object size, and blocks reads and writes while it runs. It is not a routine fix for bloat on a live system.

## The xmin horizon

Vacuum cannot remove a tuple that any of these might still see:

- an active transaction with an old snapshot (`backend_xmin`);
- an `idle in transaction` session;
- a replication slot whose `xmin` or `catalog_xmin` is old;
- a prepared transaction;
- a standby using `hot_standby_feedback`.

```sql
SELECT pid, state, xact_start, backend_xmin, query
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY age(backend_xmin) DESC;

SELECT slot_name, active, xmin, catalog_xmin, restart_lsn
FROM pg_replication_slots;

SELECT gid, prepared, owner, database
FROM pg_prepared_xacts;
```

The oldest of these limits cleanup. A single abandoned session can retain dead tuples across the whole database.

## Visibility map and index-only scans

Vacuum marks pages all-visible in the visibility map when every tuple on the page is visible to all snapshots. An index-only scan can answer from the index without visiting the heap for those pages.

`Heap Fetches` in `EXPLAIN` counts heap visits that were still needed. High values after a bulk load or delete usually mean vacuum has not caught up, not that the index is wrong. Check `n_dead_tup` and the last vacuum time before redesigning the index.

## Monitoring the contract

```sql
SELECT relname, n_dead_tup, n_live_tup, last_autovacuum,
       autovacuum_count, vacuum_count
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 20;

SELECT pid, phase, heap_blks_total, heap_blks_scanned,
       heap_blks_vacuumed, index_vacuum_count
FROM pg_stat_progress_vacuum;

VACUUM (VERBOSE, ANALYZE) public.accounts;
```

`VACUUM (VERBOSE)` reports pages removed, tuples removed and frozen. Use it on a copy or a maintenance window when the table is large; it still takes the normal vacuum lock.

## Design consequences

- Keep transactions short; an open transaction is an xmin pin.
- Do not hold a cursor or a report snapshot open across user think-time.
- Monitor replication slots; an inactive slot is a delayed vacuum.
- Prefer `VACUUM` and autovacuum tuning to `VACUUM FULL` for routine bloat.
- Add `fillfactor` only with an update pattern that justifies it.
- Treat `ctid` as unstable and never use it as an application key.

## Sources

- PostgreSQL 19, *Concurrency Control* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/mvcc.html
- PostgreSQL 19, *Routine Vacuuming*, accessed 2026-12-07: https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19, *Heap-Only Tuples*, accessed 2026-12-07: https://www.postgresql.org/docs/19/storage-hot.html
- PostgreSQL 19, *Visibility Map*, accessed 2026-12-07: https://www.postgresql.org/docs/19/storage-vm.html
- PostgreSQL 19, *Database Page Layout*, accessed 2026-12-07: https://www.postgresql.org/docs/19/storage-page-layout.html
- PostgreSQL 19, *VACUUM*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-vacuum.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *pg_replication_slots*, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-replication-slots.html
