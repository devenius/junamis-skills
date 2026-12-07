---
name: postgresql-queries
description: "Use when a PostgreSQL query is slow, a plan must be explained, or an index is not being chosen: capture EXPLAIN safely, read plan nodes and estimate-versus-actual rows, diagnose statistics, sargability and join order, fix keyset pagination and prepared-statement plan caching, and re-measure one bounded change on representative data."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PostgreSQL queries

## Purpose and activation

Own PostgreSQL query analysis: collect plan evidence, locate the first bad estimate or access path, choose the smallest intervention, and prove it on representative data. The deliverable is a plan-backed diagnosis, the exact SQL or DDL change for the owner to apply, the expected observation, and the write/storage cost of any index.

Activate when:

- a query is slow and the request includes SQL, parameters and `EXPLAIN` output;
- the planner chooses a sequential scan despite an index, or a nested loop for a large row count;
- estimated rows differ from actual rows by an order of magnitude and join order or memory follows;
- a report spills to temp files, or a sort or hash aggregate dominates the plan;
- deep `OFFSET` pagination or a total count makes a page progressively slower;
- the same prepared statement is fast in `psql` and slow from the application;
- an index was added but the plan did not change, and the reason is unknown.

Do not activate for schema-wide index design, isolation and lock waits, or vacuum and bloat; those are separate decisions even when they share a table.

## When not to use

| Concern | Use instead |
|---|---|
| Adding a column, changing a type, designing keys or a whole index set | `postgresql-schema` |
| Lock waits, deadlocks, isolation anomalies, `SKIP LOCKED` queues | `postgresql-concurrency` |
| Dead tuples, autovacuum lag, bloat, wraparound, `VACUUM FULL` | `postgresql-operations` |
| `CREATE INDEX CONCURRENTLY` sequencing and deploy safety | `database-migrations` with this skill's index rationale |
| Generic measurement method and index-cost theory across engines | `database-performance` (planned) |
| N+1 queries, batching, ORM-generated SQL or connection pools | `backend-data-access` or the detected ORM skill |
| One SQL statement's syntax or result shape without a performance question | `sql` (planned) |
| Choosing the engine, provider or version | `postgresql` family |

## Project discovery

Record evidence before proposing a change. Do not infer the version, extension set or workload from the query text.

| Area | Evidence to collect |
|---|---|
| Version and settings | `SHOW server_version;`, `server_version_num`, managed-provider version, `work_mem`, `shared_buffers`, `effective_cache_size`, `plan_cache_mode`, `jit`, `track_io_timing`, `max_parallel_workers_per_gather`. |
| Extensions | `pg_stat_statements`, `auto_explain`, `pg_hint_plan`, `pg_trgm`; confirm with `pg_extension`, not assumption. |
| Workload | Call frequency, read/write mix, peak concurrency, p50/p95 latency budget, whether one slow execution or millions of fast ones is the problem. |
| Exact statement | SQL text from the application, bind values, prepared or ad-hoc, ORM expansion, transaction wrapper, `LIMIT` and ordering. |
| Plan evidence | `EXPLAIN` or `EXPLAIN (ANALYZE, BUFFERS)` output in text or JSON, settings used, cache state, whether the statement was read-only. |
| Data shape | Row estimates per table, NULL fraction, distinct counts, correlation, partition count, TOASTed columns, growth and retention. |
| Indexes | Definitions, columns, predicate, operator class, size, `pg_stat_user_indexes.idx_scan`, invalid or duplicate indexes. |
| Environment | Production, replica, restored copy or container; hardware, storage, concurrent load, warm or cold cache. |
| Acceptance | The observation that would count as fixed: plan shape, actual rows, buffers, temp spill or wall time, measured the same way twice. |

Version gates: `EXPLAIN (GENERIC_PLAN)` exists in PostgreSQL 16 and later; CTE inlining, incremental sort, JIT defaults, parallel behavior and statistics on partitioned tables differ by release. Check the target major and cite the matching documentation. Never quote a default without confirming it on the server.

## Workflow

