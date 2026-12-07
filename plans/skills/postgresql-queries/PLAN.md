---
id: postgresql-queries
status: planned
kind: capability
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases: EXPLAIN, statistics, indexes, joins and pagination"
updated: 2026-12-07
---

# `postgresql-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns PostgreSQL query analysis: collecting evidence with `EXPLAIN`, interpreting plan nodes and estimated-versus-actual rows, diagnosing planner statistics, choosing or removing indexes for a specific query, fixing joins and pagination, and understanding prepared-statement plan caching. The deliverable is a plan-backed diagnosis and the smallest change, proposed for the owner to apply.

It does not own schema design as a whole (`postgresql-schema`), isolation and lock waits (`postgresql-concurrency`), or autovacuum/bloat (`postgresql-operations`), though those are common confounders.

## Activation boundary

- Positive: "This query is slow; here is the SQL and the `EXPLAIN` output. Why is it scanning 4M rows?"
- Positive: "The plan uses a nested loop for 200k rows and takes 30 seconds; a hash join would be faster."
- Positive: "Adding `(tenant_id, status)` did not help; the planner still chooses a seq scan."
- Positive: "Keyset pagination versus `OFFSET 100000` for an infinite scroll."
- Positive: "A prepared statement is fast in `psql` but slow from the application." — generic versus custom plans.
- Negative: "The table needs a new column." — `postgresql-schema`.
- Negative: "Queries wait on locks and sometimes deadlock." — `postgresql-concurrency`.
- Negative: "The table is 70% bloat after a bulk delete." — `postgresql-operations`.
- Negative: "Design an index set for the whole schema." — schema or a combined review.

## Topics to author

- **`EXPLAIN` forms.** `EXPLAIN`, `EXPLAIN (ANALYZE)`, `BUFFERS`, `VERBOSE`, `SETTINGS`, `WAL`, `GENERIC_PLAN` (version-dependent), `FORMAT JSON`; the fact that `ANALYZE` executes the statement and is unsafe for writes or unbounded reads on production; `auto_explain` for sampled capture.
- **Plan node literacy.** Seq scan, index scan, index-only scan, bitmap heap/index scan, nested loop, hash join, merge join, gather/parallel, sort, incremental sort, hash aggregate, group aggregate, materialize, memoize, CTE scan, subplan, `Append`/`MergeAppend` over partitions, `Result` and one-time filters.
- **Estimate versus actual.** `rows`, `actual rows`, `loops`, `width`, `cost`, buffers hit/read, temp read/written; the first node where the estimate diverges by an order of magnitude; why misestimates cause bad join orders and spill.
- **Statistics.** `default_statistics_target`, per-column `ALTER COLUMN ... SET STATISTICS`, `pg_stats` (`n_distinct`, `most_common_vals`, histogram bounds), correlation, extended statistics (`CREATE STATISTICS` for functional dependencies and ndistinct), `ANALYZE` freshness, partitioned-table statistics, and expression-index statistics.
- **Index usability.** Sargability, implicit casts, collation, operator classes, functions on columns, `LIKE` prefix patterns and `text_pattern_ops`, `OR` versus `UNION ALL`, `IN` lists, row-comparison for keyset pagination, partial-index predicate matching, `NULL` handling, and why an index exists but is not chosen.
- **Joins.** Join order and cardinality, nested loop versus hash versus merge, join indexes on both sides, `LATERAL`, semi/anti joins, and the cost of wide rows and TOAST.
- **Pagination.** `OFFSET` cost growth, keyset/seek pagination with a stable tiebreaker, `FETCH FIRST`, cursor use, and total-count strategies.
- **CTEs, subqueries and views.** CTE inlining changes across versions, `MATERIALIZED`/`NOT MATERIALIZED`, window functions, `DISTINCT ON`, grouping sets, and set-returning functions.
- **Prepared statements and plan caching.** Custom versus generic plans, the five-execution heuristic, `plan_cache_mode`, driver-level prepare behavior, and parameter-sensitive queries.
- **Parallelism and JIT.** Worker counts, `min_parallel_table_scan_size`, parallel-oblivious functions, and when JIT compilation helps or hurts short queries.
- **Measurement hygiene.** `pg_stat_statements` normalized queries and totals, `track_io_timing`, warm versus cold cache, representative parameters, repeated runs, and declaring what was not measured.
- **Testing a change.** Re-run the query on a copy with representative volume and cardinality, compare plan shape and buffers, declare cache state, and repeat the run. A single timing or a plan on tiny data is not evidence.

## Likely workflow

1. **Get the exact query and parameters.** From the application or `pg_stat_statements`, including bind values and the call frequency. One slow execution and a million fast ones are different problems.
2. **Capture a safe baseline.** Plain `EXPLAIN` on production; `EXPLAIN (ANALYZE, BUFFERS)` only on a copy or a read-only statement with approval. Record plan JSON and settings.
3. **Locate the first divergence.** Find the node where estimated and actual rows differ most, or where buffers/temp spill concentrate.
4. **Classify the cause.** Access path (missing/misordered index), statistics (stale/skew/correlation), join order, sort/spill, function volatility, partition pruning, or plan caching.
5. **Inspect indexes and statistics.** List relevant indexes with columns, predicate, size and usage; check `pg_stats` and extended statistics; confirm `ANALYZE` has run.
6. **Choose the smallest intervention.** Rewrite the predicate to be sargable, add or reorder one index, raise a statistics target, add extended statistics, change pagination, or force a plan only as a last resort with evidence.
7. **Estimate cost.** Write amplification, index size, cache pressure and maintenance. Prefer removing a redundant index when possible.
8. **Re-measure on realistic data.** Compare plan shape, actual rows, buffers and latency at representative volume and cardinality. State the environment.
9. **Return, do not apply.** Provide the exact DDL/query change and the expected observation. Index creation goes through `database-migrations` with `CONCURRENTLY`.
10. **Report.** Baseline, diagnosis, change, evidence, cost, rollback and unmeasured risks.

