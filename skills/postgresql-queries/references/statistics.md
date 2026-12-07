# Statistics and estimates

## When to load this reference

Load when a plan's estimated rows are wrong, a join order or memory decision follows a bad estimate, or an index is ignored because the planner believes a predicate is unselective. Load it before adding an index to fix what may be a statistics problem.

## Where estimates come from

The planner does not read the table. It combines per-column statistics from `pg_statistic`, exposed through `pg_stats`, with selectivity formulas and assumptions:

- columns are independent unless extended statistics say otherwise;
- values inside the histogram range are uniformly distributed between bounds;
- `WHERE a = x AND b = y` multiplies selectivities;
- expression predicates use statistics on the expression only if collected.

A wrong estimate is therefore a statement about the model, not about the executor.

## Inspect the column statistics

```sql
SELECT schemaname, tablename, attname,
       null_frac, avg_width, n_distinct,
       correlation,
       most_common_vals, most_common_freqs,
       histogram_bounds
FROM pg_stats
WHERE schemaname = 'public' AND tablename = 'orders'
ORDER BY attname;
```

| Column | Meaning | Diagnostic use |
|---|---|---|
| `null_frac` | Fraction of NULLs | A predicate `IS NULL` can be underestimated if this is stale. |
| `avg_width` | Average stored width in bytes | Wide rows explain sort and hash memory pressure. |
| `n_distinct` | Distinct values; negative means distinct/row ratio | Low absolute values favor bitmap or index scans; skew needs MCVs. |
| `most_common_vals` / `most_common_freqs` | Frequent values and their frequencies | Check whether the bind value is a hot value that statistics model well. |
| `histogram_bounds` | Equi-depth bounds excluding MCVs | Estimates for values between bounds assume uniformity. |
| `correlation` | Physical versus value ordering, -1 to 1 | Near ±1 makes index scans and index-only scans cheaper. |

`pg_stats` is human-readable and exposes actual column values. Treat it as sensitive: MCVs and histogram bounds can contain tenant identifiers, emails or other personal data. Restrict access and redact before sharing.

Freshness checks:

```sql
SELECT relname, last_analyze, last_autoanalyze, n_mod_since_analyze
FROM pg_stat_user_tables
WHERE relname IN ('orders', 'order_lines');

SELECT relname, reltuples, relpages
FROM pg_class
WHERE relname IN ('orders', 'order_lines');
```

`reltuples = -1` means the table has never been analyzed or vacuumed, so the planner has no row count. Run `ANALYZE` after bulk loads, large deletes, partition changes or a data distribution shift; autovacuum analyzes eventually, not immediately.

## Raise a statistics target

`default_statistics_target` defaults to 100 and controls the sample size and the number of MCVs and histogram bins. A per-column override is narrower than a global change.

```sql
-- Inspect current target.
SELECT attname, attstattarget
FROM pg_attribute
WHERE attrelid = 'public.orders'::regclass AND attnum > 0;

-- More resolution only for the column that misestimates.
ALTER TABLE public.orders ALTER COLUMN status SET STATISTICS 500;
ANALYZE public.orders;

-- Restore the system default for this column.
ALTER TABLE public.orders ALTER COLUMN status SET STATISTICS -1;
```

Costs: a higher target increases `ANALYZE` time and catalog space, and can slow planning slightly. Raise it for a column with a long tail, heavy skew or a value used in a selective predicate, then confirm the estimate changed. More statistics cannot fix a predicate the planner cannot relate to the column, such as a function call or a cast.

`ALTER TABLE ... SET STATISTICS` applies to the column; `ALTER INDEX ... SET STATISTICS` applies to an expression index and matters for statistics on the indexed expression. Version-gate expression-statistics features.

## Extended statistics for correlated columns

When predicates on several columns are correlated, multiplying selectivities underestimates or overestimates badly. Extended statistics describe the combination.

```sql
-- Functional dependency: status determines a category, or tenant and status co-vary.
CREATE STATISTICS orders_tenant_status (dependencies, ndistinct, mcv)
ON tenant_id, status FROM public.orders;

ANALYZE public.orders;

SELECT stxname, stxkeys, stxkind
FROM pg_statistic_ext
WHERE stxrelid = 'public.orders'::regclass;
```

| Kind | Models | Use when |
|---|---|---|
| `dependencies` | Functional dependency between columns | One column's value strongly determines another. |
| `ndistinct` | Distinct count of the column combination | Grouping or join estimates on several columns. |
| `mcv` | Most common value combinations | Skewed combinations that per-column MCVs miss. |

Extended statistics are used only when the query's clauses match the column set; they do not help a predicate on a different combination. Check with `EXPLAIN` before and after `ANALYZE`. On newer majors, expression statistics can be collected for expressions (`ON (lower(email))`); confirm support on the target major before relying on it.

## Expression and partial-index statistics

An expression index stores values the planner can estimate only if statistics exist for that expression. A partial index's predicate is not a selectivity model for the base table; it changes the index's contents, not the row estimate.

```sql
CREATE INDEX orders_lower_email_idx ON public.orders (lower(email));
ANALYZE public.orders;  -- collects statistics for the expression index
```

If the planner still estimates the expression poorly, an explicit expression statistics object may help on a supporting major. Do not add an index solely to obtain statistics; use `CREATE STATISTICS` where available.

## Partitioned tables

Estimates for a partitioned table combine partition-level statistics with pruning. Behavior differs across majors and between `ANALYZE` on the parent and on individual partitions.

Check both levels:

```sql
SELECT relname, last_analyze, last_autoanalyze, n_mod_since_analyze
FROM pg_stat_user_tables
WHERE relname LIKE 'orders_%';

EXPLAIN (COSTS OFF)
SELECT * FROM public.orders
WHERE created_at >= $1 AND tenant_id = $2;
```

Confirm that the plan prunes to the expected partitions and that each scanned partition has a plausible row estimate. Run `ANALYZE` on the parent and on recently loaded partitions as the target major requires; do not assume parent `ANALYZE` refreshes every child. Version-gate autovacuum behavior for partitioned tables.

## Statistics and prepared statements

A custom plan sees the actual parameter values and can use MCVs. A generic plan uses average selectivity across all parameters. That is why a value-sensitive query can be fast in `psql` with literals and slow through a driver using a generic plan.

```sql
SHOW plan_cache_mode;                 -- auto, force_generic_plan, force_custom_plan
PREPARE p (int, text) AS SELECT ...;
EXPLAIN (GENERIC_PLAN) EXECUTE p (1, 'new');  -- on a supporting major
```

Do not change `plan_cache_mode` globally to hide a statistics problem. Fix the estimate or split the query; see [plan caching](plan-caching.md).

## Diagnosis sequence

1. Confirm `ANALYZE` freshness and that `reltuples` is not `-1`.
2. Compare the bind value with `most_common_vals`; a value absent from MCVs and outside the histogram can be estimated by a default.
3. Check `correlation` and whether the predicate spans several correlated columns.
4. Add the narrowest extended statistics or per-column target, then `ANALYZE`.
5. Re-run the same `EXPLAIN` and compare the node's estimated rows, not only the total cost.
6. If the estimate is now close but the plan is still wrong, move to index usability and join strategy.

## Sources

- PostgreSQL 19, *Statistics Used by the Planner* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/planner-stats.html
- PostgreSQL 19, *pg_stats* view, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-stats.html
- PostgreSQL 19, *ANALYZE*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-analyze.html
- PostgreSQL 19, *CREATE STATISTICS*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createstatistics.html
- PostgreSQL 19, *ALTER TABLE*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
