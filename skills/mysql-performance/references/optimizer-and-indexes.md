# Optimizer, statistics and index selectivity

## When to load this reference

Load when the optimizer chooses an unexpected plan, an index is ignored, statistics may be stale, or you need to justify a composite or covering index with selectivity rather than intuition.

## How the optimizer decides

MySQL uses a cost-based optimizer. It compares access paths using estimated row counts and costs from statistics, then applies transformations (derived-table merge, semijoin, materialization, condition pushdown). `optimizer_switch` controls many of them.

```sql
SELECT @@optimizer_switch;
```

Do not flip switches globally to make one query faster; record the default, test the change, and prefer an index or rewrite.

## Statistics

InnoDB maintains index statistics (cardinality per index prefix). Persistent statistics survive restart:

```sql
SELECT @@innodb_stats_persistent, @@innodb_stats_auto_recalc, @@innodb_stats_persistent_sample_pages;
ANALYZE TABLE orders;
```

- `innodb_stats_auto_recalc` recalculates after enough rows change; a bulk load may still need a manual `ANALYZE`.
- `mysql.innodb_index_stats` stores per-index statistics; `mysql.innodb_table_stats` stores row counts.
- Cardinality is an estimate from sampled pages. Skewed data can mislead it.

## Histograms (MySQL 8.0+)

```sql
ANALYZE TABLE orders UPDATE HISTOGRAM ON status, tenant_id WITH 128 BUCKETS;
SELECT * FROM information_schema.COLUMN_STATISTICS WHERE TABLE_NAME = 'orders';
ANALYZE TABLE orders DROP HISTOGRAM ON status;
```

Histograms help when a column is skewed and the optimizer must estimate a range or equality on a non-indexed column. They cost analysis time and catalog space. They are not a substitute for an index.

## Selectivity

Selectivity = distinct values / rows. A highly selective predicate returns few rows and is a good index candidate.

```sql
SELECT COUNT(*) AS n, COUNT(DISTINCT tenant_id) AS tenants,
       COUNT(DISTINCT status) AS statuses
FROM orders;
```

For a composite index, order matters more than raw selectivity:

1. equality predicates that always appear;
2. the column used by `ORDER BY`;
3. range predicates last.

An index on `(status, created_at)` cannot use `created_at` for ordering when the query also filters `tenant_id` and status is not first. `(tenant_id, status, created_at)` fits `tenant_id = ? AND status = ? ORDER BY created_at`.

## Covering indexes

A covering index contains all columns the query reads (the primary key is implicit). It avoids the clustered-index lookup per row.

```sql
-- query reads id, status, created_at
EXPLAIN SELECT id, status, created_at FROM orders
WHERE tenant_id = 7 AND status = 'open' ORDER BY created_at DESC LIMIT 50;
-- covering candidate
ALTER TABLE orders ADD INDEX idx_t_status_created (tenant_id, status, created_at);
-- Extra should show "Using index"
```

Cost: wider index, more write amplification, more buffer pool. Justify it with a read-heavy path.

## Why an index is ignored

- The predicate is wrapped in a function (`WHERE DATE(created_at) = '2026-12-01'`) or an implicit cast (`WHERE varchar_col = 123`).
- The leftmost column is missing.
- The index is not selective enough; a full scan is cheaper.
- Statistics are stale or skewed.
- A different index covers the query better.
- The optimizer estimates a different join order.
- The index is invisible.

Check with `EXPLAIN`, `SHOW WARNINGS`, `EXPLAIN FORMAT=JSON` and `SELECT * FROM sys.schema_unused_indexes` / `sys.schema_redundant_indexes`.

## Multi-range read and index condition pushdown

- ICP (`Using index condition`) filters in the index before the row lookup.
- MRR batches row lookups by primary-key order. It appears in the plan when enabled and beneficial.
- Neither makes a non-covering index covering.

## Index hints

```sql
SELECT ... FROM orders USE INDEX (idx_t_status_created) WHERE ...;
SELECT ... FROM orders FORCE INDEX (idx_t_status_created) WHERE ...;
SELECT ... FROM orders IGNORE INDEX (idx_old) WHERE ...;
```

Hints are a temporary measure. They hide statistics problems and break when the index changes. Prefer fixing the predicate, statistics or index.

## Pagination

- `LIMIT offset, n` scans and discards `offset` rows; deep offsets are expensive.
- Keyset pagination: `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT n` with a matching index.
- `COUNT(*)` on InnoDB scans an index; approximate counts or a maintained counter may be acceptable for UI.

## Measurement discipline

1. Capture `EXPLAIN` before and after.
2. Use the same data volume and cache state.
3. Record rows examined, not just latency.
4. State index write cost.
5. Never claim an improvement that was not measured.