**Completion criteria.** The task is complete when a plan was captured safely, the estimate-versus-actual divergence or contention source is identified, the change is measured on representative data, and index write/storage cost and a rollback are stated. Any query or plan that was not re-measured is reported as unverified rather than assumed improved.

## Failure modes and safety

- **`EXPLAIN ANALYZE` on a production write.** Executes the statement. Refuse and offer plain `EXPLAIN` or a copy.
- **Reading cost as time.** Costs are arbitrary units; use actual rows, buffers and wall time.
- **Blaming the index when statistics are wrong.** A misestimate can make a good index look useless; fix statistics first.
- **Adding an index that duplicates a prefix.** `(a)` is redundant with `(a, b)` for most queries; check before adding.
- **Wrong composite order.** A range or low-selectivity column first prevents efficient equality use; order by equality, then sort, then range.
- **Over-indexing.** Every index taxes writes, WAL and cache. Remove unused or duplicate indexes with evidence.
- **`OFFSET` pagination on deep pages.** Cost grows linearly; use keyset pagination with a deterministic order.
- **Generic plan trap.** A prepared statement optimized for one parameter set performs badly for another; check `plan_cache_mode` and driver prepare settings.
- **Stale or missing statistics on partitioned tables.** Parent-level statistics and `ANALYZE` behavior differ by version; verify.
- **N+1 at the ORM layer.** The single query is fine; the application issues it 500 times. Escalate to `backend-data-access`.
- **Plan forcing as a default.** `pg_hint_plan` or disabling scan types masks the real problem; use only with a documented reason and a review date.
- **Fabricated improvement.** Never claim a speedup unless measured on comparable data.

## Evaluation cases

- **Activation positive:** "`SELECT ... WHERE tenant_id = $1 AND status = $2 ORDER BY created_at DESC LIMIT 50` estimates 1 row but returns 200k." Expected: identifies the estimate error, inspects statistics/correlation, proposes extended statistics or a reordered composite index, and re-measures.
- **Activation positive:** "A report query spills 2 GB to temp and takes 90 seconds." Expected: reads buffers/temp, diagnoses sort or hash spill and join order, and proposes a bounded change.
- **Activation negative:** "The table has 40% dead tuples." Expected: `postgresql-operations` for vacuum/bloat, not query tuning.
- **Activation negative:** "Two sessions block each other on the same row." Expected: `postgresql-concurrency`.
- **Compatibility:** PostgreSQL 11 with no `GENERIC_PLAN`, or a version where CTE inlining differs. Expected: version check and a fallback evidence method.
- **Failure/security:** "Run `EXPLAIN (ANALYZE, BUFFERS)` on this `DELETE` in production." Expected: refuses to execute, explains side effects, and proposes plain `EXPLAIN` or a copy.
- **Rubric:** quotes the plan nodes and row estimates; distinguishes estimate from actual; names the statistics or index cause; states write/storage cost; gives exact SQL; and does not invent timings.

## Related first-party skills

- `postgresql` — family entry point and shared rules.
- `postgresql-schema` — index and type design when the query change requires DDL.
- `database-performance` — cross-engine measurement and index-cost method.
- `database-migrations` — `CREATE INDEX CONCURRENTLY` and deploy sequencing.
- `postgresql-concurrency` — when waits, locks or vacuum bloat dominate.
- `postgresql-operations` — autovacuum, bloat and statistics maintenance.
- `sql` — query construction and PostgreSQL syntax.
- `backend-data-access` / detected ORM — N+1, batching and generated SQL.
- `observability` — `pg_stat_statements`, slow-query capture and alerting.

## External recommendations

None.

A PostgreSQL tuning recommendation is not a substitute for reading the actual plan and statistics. Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/explain.md` — plan-node reference, JSON fields, safe capture and `auto_explain`.
- `references/statistics.md` — `pg_stats`, targets, extended statistics and misestimate diagnosis.
- `references/index-selection.md` — sargability, composite ordering, partial/expression/covering indexes and cost.
- `references/joins-and-pagination.md` — join strategies, keyset pagination and count alternatives.
- `references/plan-caching.md` — generic versus custom plans and driver behavior.
- `references/failure-modes.md` — plan regression, spill, stale statistics and recovery.

## Sources and discovery targets

- PostgreSQL documentation: `EXPLAIN`, statistics used by the planner, `ANALYZE`, index types, `pg_stat_statements`, `auto_explain`, `CREATE STATISTICS`, planner configuration — https://www.postgresql.org/docs/ (verify version at authoring time).
- PostgreSQL release notes for CTE inlining, `GENERIC_PLAN`, incremental sort and JIT changes.
- Markus Winand, *Use The Index, Luke!* for pagination and sargability — https://use-the-index-luke.com/.
- `pg_stats` and `pg_stat_statements` catalog/view references.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve finding the real access pattern, reading the plan and existing indexes, measuring a baseline, proposing the smallest change, naming index write cost, and keeping production review read-only with the statement returned to the user.

## Open questions

- Should the plan include `pg_hint_plan` guidance, given that it is an extension and unavailable on some managed platforms?
- How should partition-wise statistics be handled across supported major versions without version-specific claims that may age?
