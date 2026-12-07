# EXPLAIN and plan nodes

## When to load this reference

Load when capturing an execution plan, choosing between `EXPLAIN` forms, reading a node tree, comparing estimated and actual rows, or setting up sampled plan capture with `auto_explain`. Load it before quoting any plan output or proposing a change from a plan.

## Safe capture first

`EXPLAIN` plans without running. `EXPLAIN ANALYZE` runs the statement, including writes, triggers and function side effects; decide the form before touching production.

| Form | Runs the statement | Safe default |
|---|---|---|
| `EXPLAIN SELECT ...` | No | Production baseline for any read. |
| `EXPLAIN (COSTS OFF) SELECT ...` | No | Sharing plan shape without cost-as-time confusion. |
| `EXPLAIN (ANALYZE, BUFFERS) SELECT ...` | Yes | A restored copy, a replica, or an approved read-only statement. |
| `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT ...` | Yes | Capturing two plans for comparison and archiving settings. |
| `EXPLAIN (GENERIC_PLAN) SELECT ... $1` | No | Inspecting a generic plan on a major that supports it. |
| `EXPLAIN (ANALYZE) UPDATE/DELETE/INSERT ...` | Yes, and commits changes unless wrapped | Do not run on production. Use plain `EXPLAIN`, or a copy. |

```sql
-- Read-only baseline; record the settings alongside the output.
EXPLAIN (COSTS OFF)
SELECT id, status, created_at
FROM orders
WHERE tenant_id = $1 AND status = $2
ORDER BY created_at DESC
LIMIT 50;

-- On a copy only: actual rows, loops, buffers and spill.
EXPLAIN (ANALYZE, BUFFERS, VERBOSE, FORMAT JSON)
SELECT ...;
```

A transaction wrapper does not make `EXPLAIN ANALYZE` safe for writes: sequences, external trigger effects and locks still occur. Roll back only when the full side-effect set is understood.

Record with every capture: server major, database, whether the statement executed, the parameter values, `work_mem`, `shared_buffers`, `effective_cache_size`, `jit`, `plan_cache_mode`, `track_io_timing`, concurrent load and cache warmth.

## Read the tree in the right order

The output is a tree; indentation shows children feeding a parent. Read from the innermost nodes outward, but diagnose the **earliest** node whose estimate is wrong. A bad estimate near the leaves propagates into join order, memory and spill decisions higher up.

1. Find scans and their estimated versus actual rows.
2. Multiply `actual rows` by `loops` at every node; `actual rows` is a per-loop average.
3. Look for `Rows Removed by Filter` that dwarf returned rows: the scan read far more than it kept.
4. Follow the join order; ask whether the outer side was estimated correctly.
5. Check sorts and hashes for `external`, `Batches > 1`, or temp blocks.
6. Compare `Buffers` with the table and index sizes to see whether the plan is cache-resident.

## Node reference

| Node | What it does | Fields that matter |
|---|---|---|
| `Seq Scan` | Reads the table heap sequentially | `Rows Removed by Filter`, `Filter`, buffers |
| `Index Scan` | Walks a btree and fetches heap tuples | `Index Cond`, `Filter`, `Rows Removed by Filter` |
| `Index Only Scan` | Answers from the index when the visibility map allows | `Heap Fetches` — high values mean vacuum/visibility lag |
| `Bitmap Index Scan` | Builds a bitmap of matching tuple locations | `Index Cond`; good for medium selectivity and `OR` |
| `Bitmap Heap Scan` | Reads heap pages in physical order from the bitmap | `Recheck Cond`, `Rows Removed by Filter`, lossy bitmap |
| `Nested Loop` | For each outer row, probes the inner side | `loops`, inner `Index Cond`; explodes when outer rows are underestimated |
| `Hash Join` | Builds a hash from one input, probes with the other | `Hash Cond`, `Batches`, `Memory Usage`, `HashAggregate` spill |
| `Merge Join` | Merges two sorted inputs | `Merge Cond`, sort cost on both sides |
| `Sort` | Sorts rows, in memory or on disk | `Sort Method`, `Sort Space Type`, `Sort Space Used` |
| `Incremental Sort` | Sorts groups already partially ordered | `Presorted Key`, `Full-sort Groups` |
| `HashAggregate` | Hashed grouping | `Group Key`, `Batches`, `Memory Usage`, disk spill |
| `GroupAggregate` | Sorted grouping | `Group Key`; requires sorted input |
| `Gather` / `Gather Merge` | Collects parallel workers | `Workers Planned`, `Workers Launched` |
| `Materialize` | Caches an inner result for repeated scans | `loops` on the child versus parent |
| `Memoize` | Caches parameterized inner results | `Cache Key`, `Hits`, `Misses`, `Evictions` |
| `CTE Scan` | Reads a CTE result | Whether the CTE was inlined or materialized |
| `SubPlan` | Executes a correlated subplan | `loops`; often a hidden N+1 inside one statement |
| `Append` / `Merge Append` | Combines partitions or `UNION ALL` branches | Which partitions were pruned |
| `Result` | Computes an expression or a one-time filter | `One-Time Filter`; can indicate impossible predicates |
| `Limit` | Stops after N rows | Whether the child is bounded or fully executed |
| `ModifyTable` | Applies inserts, updates or deletes | `Actual Rows`, triggers, `WAL` when requested |

