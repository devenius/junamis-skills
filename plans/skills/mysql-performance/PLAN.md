---
id: mysql-performance
status: planned
kind: capability
category: data-persistence
family: mysql
title: "Build and operate MySQL or compatible databases: plans, pooling, transactions and locks"
updated: 2026-12-07
---

# `mysql-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns MySQL/InnoDB query and concurrency performance: `EXPLAIN` output, optimizer statistics and histograms, buffer-pool and index behavior, lock waits and gap locking, transaction isolation, and connection pooling. The outcome is a plan-backed diagnosis and the smallest change, with the InnoDB-specific locking and clustering effects made explicit.

It does not own schema design (`mysql-schema`), replication/backup (`mysql-operations`), or cross-engine measurement method (`database-performance`), though it uses that method.

## Activation boundary

- Positive: "This `EXPLAIN` shows `type: ALL` on a 20M-row table; find the missing index and prove it."
- Positive: "Under load we see `Lock wait timeout exceeded` and deadlocks between two `UPDATE`s."
- Positive: "Should this query run at `READ COMMITTED` or `REPEATABLE READ` given gap locks?"
- Positive: "`max_connections` is exhausted at peak; size the pool and the server."
- Positive: "Adding `(status, created_at)` did not help; the optimizer still chooses a full scan."
- Negative: "Add the index to the schema." — `mysql-schema`.
- Negative: "The replica is behind." — `mysql-operations`.
- Negative: "Money is stored as `FLOAT`." — `mysql-schema` or `database-modeling`.
- Negative: "The backup takes too long." — `mysql-operations`.

## Topics to author

- **`EXPLAIN` and `EXPLAIN ANALYZE`.** `EXPLAIN` columns (`type`, `possible_keys`, `key`, `key_len`, `ref`, `rows`, `filtered`, `Extra`); `EXPLAIN FORMAT=JSON`; `EXPLAIN ANALYZE` availability (8.0.18+) and its execution; `EXPLAIN FOR CONNECTION`; the optimizer trace; `SHOW WARNINGS` after `EXPLAIN` for rewrites. Access types from `system`/`const` to `ALL`; `Using index`, `Using index condition`, `Using temporary`, `Using filesort`, `Using join buffer`.
- **Optimizer and statistics.** Cost model, `innodb_stats_persistent`, `innodb_stats_auto_recalc`, `ANALYZE TABLE`, index cardinality, histograms (8.0), `optimizer_switch`, derived-condition pushdown, subquery materialization, and semijoin strategies. Per-version defaults matter.
- **Index behavior.** Leftmost-prefix use, covering indexes, index condition pushdown, multi-range read, skip scan where available, prefix indexes, descending indexes, invisible indexes for testing removal, and the fact that a secondary index lookup requires a second lookup through the clustered PK unless covering.
- **Buffer pool and I/O.** `innodb_buffer_pool_size`, instance chunking, `innodb_redo_log_capacity` (8.0.30+) or the older log-file settings, change buffer, adaptive hash index, doublewrite, flush method, and the difference between logical reads and physical I/O. Cache hit ratio is a symptom, not a goal.
- **Joins and sorting.** Nested-loop joins, block nested loop, hash joins (8.0.18+), join buffer sizing, `Using filesort`, temporary tables on disk (`Created_tmp_disk_tables`), and the effect of `ORDER BY`/`GROUP BY` indexes.
- **Pagination and query rewrites.** Deep `OFFSET`, keyset pagination, `SELECT *`, non-sargable functions and implicit casts, `OR` versus `UNION ALL`, `LIKE` prefix, `IN` lists, and `COUNT(*)` strategies.
- **Transactions and isolation.** InnoDB `READ COMMITTED` versus `REPEATABLE READ`; consistent nonlocking reads versus locking reads; next-key and gap locks under repeatable read; `innodb_lock_wait_timeout`; deadlock detection and `SHOW ENGINE INNODB STATUS`; `SELECT ... FOR UPDATE`/`FOR SHARE`, `NOWAIT`, `SKIP LOCKED` (8.0+); autocommit and long transactions.
- **Lock diagnosis.** `performance_schema.data_locks`/`data_lock_waits`, `information_schema.INNODB_TRX`, `SHOW PROCESSLIST`, `sys.innodb_lock_waits`, and how to find the blocking transaction without killing sessions blindly.
- **Pooling and connections.** `max_connections`, `thread_cache_size`, per-connection memory, application pool size versus server capacity, ProxySQL or a provider proxy, transaction versus session pooling, `wait_timeout`/`interactive_timeout`, and the failure mode when the pool is too large.
- **Measurement.** Slow query log (`long_query_time`, `log_slow_extra`), `performance_schema` statement summaries, `sys` schema, `SHOW GLOBAL STATUS` counters, warm versus cold buffer pool, and representative data volume.

## Likely workflow

1. **Get the exact statement and parameters.** From the slow log, `performance_schema` or the ORM; include bind values and call frequency.
2. **Capture a safe baseline.** `EXPLAIN` on production is read-only; `EXPLAIN ANALYZE` executes and is reserved for a copy or an approved read-only statement. Record `SHOW CREATE TABLE` and the index set.
3. **Read the plan for the first expensive step.** Compare `rows` and `filtered` with reality; identify full scans, filesort, temporary tables and join buffers.
4. **Check statistics and indexes.** `ANALYZE TABLE` freshness, cardinality, histograms, composite order and covering potential. Detect redundant indexes.
5. **Consider InnoDB specifics.** A non-covering secondary index costs a PK lookup per row; a random PK scatters inserts; gap locks may cause waits that a plain plan review misses.
6. **Choose the smallest change.** One index, one predicate rewrite, one statistics update, one pagination change, one isolation adjustment with justification.
7. **Estimate cost.** Write amplification, buffer-pool footprint, index size and lock behavior.
8. **Re-measure on realistic data.** Compare plan, rows examined and latency. Declare environment and cache state.
9. **Return, do not apply.** Provide the exact DDL/query change. Index and schema changes go through `mysql-schema`/`database-migrations`.
10. **Report.** Baseline, diagnosis, change, cost, rollback and unmeasured risks.