1. **Get the exact statement and parameters.** Recover the application's SQL after ORM expansion. Record bind values, call frequency and whether the statement runs in a transaction or through a pooler. A query that is slow once and a query that is slow a million times need different fixes.
2. **Capture a safe baseline.** Plain `EXPLAIN` is read-only. `EXPLAIN ANALYZE` executes the statement; use it only on a copy, a replica, or a read-only statement with explicit approval. Record `FORMAT JSON`, settings and cache state.
3. **Locate the first divergence.** Walk the plan from the inside out. Find the node where estimated rows versus actual rows differ most, and where buffers, temp blocks or loops concentrate. Fix the earliest wrong estimate, not the loudest leaf.
4. **Classify the cause.** Use the table below. One cause is usually primary; do not propose an index for a statistics problem or a statistics fix for a lock wait.
5. **Inspect indexes and statistics.** List candidate indexes with columns, predicate, operator class and usage. Check `pg_stats` for `n_distinct`, `most_common_vals`, histogram bounds and `correlation`, then confirm `ANALYZE` is current.
6. **Choose the smallest intervention.** Make the predicate sargable, add or reorder one index, raise one statistics target, add extended statistics, change the pagination or isolate the plan-caching problem. Plan forcing is a last resort with a review date.
7. **Cost the change.** State index size, write amplification, WAL, cache pressure, maintenance and any lock taken at creation. Prefer removing a redundant index to adding another.
8. **Re-measure on representative data.** Run the same statement twice on comparable volume and cardinality, with the same settings. Compare plan shape, actual rows, buffers, temp spill and wall time; declare what was not measured.
9. **Return, do not apply.** Give the exact SQL/DDL, the expected plan change and a rollback; hand index DDL to `postgresql-schema` and sequence creation through `database-migrations` with `CONCURRENTLY` where supported.
10. **Report.** Baseline, diagnosis, change, evidence, cost, rollback, residual risk and unverified assumptions.

### Evidence capture

| Form | Executes the query? | Use for |
|---|---|---|
| `EXPLAIN` | No | Production baseline, plan shape, estimated rows and cost. |
| `EXPLAIN (COSTS OFF)` | No | Sharing a plan without inviting cost-as-time readings. |
| `EXPLAIN (ANALYZE, BUFFERS)` | Yes | A copy or approved read-only statement; actual rows, loops, buffers and temp. |
| `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` | Yes | Machine comparison of two plans and settings. |
| `EXPLAIN (GENERIC_PLAN)` | No | Checking the generic plan of a prepared statement on a supporting major. |
| `auto_explain` | Yes, sampled | Capturing slow plans in context with `log_min_duration`. |

Never treat cost units as milliseconds. Cost is an arbitrary planner unit; time comes from measured execution.

### Diagnosis order

| Signal | First hypothesis | Confirm with |
|---|---|---|
| Seq scan on a selective predicate | Predicate not sargable, missing index, or stale statistics | Compare `rows` estimate with actual; inspect expression, cast and collation. |
| Index exists but is unused | Type mismatch, function on column, leading-column order, or low selectivity | `EXPLAIN` predicates, index definition, `pg_stats`. |
| Nested loop with many loops | Underestimated outer row count | `actual rows × loops` versus estimate; check join column statistics. |
| Sort or hash spills | `work_mem` too small for the actual row width/count, or bad join order | `Sort Method`, `Batches`, temp read/written buffers. |
| Big estimate error on correlated columns | Per-column independence assumption | `pg_stats.correlation`, `CREATE STATISTICS (dependencies, ndistinct, mcv)`. |
| Fast in `psql`, slow in the app | Generic plan, different parameters, pooler session state, or extra round trips | `plan_cache_mode`, `EXPLAIN (GENERIC_PLAN)`, driver prepare settings. |
| Deep page gets slower | `OFFSET` rescans and discards rows | Compare plans at page 1 and page 100k; check ordering index. |

## Correctness, security, performance and operability

### Correctness

