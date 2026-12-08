---
name: mysql-performance
description: "Use for MySQL or MariaDB query and concurrency performance: reading EXPLAIN and EXPLAIN ANALYZE, checking optimizer statistics and histograms, choosing selective or covering indexes, sizing the buffer pool, diagnosing join, sort and temporary-table costs, resolving lock waits and deadlocks, tuning isolation, and sizing connection pools. Produces a plan-backed diagnosis and the smallest measured change, with InnoDB-specific locking and clustering effects made explicit."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mysql
  category: data-persistence
  kind: capability
---

# MySQL performance

## Purpose and activation

Own MySQL/InnoDB query and concurrency performance: plan analysis, optimizer statistics, index selectivity, buffer-pool and I/O behavior, lock waits and gap locking, transaction isolation, and connection pooling. The outcome is a diagnosis backed by a plan and a measurement, plus the smallest change and its write cost.

Activate when:

- an `EXPLAIN` shows a full scan, a filesort, a temporary table or an unexpected join order;
- a query is slow under load but fast in isolation;
- `Lock wait timeout exceeded` or a deadlock appears;
- an index was added but the optimizer still ignores it;
- `max_connections` is exhausted or a pool is mis-sized;
- you must choose between `READ COMMITTED` and `REPEATABLE READ` for a locking reason;
- you need to measure with the slow query log, `performance_schema` or `sys`.

## When not to use

- **Index or table DDL as the deliverable**: use `mysql-schema`.
- **Replication lag, backup impact, failover**: use `mysql-operations`.
- **Cross-engine measurement method and index-cost theory**: use `database-performance`.
- **Isolation and retry semantics beyond MySQL specifics**: use `database-transactions`.
- **N+1 or generated SQL from an ORM**: use `backend-data-access` plus the ORM skill.
- **Portable query rewriting**: use `sql`.
- **Money as `FLOAT` or a missing constraint**: use `mysql-schema` or `database-modeling`.

## Project discovery

```sql
SELECT VERSION(), @@version_comment;
SELECT @@innodb_buffer_pool_size, @@innodb_buffer_pool_instances, @@innodb_redo_log_capacity;
SELECT @@max_connections, @@thread_cache_size, @@wait_timeout, @@interactive_timeout;
SELECT @@transaction_isolation, @@innodb_lock_wait_timeout, @@lock_wait_timeout;
SELECT @@optimizer_switch;
SELECT @@slow_query_log, @@long_query_time, @@log_output;
SHOW GLOBAL STATUS LIKE 'Threads_connected';
SHOW GLOBAL STATUS LIKE 'Max_used_connections';
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool%';
SHOW GLOBAL STATUS LIKE 'Created_tmp%';
```

Record the version/variant, buffer-pool size, pool and connection limits, isolation level, slow-query state, and the table DDL plus index set for the statement under review. On 8.0.30+ use `innodb_redo_log_capacity`; older servers use the log-file settings.

## Workflow

1. **Get the exact statement and parameters.** From the slow log, `performance_schema` or the ORM; include bind values and call frequency. A query without its parameters is not the query.
2. **Capture a safe baseline.** `EXPLAIN` is read-only. `EXPLAIN ANALYZE` executes the statement; use it only on a copy or an approved read-only statement. Record `SHOW CREATE TABLE` and the index set.
3. **Read the plan for the first expensive step.** Compare `rows` and `filtered` with reality; identify full scans, filesort, temporary tables and join buffers.
4. **Check statistics and indexes.** `ANALYZE TABLE` freshness, cardinality, histograms, composite order, covering potential. Detect redundant indexes.
5. **Consider InnoDB specifics.** A non-covering secondary index costs a clustered-index lookup per row; a random primary key scatters inserts; gap locks can cause waits a plain plan review misses.
6. **Choose the smallest change.** One index, one predicate rewrite, one statistics update, one pagination change, or one isolation adjustment with justification.
7. **Estimate cost.** Write amplification, buffer-pool footprint, index size and lock behavior.
8. **Re-measure on realistic data.** Compare plan, rows examined and latency. Declare environment and cache state.
9. **Return, do not apply.** Provide the exact DDL/query change. Index and schema changes go through `mysql-schema` and `database-migrations`.
10. **Report.** Baseline, diagnosis, change, cost, rollback and unmeasured risks.

