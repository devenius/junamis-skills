# Sources and version notes

## When to load this reference

Load when confirming a version-dependent claim, choosing the exact documentation page for a statement or view, or checking a feature before recommending it. Load it before citing a default, an `EXPLAIN` option or a statistics feature.

## Verification method

1. Read the server major: `SHOW server_version;` and `SHOW server_version_num;`.
2. Read the managed-provider version, because a provider may lag or patch differently.
3. Check extensions: `SELECT extname, extversion FROM pg_extension;`.
4. Read the matching official page under `https://www.postgresql.org/docs/<major>/`.
5. Record the major, page and access date next to the claim.

Do not apply a page for one major to another without checking the introduction date. The PostgreSQL documentation marks features as added in release notes, but the syntax page for the installed major is the safer reference.

## Official pages

| Topic | Page | Use for |
|---|---|---|
| Plan capture | `using-explain.html` | Reading nodes, actual rows, buffers, caveats |
| `EXPLAIN` syntax | `sql-explain.html` | Options, `FORMAT`, `GENERIC_PLAN`, `WAL`, `SETTINGS` |
| Planner statistics | `planner-stats.html` | Selectivity, targets, extended statistics concepts |
| `pg_stats` | `view-pg-stats.html` | Column meanings and values |
| `ANALYZE` | `sql-analyze.html` | Sampling and statistics collection |
| Extended statistics | `sql-createstatistics.html` | `dependencies`, `ndistinct`, `mcv`, expression forms |
| Indexes | `indexes.html` and `indexes-*.html` | Types, multicolumn, partial, expression, covering, operator classes |
| `CREATE INDEX` | `sql-createindex.html` | `CONCURRENTLY`, `INCLUDE`, `USING`, `WITH` |
| Planner configuration | `runtime-config-query.html` | `plan_cache_mode`, `enable_*`, `work_mem`, parallel and JIT costs |
| Resource configuration | `runtime-config-resource.html` | `work_mem`, `shared_buffers`, `effective_cache_size` |
| Statement statistics | `pgstatstatements.html` | Normalized queries, timings, buffers, temp, WAL |
| Sampled plans | `auto-explain.html` | `log_min_duration`, `log_analyze`, `sample_rate` |
| Parallel query | `parallel-query.html` | Workers, parallel-safe functions, settings |
| JIT | `jit.html` | When compilation is considered and its costs |
| Prepared statements | `sql-prepare.html`, `sql-execute.html` | `PREPARE`, `EXECUTE`, parameter types |
| Prepared-statement catalog | `view-pg-prepared-statements.html` | Generic and custom plan counters |
| Activity monitoring | `monitoring-stats.html` | `pg_stat_activity`, `pg_stat_user_tables`, progress views |
| Pagination and locking | `sql-select.html` | `LIMIT`, `OFFSET`, `FETCH FIRST`, row locking |
| Cursors | `sql-declare.html` | Portal scope and `WITH HOLD` |

The canonical index is `https://www.postgresql.org/docs/19/`. Pages exist under the same names for other supported majors; swap the major segment only after confirming the page and feature exist there.

## Version-sensitive features

| Feature | Introduced (verify on target) | Consequence |
|---|---|---|
| JIT compilation | 11 | Older majors ignore JIT settings; plan output differs. |
| Parallel hash join | 11 | Hash-join plans on older majors may not be parallel. |
| CTE inlining and `MATERIALIZED` | 12 | A CTE may be inlined or materialized differently; do not assume a fence. |
| `plan_cache_mode` | 12 | Older majors rely on the automatic heuristic only. |
| `CREATE STATISTICS ... (mcv)` | 12 | MCV extended statistics unavailable before it. |
| Incremental sort | 13 | Presorted input may avoid a full sort only on newer majors. |
| Expression statistics | 14 | `CREATE STATISTICS` on expressions is version-gated. |
| `Memoize` node | 14 | Parameterized inner results may be cached only on newer majors. |
| `EXPLAIN (GENERIC_PLAN)` | 16 | Older majors need `EXPLAIN EXECUTE` and counter inspection. |
| `EXPLAIN (MEMORY)` / `SERIALIZE` | 17 | Check the syntax page before using; do not assume. |
| `pg_stat_activity.query_id` | 14 | Query attribution differs on older majors. |

This table is a checklist, not a substitute for the installed major's page. When a feature is absent, say so and give the fallback: plain `EXPLAIN`, `EXPLAIN EXECUTE`, `pg_stat_statements`, or a representative copy.

## Claim-to-evidence map

| Claim | Evidence to demand |
|---|---|
| "This index will help" | `Index Cond` in the plan, estimated selectivity, index definition |
| "The estimate is wrong" | `rows` versus `actual rows × loops` at a named node |
| "This is faster" | Baseline and candidate measured with the same parameters and settings |
| "The plan is generic" | `plan_cache_mode`, `pg_prepared_statements.generic_plans`, `EXPLAIN (GENERIC_PLAN)` |
| "Statistics are stale" | `last_analyze`, `n_mod_since_analyze`, `reltuples` |
| "It spills to disk" | `Sort Method`, `Batches`, `temp read/written` |
| "Parallelism is not used" | `Workers Planned` versus `Workers Launched` |
| "JIT helps" | Measured execution with JIT on and off on the same query |

## Cautions

- The `current` documentation alias moves with the newest release. Cite the numbered page for reproducibility.
- Managed services may disable extensions, restrict `EXPLAIN` options, or expose a different `pg_stat_statements` version. Verify on the provider.
- `pg_stats` and `pg_stat_statements` retain query text and data values; handle them as sensitive evidence.
- Community benchmarks and blog posts can illustrate a technique but cannot establish a result on this schema. Measure locally.

## Sources

- PostgreSQL 19 documentation index (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/
- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-07: https://www.postgresql.org/docs/19/using-explain.html
- PostgreSQL 19, *EXPLAIN*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-explain.html
- PostgreSQL 19, *Statistics Used by the Planner*, accessed 2026-12-07: https://www.postgresql.org/docs/19/planner-stats.html
- PostgreSQL 19, *CREATE STATISTICS*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createstatistics.html
- PostgreSQL 19, *Query Planning* configuration, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-query.html
- PostgreSQL 19, *pg_stat_statements*, accessed 2026-12-07: https://www.postgresql.org/docs/19/pgstatstatements.html
- PostgreSQL 19 release notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/release-19.html