- The plan must be captured from the same statement, parameters and settings as the problem; a plan from a different query proves nothing.
- `actual rows` is the average per loop. Multiply by `loops` before comparing with an estimate or sizing memory.
- An index that enforces a constraint is not removable because it looks unused; check constraints and uniqueness first.
- Row estimates come from statistics, not from truth. `ANALYZE` after a bulk change, and treat partitioned-parent statistics as version-dependent.
- A query rewrite must preserve `NULL` semantics, ordering and duplicate behavior, not only return a similar-looking result.

### Security

- Treat SQL, parameter values and plan output as sensitive. They can contain tenant identifiers, personal data and literals; redact before sharing outside the incident.
- `EXPLAIN ANALYZE` on a write can persist changes and fire triggers. Refuse it on production writes; offer plain `EXPLAIN`, a transaction that is explicitly rolled back only when side effects are understood, or a copy.
- `auto_explain` and `pg_stat_statements` retain query text. Confirm access to those views and the retention policy before enabling more logging.
- Do not paste connection strings, credentials or full result sets into a plan report.

### Performance

- Measure a baseline before changing anything, and re-measure the same way. A single warm run or a plan on tiny data is not evidence.
- Every index costs writes, WAL, cache and vacuum work. A covering index can avoid heap reads but widens the index; state the trade.
- Statistics targets and extended statistics cost `ANALYZE` time and catalog space; raise them only for columns that demonstrably misestimate.
- Prefer a bounded query change to a global planner setting. `enable_seqscan = off` and `pg_hint_plan` mask causes and travel poorly across versions and providers.
- Set `work_mem` per session or per statement for a known spill; do not raise it globally without a memory budget for concurrent sorts and hashes.

### Operability

- Keep production review read-only unless an approved copy exists. Do not run unbounded `EXPLAIN ANALYZE` on a primary during peak load.
- Record the server major, extension availability, cache state, concurrency and whether the plan came from a replica. A plan that cannot be reproduced is an anecdote.
- Index creation can block writes. Use `CONCURRENTLY` where supported, check for invalid indexes, and schedule it as a migration.
- Watch `pg_stat_statements` for regressions after a deploy, statistics change or data growth; plans legitimately change as distributions change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `EXPLAIN ANALYZE` on a production write | Rows changed, triggers fired, locks held | Stop; assess side effects; roll back only if the whole effect is known; prefer plain `EXPLAIN` or a copy. |
| Cost read as time | "The cost is 40,000 ms" | Correct the unit; use actual time, buffers and measured wall time. |
| Blaming the index | A good index is ignored because estimates are wrong | Fix statistics or the predicate first; re-check the plan. |
| Duplicate or prefix index | New index adds writes but no plan change | Compare definitions and usage; remove the redundant one through a migration. |
| Wrong composite order | Equality columns after a range column | Order by equality, then ordering, then range; re-measure. |
| Over-indexing | Write latency and WAL rise after tuning reads | Remove unused or duplicate indexes with `idx_scan` evidence and an owner. |
| Deep `OFFSET` | Later pages scan and discard growing row counts | Keyset pagination with a stable tiebreaker; bounded `LIMIT`. |
| Generic-plan trap | One parameter set is fast, another is slow | Check `plan_cache_mode` and driver prepare behavior; use custom plans or split statements. |
| Stale partitioned statistics | Parent estimate ignores partitions or recent load | `ANALYZE` the partitions and parent as the major requires; verify with `EXPLAIN`. |
| Plan forcing as policy | Settings accumulate and no one knows why | Remove hints and scan disables; document any exception with an expiry and owner. |
| Fabricated improvement | "This is 10× faster" without a measurement | Retract; re-measure or report the change as unverified. |

Recovery order: stop the unsafe statement, preserve the plan and settings, correct the measurement, then fix the earliest cause. If the server, schema or workload cannot be inspected, report `blocked`, name the missing evidence and leave the recommendation conditional.

## Verification and completion criteria

- **Plan captured safely:** state the form used, whether it executed, the environment, settings and cache state.
- **Estimate versus actual:** quote the node, estimated rows, actual rows and loops that justify the diagnosis; do not paraphrase invented output.
- **Change is measured:** run baseline and candidate on comparable data twice; compare plan shape, buffers, temp and wall time.
- **Cost is stated:** index size and write/storage impact, statistics maintenance, or the reason no DDL is needed.
- **Rollback exists:** the reverse DDL or query change, and who applies it.
- **Version evidence:** server major and extension support recorded for every version-dependent option.
- **Report boundary:** name what was not measured and what remains an assumption. Never claim a speedup or a check that was not run.