## Correctness, security and operations

### Plans

- `type` runs from best to worst: `system`, `const`, `eq_ref`, `ref`, `fulltext`, `ref_or_null`, `index_merge`, `unique_subquery`, `index_subquery`, `range`, `index`, `ALL`.
- `rows` is an estimate, not a count. `rows × filtered` estimates rows passed to the next table.
- `Extra` values that matter: `Using index` (covering), `Using index condition` (ICP), `Using temporary`, `Using filesort`, `Using join buffer`.
- `key` can name an index that is not in `possible_keys` when a covering index scan is cheaper than a data-row scan.
- `EXPLAIN FORMAT=JSON` exposes cost details; `SHOW WARNINGS` after `EXPLAIN` shows rewrites; `EXPLAIN FOR CONNECTION` targets a running statement; the optimizer trace explains a decision.

### Statistics and indexes

- InnoDB persistent statistics (`innodb_stats_persistent`, `innodb_stats_auto_recalc`) survive restarts; non-persistent statistics are recalculated. Flush with `ANALYZE TABLE`.
- Histograms (8.0+) can help skewed columns: `ANALYZE TABLE t UPDATE HISTOGRAM ON col WITH 128 BUCKETS;`
- Index order: equality, then sort, then range. The leftmost column must match the predicate.
- A covering index can change the plan dramatically; a non-covering secondary index still needs the clustered lookup.
- Invisible indexes (8.0+) test removal safely.

### Buffer pool and I/O

- `innodb_buffer_pool_size` is the dominant memory setting. Chunked instances (`innodb_buffer_pool_instances`) reduce contention on large pools.
- Cache hit ratio is a symptom, not a goal. Measure disk reads and query latency.
- Distinguish logical reads (buffer accesses) from physical I/O.
- The change buffer, adaptive hash index and doublewrite affect write behavior; do not tune them without a reason.
- Redo capacity on 8.0.30+ is `innodb_redo_log_capacity`; a too-small redo log forces frequent checkpoints.

### Joins and sorting

- Nested-loop joins dominate; hash joins exist from 8.0.18. Block nested loop uses the join buffer.
- `Using filesort` means a sort the index could not satisfy; `Using temporary` often means a materialized intermediate.
- `Created_tmp_disk_tables` shows temporary tables spilled to disk. Fix with better indexes, fewer selected columns, or a rewritten query.
- Index `ORDER BY` when the sort is part of the hot path.

### Transactions and locks

- Default isolation is `REPEATABLE READ`. Under it, InnoDB uses next-key locks (record + gap) for scans, which prevents phantoms but increases waits.
- `READ COMMITTED` disables most gap locking for searches and index scans (gap locks remain for foreign-key and duplicate-key checks) and can reduce deadlocks, but changes consistency semantics. Justify it against the invariant.
- Consistent nonlocking reads come from MVCC; `SELECT ... FOR UPDATE` and `FOR SHARE` are locking reads. `NOWAIT` and `SKIP LOCKED` are 8.0+.
- Long transactions hold old row versions and locks. Find them with `information_schema.INNODB_TRX`.
- Deadlock detection is automatic; one transaction is rolled back. Design a retry policy.

### Pooling

- `max_connections` is a server ceiling, not a target. Each connection consumes memory and thread resources.
- Application pool size × number of instances must fit under the server limit, with headroom for admin and replication.
- More connections increase contention; they do not add CPU.
- Transaction pooling (proxy) changes session-state behavior (`SET`, temporary tables, prepared statements, user variables). Verify with the proxy's documentation.

### Measurement

- Slow query log: `slow_query_log`, `long_query_time`, `log_output`, `log_slow_extra` (8.0.14+) for more detail.
- `performance_schema` statement summaries and the `sys` schema give normalized statements and waits.
- Warm versus cold buffer pool changes results. State the cache state.
- Use representative data volume; a test on 1,000 rows cannot show the plan on 20 million.

## Failure modes and recovery

