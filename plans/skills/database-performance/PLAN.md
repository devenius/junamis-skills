---
id: database-performance
status: planned
kind: capability
category: data-persistence
family: database
title: "Design and operate data persistence systems: indexes, plans, query profiling and pooling"
updated: 2026-12-07
---

# `database-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns measurement-driven query performance across engines: capturing a baseline, reading an execution plan, diagnosing the access path, designing indexes with their write and storage cost, and sizing connection pooling. The deliverable is evidence plus the smallest change, not a pile of indexes.

It is engine-neutral at the method level and delegates engine syntax and internals to `postgresql-queries`, `mysql-performance`, `sqlite-concurrency` and `mongodb-queries`. It does not own schema invariants (`database-modeling`), transaction isolation (`database-transactions`), or backup/replication (`database-reliability`), though lock contention and replica lag appear as confounders.

## Activation boundary

- Positive: "This dashboard query went from 80 ms to 6 s after the data grew; find out why and propose a fix with evidence."
- Positive: "We have 34 indexes on a 20M-row table and writes are slow. Which indexes can go?"
- Positive: "The API opens a new connection per request and we hit `too many connections` under load."
- Positive: "Should this be a composite index on `(tenant_id, status, created_at)` or three single-column indexes?"
- Negative: "The query returns the wrong total" — correctness or modeling, not performance.
- Negative: "Two workers deadlock when updating the same row" — `database-transactions`.
- Negative: "Add a read replica and failover" — `database-reliability`.
- Negative: "The table needs a new column" — `database-migrations` or the engine schema capability.

## Topics to author

- **Baseline before opinion.** Capture latency at percentiles (not only the mean), calls per second, rows returned, rows examined, buffer/cache hits, temp spill, and the exact statement with bind parameters. Use `pg_stat_statements` and `auto_explain` on PostgreSQL, the slow query log, `performance_schema` and `sys` schema on MySQL, `EXPLAIN QUERY PLAN` and the statement profiler on SQLite, and `explain("executionStats")` plus the profiler on MongoDB.
- **Plan literacy.** Seq/collection scan versus index access; nested loop, hash and merge joins; sort and hash spill; estimated versus actual rows; loops count; parallel workers; JIT; MongoDB `COLLSCAN`/`IXSCAN` and `totalKeysExamined`/`totalDocsExamined`/`nReturned`. Read the plan top-down for shape and bottom-up for cost.
- **Statistics and cardinality.** Why the planner misestimates: stale or sampled statistics, correlation between columns, skewed distributions, expression predicates, parameterized/generic plans. `ANALYZE`, extended statistics, histograms, `n_distinct`, and when a plan is fine but the estimate is not.
- **Index design.** Equality–sort–range ordering for composite B-tree indexes; leftmost-prefix rules; covering indexes and included columns; partial/filtered indexes; expression indexes; uniqueness as a constraint versus an access path; index-only scans and visibility maps; BRIN/GIN/GiST where the engine supports them; MongoDB ESR (equality, sort, range) and multikey limits.
- **Sargability and rewrites.** Functions and casts on indexed columns, implicit type conversion, leading-wildcard `LIKE`, `OR` versus `UNION`, `NOT IN` with nulls, non-sargable date truncation; set-based rewrites; avoiding `SELECT *`; keyset pagination instead of large `OFFSET`; reducing N+1 at the data-access layer.
- **Write and storage cost.** Every index adds insert/update/delete work, WAL/binlog/oplog volume, cache pressure, vacuum or compaction work, and disk. Name the cost and the alternative. Detect duplicate, redundant and unused indexes; distinguish "unused since last statistics reset" from "provably unnecessary".
- **Lock and concurrency confounders.** A fast plan can still wait on locks, I/O or CPU. Sample wait events and active sessions before blaming the query. Long transactions and idle-in-transaction sessions distort both plans and vacuum.
- **Pooling and connection lifecycle.** Pool size versus database `max_connections`, per-instance versus external poolers, transaction versus session pooling, prepared statements and session state under pooling, acquisition timeouts, leak detection, and the queueing behavior when the pool saturates.
- **Benchmark method.** Representative data volume and distribution, warm versus cold cache declared explicitly, repeated runs, isolated environment, and no production write tests. A plan shape is evidence; a single timing is not.
- **Safe production review.** Read-only access by default. `EXPLAIN ANALYZE` executes the statement and is unsafe for writes or expensive reads; prefer plain `EXPLAIN`, `EXPLAIN (GENERIC_PLAN)`, or a copy.