## Estimate versus actual

| Field | Meaning | Common mistake |
|---|---|---|
| `cost=startup..total` | Arbitrary planner units, not milliseconds | Reading total cost as time |
| `rows` | Planner estimate for this node | Comparing it with per-loop actual rows without `loops` |
| `actual rows` | Average rows returned per loop | Forgetting to multiply by `loops` |
| `actual time` | Average milliseconds per loop | Comparing a per-loop number with total wall time |
| `width` | Estimated average row width in bytes | Ignoring it when judging sort and hash memory |
| `Buffers: shared hit/read` | Pages found in or read into shared buffers | Calling reads "disk I/O" without `track_io_timing` |
| `temp read/written` | Temporary file blocks for sorts, hashes, materialization | Missing spill because only time was inspected |
| `Rows Removed by Filter` | Rows scanned then discarded | Sizing an index without this number |

A useful rule: investigate when estimated and actual rows differ by roughly an order of magnitude at a node that drives join order or memory, or when a node with a large `loops` count is repeatedly re-executed. Do not demand exact equality; the planner samples.

## JSON fields worth extracting

`FORMAT JSON` is stable enough to diff and archive. Useful keys under `Plan`:

| Key | Use |
|---|---|
| `Node Type`, `Relation Name`, `Alias` | Identify the operation and object |
| `Startup Cost`, `Total Cost`, `Plan Rows`, `Plan Width` | Compare planner expectations |
| `Actual Rows`, `Actual Loops`, `Actual Total Time` | Compute total rows and time per node |
| `Filter`, `Index Cond`, `Recheck Cond`, `Hash Cond`, `Merge Cond` | See what the executor actually tested |
| `Rows Removed by Filter` | Quantify wasted scan work |
| `Shared Hit Blocks`, `Shared Read Blocks`, `Temp Read Blocks`, `Temp Written Blocks` | Diagnose cache and spill |
| `Sort Method`, `Sort Space Type`, `Sort Space Used` | Distinguish memory and disk sorts |
| `Hash Buckets`, `Batches`, `Memory Usage` | Detect hash spill and undersizing |
| `Workers Planned`, `Workers Launched` | See whether parallelism materialized |
| `Heap Fetches` | Visibility-map health for index-only scans |
| `WAL Records`, `WAL FPI`, `WAL Bytes` | Write volume when `EXPLAIN (ANALYZE, WAL)` is used on a copy |
| `Settings` | Settings that differ from defaults, when `SETTINGS` is requested |

Top-level keys include `Planning Time`, `Execution Time`, `Triggers` and `JIT`. A plan without `ANALYZE` has estimates but no actuals; a plan with `ANALYZE` can change data and timing under load.

## Sampled capture with auto_explain

`auto_explain` logs plans of statements slower than a threshold without changing application SQL. It is an extension and must be loaded, often via `session_preload_libraries` or `shared_preload_libraries`; availability differs on managed services.

```sql
LOAD 'auto_explain';
SET auto_explain.log_min_duration = '500ms';   -- choose from the workload, not a copied number
SET auto_explain.log_analyze = on;             -- adds actual rows and time
SET auto_explain.log_buffers = on;
SET auto_explain.log_nested_statements = on;
SET auto_explain.sample_rate = 0.1;            -- sample, do not log every execution
```

`log_analyze` has the same execution and overhead implications as `EXPLAIN ANALYZE`, and it logs parameter values only when configured to. Confirm the provider permits the extension and that log retention and access are appropriate before enabling it.

## Sources

- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/using-explain.html
- PostgreSQL 19, *EXPLAIN* SQL reference, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-explain.html
- PostgreSQL 19, *auto_explain*, accessed 2026-12-07: https://www.postgresql.org/docs/19/auto-explain.html
- PostgreSQL 19, *Query Planning* configuration, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-query.html
- PostgreSQL 19, *Parallel Query*, accessed 2026-12-07: https://www.postgresql.org/docs/19/parallel-query.html