Complete when the first divergent node or access-path cause is identified with quoted evidence, the smallest change is specified exactly, it has been re-measured on representative data or explicitly marked unverified, and index cost plus rollback are stated.

## Related first-party skills

Load only what the task needs. Batch siblings are ready; planned cross-domain skills are marked.

| Skill | Load when | Boundary |
|---|---|---|
| `postgresql` | Version, provider, role or shared rules are unresolved | Family entry point |
| `postgresql-schema` | The fix needs index DDL, a type change or a constraint | Schema and DDL ownership; this skill supplies the query evidence |
| `postgresql-concurrency` | Waits, locks, deadlocks or long transactions confound the timing | Isolation and locking |
| `postgresql-operations` | Dead tuples, bloat, autovacuum or xmin horizon dominate | Maintenance and capacity |
| `database-migrations` | An index or rewrite ships to a live system | `CONCURRENTLY`, sequencing and rollback |
| `database-performance` (planned) | Cross-engine measurement or generic index-cost method is needed | Method; this skill owns PostgreSQL plan evidence |
| `backend-data-access` | The single query is fine but the application issues it hundreds of times | N+1, batching and repository shape |
| `backend-performance` | Latency budget spans the request, cache and database | End-to-end performance |
| `sql` (planned) | Statement construction or dialect syntax is the question | Language-level SQL |
| `observability` (planned) | Slow-query capture, dashboards or alerting must be built | Telemetry and alert policy |

## External recommendations

None. A PostgreSQL tuning blog, extension or hint pack is not a substitute for reading the actual plan and `pg_stats`. No external skill is required, bundled or enabled by default; first-party fallback is this skill and the PostgreSQL 19 documentation below.

## Sources

- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/using-explain.html
- PostgreSQL 19, *Statistics Used by the Planner*, accessed 2026-12-07: https://www.postgresql.org/docs/19/planner-stats.html
- PostgreSQL 19, *Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes.html
- PostgreSQL 19, *Index-Only Scans and Covering Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-index-only-scans.html
- PostgreSQL 19, *Query Planning* configuration (`plan_cache_mode`, `enable_*`, `work_mem`), accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-query.html
- PostgreSQL 19, *`pg_stat_statements`*, accessed 2026-12-07: https://www.postgresql.org/docs/19/pgstatstatements.html
- PostgreSQL 19, *`auto_explain`*, accessed 2026-12-07: https://www.postgresql.org/docs/19/auto-explain.html
- PostgreSQL 19, *Parallel Query*, accessed 2026-12-07: https://www.postgresql.org/docs/19/parallel-query.html
- PostgreSQL 19, *Just-in-Time Compilation*, accessed 2026-12-07: https://www.postgresql.org/docs/19/jit.html
- Markus Winand, *Use The Index, Luke!* — pagination and sargability, accessed 2026-12-07: https://use-the-index-luke.com/

## Reference map

| File | Load when |
|---|---|
| [EXPLAIN and plan nodes](references/explain.md) | Capturing a plan, reading node types, JSON fields, `actual rows × loops`, `auto_explain` |
| [Statistics and estimates](references/statistics.md) | Diagnosing misestimates, `pg_stats`, targets, extended statistics, partitioned statistics |
| [Index selection](references/index-selection.md) | Sargability, composite order, partial, expression and covering indexes, cost |
| [Joins and pagination](references/joins-and-pagination.md) | Join strategy, join order, keyset pagination and count alternatives |
| [Plan caching](references/plan-caching.md) | Generic versus custom plans, `plan_cache_mode` and driver prepare behavior |
| [Failure modes](references/failure-modes.md) | Regressions, spill, stale statistics and recovery after a bad change |
| [Sources and version notes](references/sources.md) | Confirming a claim against the installed major and official documentation |