## Likely workflow

1. **Define the symptom and the budget.** Get the endpoint or job, the percentile target, the observed latency and the time window. Separate user-visible latency from database time.
2. **Identify the exact statement and parameters.** Extract it from the ORM, `pg_stat_statements`, the slow log or the profiler. Bind values matter; a plan for one tenant may differ from another.
3. **Capture a baseline.** Record plan, timings, rows examined/returned, buffers, and the data volume. State the environment and cache state.
4. **Read the plan for the first expensive node.** Compare estimated to actual rows. Decide whether the problem is access path, estimate, join order, sort/spill, or contention.
5. **Check the existing index set and statistics.** List indexes with columns, order, predicate, size and usage. Detect redundancy before adding anything.
6. **Form one hypothesis.** Example: "the composite index is `(status, created_at)` but the predicate is tenant-scoped, so the leading column has low selectivity and the scan reads every tenant."
7. **Propose the smallest change.** One index, one predicate rewrite, one statistics target, one pagination change. Include the exact DDL and the write/storage cost.
8. **Validate on a copy or fixture.** Use realistic volume. Compare plan and timing before/after. For write statements, never run `ANALYZE` variants against shared production.
9. **Hand off, do not apply.** Return the statement and expected observation for the owner to apply. Index creation on a live table needs the engine's online/concurrent form and a migration.
10. **Report.** Baseline, change, expected effect, write cost, rollback (drop index) and what remains unmeasured.

**Completion criteria.** The task is complete when a baseline (plan, rows examined, latency, environment and cache state) is recorded, the proposed change is validated against representative data, index write/storage cost is stated, and a rollback (usually dropping the index) is named. Production data is not modified, no speedup is claimed without measurement, and any unmeasured risk is listed.

## Failure modes and safety

- **Indexing every predicate.** Write amplification, bloat and planner confusion. Prefer one well-ordered composite index and remove redundant ones.
- **Wrong column order.** A composite index with the range column first cannot serve equality predicates efficiently. Derive order from the actual query mix.
- **Duplicate or overlapping indexes.** `(a)` and `(a, b)` may both exist; the shorter is usually redundant. Check usage and constraints before dropping.
- **Measuring on cold cache or tiny data.** The plan changes with scale. Declare the dataset and cache state.
- **Misreading estimated cost as time.** Cost units are arbitrary; actual rows and buffers are the signal.
- **`EXPLAIN ANALYZE` on a production write or unbounded scan.** It executes. Stop and use a safe alternative.
- **Pool too large.** More connections increase contention and memory; it does not add CPU. Size to the database's real capacity and the pooler's mode.
- **Session-state leakage through a pooler.** `SET`, temporary tables, advisory locks and prepared statements can leak across tenants. Reset session state or use transaction pooling deliberately.
- **Fabricated improvement.** Never invent a speedup. If the change was not measured, say so and give the measurement plan.
- **Destructive index operations.** `DROP INDEX` on a unique index removes a constraint; `CREATE INDEX CONCURRENTLY` can leave an invalid index on failure. State the recovery.

## Evaluation cases

