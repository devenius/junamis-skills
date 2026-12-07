# Failure modes and recovery

## When to load this reference

Load when a query regressed after a deploy, a report spills or times out, a tuning change made things worse, or the evidence is ambiguous. Load it to avoid applying a fix before the cause is known.

## Triage table

| Symptom | Likely cause | First check |
|---|---|---|
| Plan changed after a deploy or migration | New statistics, index, constraint or query text | Compare plan JSON before and after; check `pg_stat_statements` timing |
| Sort or hash uses disk | Actual row count or width exceeds `work_mem` | `Sort Method`, `Batches`, `Memory Usage`, temp buffers |
| Estimate is wildly low | Stale statistics, correlation, function predicate | `pg_stats`, `last_analyze`, `EXPLAIN` estimated versus actual |
| New index ignored | Leading column, type/collation, partial predicate, expression mismatch | `Index Cond` versus `Filter`, `pg_get_indexdef` |
| Seq scan persists | Low selectivity or genuinely cheaper | Estimated rows versus table rows; do not force an index blindly |
| Fast in `psql`, slow in app | Generic plan, different parameters, pooler or round trips | `plan_cache_mode`, `pg_prepared_statements`, driver SQL |
| Timing varies run to run | Cache state, concurrency, parameter values | Repeat with declared cache state and same parameters |
| Write latency rose after read tuning | Too many or too wide indexes | Index count and size, HOT update rate, WAL volume |

## Plan regression after a change

A plan is not a contract. Row distributions, statistics, indexes, configuration and PostgreSQL major all influence it.

1. Preserve the old and new plan JSON and the settings used.
2. Find the first node whose estimate or strategy changed.
3. Ask what changed: `ANALYZE`, an index build, a constraint, a parameter value, `work_mem`, `enable_*`, a new major, or a code deploy.
4. Fix the estimate or access path. Do not start by disabling a scan type.
5. If a plan must be pinned temporarily, record why, who owns it and when it is reviewed. `pg_hint_plan` is an extension and is not available everywhere.

A migration that adds an index can change plans for unrelated queries; that is not automatically a bug, but it must be measured.

## Sort and hash spill

Spill appears as `Sort Method: external merge`, `Batches > 1` on a hash node, or `temp read`/`temp written` buffers.

| Cause | Evidence | Response |
|---|---|---|
| More rows than estimated | Actual rows far above `rows` | Fix statistics or predicate; do not only raise `work_mem`. |
| Wide rows | `width` and selected columns | Project fewer columns; avoid `SELECT *`. |
| Bad join order | Large intermediate before a later filter | Fix estimates, filter earlier, or restructure the query. |
| Genuinely large sort | Plan is otherwise sound and memory is the limit | Raise `work_mem` for the session or statement within a memory budget. |
| Hash table too large | `Batches`, `Memory Usage` | Increase `work_mem` cautiously or change the join strategy. |

Raising `work_mem` globally multiplies memory by concurrent sorts and hashes. A per-statement `SET LOCAL work_mem` is bounded and reversible. Record the value used.

## Stale or missing statistics

Signals: `reltuples = -1`, `last_analyze` is old relative to recent writes, `n_mod_since_analyze` is large, or a partitioned table's estimate is implausible.

```sql
SELECT relname, last_analyze, last_autoanalyze, n_mod_since_analyze
FROM pg_stat_user_tables
WHERE relname = 'orders';

ANALYZE public.orders;
```

If `ANALYZE` fixes the plan, the root cause is the analysis schedule, not the query. Escalate to `postgresql-operations` if autovacuum cannot keep up or a long transaction prevents cleanup.

If `ANALYZE` does not fix it, inspect correlation, MCVs and multi-column dependencies before adding an index. A predicate on a function needs expression statistics or a rewrite.

## The index did not help

Check in this order:

1. Is the condition in `Index Cond` or only in `Filter`? Only `Index Cond` constrains the index.
2. Does the query use the leading column? A composite index cannot seek on its second column alone.
3. Is the type or collation compatible? A cast on the column can prevent index use.
4. Is the index partial, and does the query imply its predicate?
5. Is the index valid (`indisvalid`) and ready (`indisready`)?
6. Is the estimated selectivity so low that a seq scan is genuinely cheaper?
7. Is the index on an expression that does not exactly match the query expression?

Do not add a second index with the same leading columns before answering these. Duplicate and prefix indexes add write cost without adding plans.

## Parallelism and JIT

Parallel plans appear as `Gather` or `Gather Merge`. Check `Workers Planned` versus `Workers Launched`: the server may launch fewer workers than planned under load.

- Parallelism helps large scans and aggregates, but adds startup cost and can hurt short queries.
- A parallel-unsafe or parallel-restricted function or expression can prevent or restrict a parallel plan.
- JIT compilation can help long, CPU-heavy queries and hurt short ones; thresholds are configuration, not universal truth.
- Do not change `max_parallel_workers_per_gather` or JIT thresholds globally from one plan. Measure the query and state the setting.

## Measurement traps

| Trap | Correction |
|---|---|
| One warm run | Repeat with declared cache state; compare medians, not a single sample. |
| Different parameters | Use the values from the incident and one contrasting value. |
| Different data volume | Measure on comparable row counts and distributions. |
| Cost read as time | Use actual time and wall-clock measurement. |
| Plan on an empty or tiny table | Seed representative data before concluding. |
| Concurrent load ignored | State concurrency; a plan measured alone may not reproduce under load. |
| `EXPLAIN ANALYZE` changed the data | Re-capture from a clean copy. |
| Reported without settings | Record `work_mem`, `shared_buffers`, `effective_cache_size`, `jit` and `plan_cache_mode`. |

## Recovery playbook

1. **Stop the harm.** Cancel a runaway statement only with approval; `pg_cancel_backend` is less destructive than `pg_terminate_backend`, but both affect a live session.
2. **Preserve evidence.** Save the query, parameters, plan JSON, settings, `pg_stat_statements` row and timestamps before changing anything.
3. **Revert the last change** if it is known and safe: drop the new index through a migration, restore the previous query, reset the setting.
4. **Fix the earliest cause.** Statistics before indexes, sargability before join hints, query shape before global planner settings.
5. **Re-measure and record.** A rollback is also a change; verify it restores the baseline.
6. **Report unverified work.** If the production plan cannot be reproduced, say so and leave the recommendation conditional.

Never claim a speedup, a plan shape or a row count that was not observed. A fabricated number is worse than an admitted gap.

## Sources

- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/using-explain.html
- PostgreSQL 19, *Statistics Used by the Planner*, accessed 2026-12-07: https://www.postgresql.org/docs/19/planner-stats.html
- PostgreSQL 19, *Performance Tips*, accessed 2026-12-07: https://www.postgresql.org/docs/19/performance-tips.html
- PostgreSQL 19, *Query Planning* configuration, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-query.html
- PostgreSQL 19, *Parallel Query*, accessed 2026-12-07: https://www.postgresql.org/docs/19/parallel-query.html
- PostgreSQL 19, *Just-in-Time Compilation*, accessed 2026-12-07: https://www.postgresql.org/docs/19/jit.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