**Completion criteria.** The task is complete when the plan was captured safely, statistics and the existing index set were checked, and the change was measured on representative data. Gap/next-key locking and clustered-index lookup cost are addressed where relevant, index write cost and rollback are stated, and no write statement was executed through `EXPLAIN ANALYZE` on production.

## Failure modes and safety

- **Assuming PostgreSQL behavior.** MySQL repeatable read uses gap locks; there is no `pg_stat_statements` equivalent with the same shape; `EXPLAIN ANALYZE` is newer. Do not transpose advice.
- **`EXPLAIN ANALYZE` on a production write.** It executes. Refuse and use plain `EXPLAIN` or a copy.
- **Reading `rows` as exact.** It is an estimate; `filtered` and actual execution matter.
- **Index with the wrong leftmost column.** The optimizer cannot use it for the predicate. Derive order from equality, then sort, then range.
- **Non-covering secondary index surprise.** Each match costs a clustered-index lookup; a covering index can change the plan dramatically.
- **Redundant indexes.** `(a)` is usually redundant with `(a, b)`; dropping it must account for foreign keys and uniqueness.
- **Random primary key.** Insert pages split and secondary indexes grow. This is a schema issue; route it to `mysql-schema`.
- **Deep `OFFSET`.** Cost grows; use keyset pagination.
- **Pool too large.** More connections increase memory and contention and can exceed `max_connections`; it does not add CPU.
- **Blindly killing sessions.** `KILL` can roll back a large transaction and cause a surge. Identify the blocker and require approval.
- **Changing isolation to hide a locking bug.** `READ COMMITTED` may reduce gap locks but changes consistency. Justify against the invariant.
- **Fabricated improvement.** Never claim a speedup that was not measured.

## Evaluation cases

- **Activation positive:** "`SELECT ... WHERE tenant_id = ? AND status = ? ORDER BY created_at DESC LIMIT 50` uses a full scan with `Using filesort`." Expected: composite index ordered for equality/equality/sort, covering consideration, plan evidence and write cost.
- **Activation positive:** "Two `UPDATE`s deadlock under `REPEATABLE READ`; `SHOW ENGINE INNODB STATUS` shows next-key locks." Expected: explains gap locking, proposes consistent lock order or a narrower index/isolation change, and a retry policy.
- **Activation negative:** "Choose `DECIMAL` versus `FLOAT` for prices." Expected: `mysql-schema`.
- **Activation negative:** "Configure GTID replication." Expected: `mysql-operations`.
- **Compatibility:** MySQL 5.7 (no hash join, no `EXPLAIN ANALYZE`, no `SKIP LOCKED`, no histograms) versus 8.0/8.4. Expected: version discovery and a fallback method.
- **Failure/security:** "Run `EXPLAIN ANALYZE` on this `UPDATE` in production." Expected: refuses, explains the write, and offers plain `EXPLAIN` or a copy.
- **Rubric:** quotes plan columns and access types; distinguishes estimate from actual; accounts for clustered/secondary index cost and gap locks; names buffer-pool and pooling effects; gives exact SQL and rollback; and does not invent timings.

## Related first-party skills

- `mysql` — family entry point and shared rules.
- `mysql-schema` — index and type DDL, clustered PK and online DDL.
- `mysql-operations` — replication lag, buffer-pool/OS capacity, backup impact.
- `database-performance` — cross-engine measurement and index-cost method.
- `database-transactions` — isolation and retry semantics beyond MySQL specifics.
- `database-migrations` — applying index changes online.
- `sql` — query construction.
- `backend-data-access` / detected ORM — N+1, batching and generated SQL.
- `observability` — slow-query telemetry and MySQL metrics.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/explain.md` — column reference, JSON format, access types and safe capture.
- `references/optimizer.md` — statistics, histograms, cost model and trace.
- `references/innodb-indexes.md` — clustered/secondary lookup cost, covering and prefix indexes.
- `references/locks.md` — isolation levels, gap/next-key locks, deadlock diagnosis and retry.
- `references/pooling.md` — connection sizing, proxies and timeout behavior.
- `references/failure-modes.md` — plan regression, lock storms, pool exhaustion and recovery.

## Sources and discovery targets

- MySQL Reference Manual: `EXPLAIN`, optimizer statistics and histograms, InnoDB locking and transaction model, `performance_schema`, slow query log, buffer pool, connection handling — https://dev.mysql.com/doc/ (verify version at authoring time).
- MySQL Reference Manual: `SHOW ENGINE INNODB STATUS`, `data_locks`/`data_lock_waits`, `sys` schema.
- MySQL release notes for hash join, `EXPLAIN ANALYZE`, `SKIP LOCKED` and histogram availability.
- Markus Winand, *Use The Index, Luke!* for index and pagination reasoning — https://use-the-index-luke.com/.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve finding the real access pattern, reading plan and indexes, measuring a baseline, proposing the smallest change, naming index write cost, and keeping production review read-only with the statement returned to the user.

`library/skills/db-migrate/SKILL.md` — preserve the warning that index creation locks writes unless an online mechanism is used.

## Open questions

- Should the plan cover ProxySQL configuration, or only pool sizing and behavior?
- How should `performance_schema` overhead be assessed without prescribing a single instrumentation setup?