- **Assuming PostgreSQL behavior.** MySQL repeatable read uses gap locks; there is no `pg_stat_statements` equivalent with the same shape; `EXPLAIN ANALYZE` is newer. Do not transpose advice.
- **`EXPLAIN ANALYZE` on a production write.** It executes. Refuse and use plain `EXPLAIN` or a copy.
- **Reading `rows` as exact.** It is an estimate.
- **Wrong leftmost index column.** The optimizer cannot use it.
- **Non-covering secondary index surprise.** Each match costs a clustered lookup.
- **Redundant indexes.** `(a)` is usually redundant with `(a, b)`; check foreign keys and uniqueness before dropping.
- **Random primary key.** Insert page splits and index growth. Route to `mysql-schema`.
- **Deep `OFFSET`.** Cost grows with offset; use keyset pagination.
- **Pool too large.** More memory and contention, not more throughput.
- **Blindly killing sessions.** `KILL` can roll back a large transaction and cause a surge. Identify the blocker and require approval.
- **Changing isolation to hide a locking bug.** It may reduce gap locks and change consistency. Justify.
- **Fabricated improvement.** Never claim a speedup that was not measured.

Recovery: if a plan regresses after a statistics update or index change, capture the old plan and the change, and consider `ANALYZE TABLE` or an optimizer hint as a temporary measure. If a lock storm starts, find the blocking transaction before killing anything.

## Verification and completion criteria

The task is complete when:

- the plan was captured safely (plain `EXPLAIN`, or `EXPLAIN ANALYZE` only off production writes);
- statistics and the existing index set were checked;
- the change was measured on representative data, or explicitly marked unmeasured;
- gap/next-key locking and clustered-index lookup cost are addressed where relevant;
- index write cost and rollback are stated;
- no write statement was executed through `EXPLAIN ANALYZE` on production;
- no timing or improvement is claimed without measurement.

```sql
EXPLAIN SELECT ...;
EXPLAIN FORMAT=JSON SELECT ...;
SHOW WARNINGS;
SHOW ENGINE INNODB STATUS;          -- deadlock and lock-wait sections
SELECT * FROM sys.innodb_lock_waits;
SELECT * FROM performance_schema.data_locks;
SELECT * FROM performance_schema.data_lock_waits;
```

If the workload or data is unavailable, mark the work `blocked` and name what is needed.

## Related first-party skills

- `mysql`: family entry point and shared rules.
- `mysql-schema`: index and type DDL, clustered primary key, online DDL.
- `mysql-operations`: replication lag, buffer-pool/OS capacity, backup impact.
- `database-performance`: cross-engine measurement and index-cost method.
- `database-transactions`: isolation and retry semantics beyond MySQL specifics.
- `database-migrations`: applying index changes online.
- `sql`: query construction.
- `backend-data-access` / detected ORM: N+1, batching and generated SQL.
- `observability`: slow-query telemetry and MySQL metrics.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to MySQL performance work. Use the official manual and measured evidence. Recommendations are optional, disabled by default and never bundled.

## Sources

- MySQL 8.4 Reference Manual (optimization, `EXPLAIN`, InnoDB locking, buffer pool, `performance_schema`, slow query log), opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- EXPLAIN Output Format, MySQL 8.4 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/explain-output.html
- InnoDB Locking, MySQL 8.4 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- MySQL 8.4 Release Notes, latest 8.4.13.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.4/en/
- MySQL 9.7 Release Notes, latest 9.7.4.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/9.7/en/
- Markus Winand, Use The Index, Luke!, opened 2026-12-08: https://use-the-index-luke.com/

## Reference map

- [EXPLAIN](references/explain.md): load when reading a plan, its columns, access types or JSON output, or capturing one safely.
- [Optimizer and indexes](references/optimizer-and-indexes.md): load for statistics, histograms, cost model, selectivity and covering-index decisions.
- [Locks and transactions](references/locks-and-transactions.md): load for isolation, gap/next-key locks, deadlock diagnosis and retry design.
- [Pooling and measurement](references/pooling-and-measurement.md): load when sizing connections or setting up slow-log/`performance_schema` evidence.
- [Sources](references/sources.md): load when recording evidence or checking a version floor.