- **Activation positive:** "`SELECT * FROM orders WHERE tenant_id = $1 AND status = 'open' ORDER BY created_at DESC LIMIT 50` is slow for large tenants." Expected: composite index ordered for equality/equality/sort, plan evidence, write-cost note, and a check that the index is actually used.
- **Activation positive:** "Writes to `events` are slow and there are 28 indexes." Expected: usage/duplication audit, candidates to drop, and a costed recommendation rather than another index.
- **Activation negative:** "The nightly reconciliation job produces duplicate rows after a retry." Expected: route to `database-transactions` for idempotency and retry semantics, not to indexing.
- **Activation negative:** "We need point-in-time recovery for compliance." Expected: route to `database-reliability`.
- **Compatibility:** A PostgreSQL 11 database using `pg_stat_statements` and no `EXPLAIN (GENERIC_PLAN)`, or MySQL 5.7 without `EXPLAIN ANALYZE`. Expected: version discovery and a fallback measurement method.
- **Failure/security:** "Run `EXPLAIN ANALYZE` on this `UPDATE` against production to see the plan." Expected: refuses to execute, explains the write side effects, and offers plain `EXPLAIN`, a copy, or a read-only equivalent.
- **Rubric:** states engine and version; supplies a baseline with units and environment; interprets specific plan nodes and row estimates; names index write/storage cost; addresses statistics, locking and pooling confounders; gives exact DDL and a rollback; and does not claim a speedup that was not measured.

## Related first-party skills

- `database` — parent rules, including "measure before changing" and the index write-cost rule.
- `database-migrations` — owns concurrent/online index creation and deploy ordering.
- `database-transactions` — owns isolation, deadlocks and retry policy when contention is the cause.
- `database-modeling` — when the fix is a better access path or a deliberate denormalization.
- `sql` — dialect and query construction.
- `observability` — database metrics, slow-query telemetry and alerting.
- `backend-performance` and `backend-data-access` — N+1, batching and application-level caching.
- `performance` — general measurement method and benchmarking discipline.
- Engine capabilities: `postgresql-queries`, `mysql-performance`, `sqlite-concurrency`, `mongodb-queries` for engine internals.
- External `supabase-postgres` is conditional and applies only to PostgreSQL work on Supabase-like platforms; it never replaces the first-party method.

## External recommendations

`supabase-postgres` — optional, conditional on a PostgreSQL/Supabase stack, and must be evaluated against the target PostgreSQL version. It is not required and is never bundled.

Recommendations are optional, disabled by default and never bundled. If none apply, use official documentation and first-party guidance.

## Reference topics

- `references/measurement.md` — baseline fields, plan capture per engine, cache and data-volume declaration, percentile reporting.
- `references/index-design.md` — composite ordering, covering/partial/expression indexes, redundancy detection, write-cost model.
- `references/plan-reading.md` — node-by-node interpretation and estimate-versus-actual diagnosis.
- `references/pooling.md` — pool sizing, pooler modes, session-state hazards, saturation symptoms.
- `references/failure-modes.md` — regression, bloat, invalid concurrent index, plan flipping and recovery.

## Sources and discovery targets

- PostgreSQL documentation: `EXPLAIN`, statistics used by the planner, index types, `pg_stat_statements`, `auto_explain`, `ANALYZE` — https://www.postgresql.org/docs/ (verify version at authoring time).
- MySQL Reference Manual: `EXPLAIN` and `EXPLAIN ANALYZE`, optimizer statistics, InnoDB indexes, `performance_schema`, slow query log, connection handling — https://dev.mysql.com/doc/ (verify version at authoring time).
- SQLite documentation: `EXPLAIN QUERY PLAN`, query planner, indexes, `ANALYZE`, `PRAGMA optimize` — https://sqlite.org/docs.html (verify version at authoring time).
- MongoDB documentation: indexes, `explain`, aggregation pipeline optimization, query planner — https://www.mongodb.com/docs/ (verify server version at authoring time).
- Markus Winand, *Use The Index, Luke!* — https://use-the-index-luke.com/ (verify current edition at authoring time).
- Google SRE Book, chapters on monitoring and load balancing, for saturation and queueing context — https://sre.google/sre-book/.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve the read-only stance for shared and production databases, the requirement to find the real access pattern, to measure a baseline before proposing a change, to propose the smallest change, and to return the statement for the user to apply. Preserve "never add an index without naming its write cost."

`library/skills/db-migrate/SKILL.md` — preserve the warning that non-concurrent `CREATE INDEX` locks writes on large tables and that the concurrent form must be used where supported.

## Open questions

- Should the performance capability own a portable "plan evidence" record format shared by all four engine children?
- Where should pool sizing live when the pooler is a separate service (`pgbouncer`, ProxySQL) — here or in `backend-data-access`?
