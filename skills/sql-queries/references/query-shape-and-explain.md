# Query shape, pagination and EXPLAIN

## Reading EXPLAIN

`EXPLAIN` shows the plan; `EXPLAIN ANALYZE` executes and adds actual timings and row counts. On MySQL the spelling is `EXPLAIN` / `EXPLAIN ANALYZE` (8.0.18+); on SQLite it is `EXPLAIN QUERY PLAN`.

```sql
EXPLAIN ANALYZE
SELECT ...;
```

Read a plan bottom-up (children feed parents) and look for:

| Signal | Meaning | Action |
|---|---|---|
| Estimate vs actual rows far apart | Stale or insufficient statistics | `ANALYZE` the table (engine skill) |
| Sequential/full scan on a large table with a selective filter | Missing or unusable index | Check predicates and index |
| Nested loop with many iterations | Correlated access or poor join order | Add index, rewrite, or let the optimizer hash |
| Sort spilling to disk | `work_mem` / sort buffer too small, or unnecessary sort | Reduce rows, add index for order |
| Hash join with huge build side | Wrong join order or bad estimate | Re-check statistics and join condition |
| Filter removing most rows after a scan | Predicate not pushed down or not indexable | Rewrite predicate |
| `LIMIT` with a big sort | OFFSET scanning and sorting everything | Keyset pagination |

A plan is evidence, not a verdict. Compare two plans on the same data and engine version; a plan on ten rows explains nothing about production.

## Query shape

Shape is the order and grain of operations:

1. Filter the base table as early and selectively as possible.
2. Join at the correct grain; aggregate before joining when the result grain is the one side.
3. Compute windows only on rows that survive filtering (window after `WHERE`).
4. Sort once, at the end, with a total order.

Anti-patterns:

- `SELECT *` through several CTEs, carrying unused columns.
- `DISTINCT` at the top to hide duplicates from a bad join.
- A function on an indexed column in `WHERE` (`WHERE date(created_at) = ...`) unless a matching expression index exists.
- `OR` across different columns, which often defeats index use; `UNION ALL` of two indexed queries can be better.
- A `LIKE '%pattern%'` that cannot use a B-tree index (consider a trigram or full-text index on the engine).
- Deeply nested subqueries where a CTE per grain would be clearer and possibly faster.

## Pagination

### Offset

```sql
SELECT ... ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 200;
```

- Simple and fine for small, static datasets.
- The engine still produces and discards the first 200 rows; cost grows with the offset.
- Unstable if rows change between pages, and incorrect if the order is not total.

### Keyset (seek)

```sql
-- first page
SELECT ... ORDER BY created_at DESC, id DESC LIMIT 20;
-- next page, using the last row's values
SELECT ...
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

- Constant-ish cost per page if an index matches the order.
- Stable under inserts/deletes (except at boundaries).
- Requires a unique, indexed, total order and a matching composite index.
- Cannot jump to an arbitrary page; use it for "next/previous" and infinite scroll.

Row-value comparison `(a, b) < (x, y)` is standard and supported by PostgreSQL, MySQL and SQLite; if an engine lacks it, expand to `a < x OR (a = x AND b < y)`.

## Aggregate-first pattern

```sql
WITH per_customer AS (
  SELECT customer_id, SUM(amount) AS total, COUNT(*) AS n
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT c.name, p.total, p.n
FROM customers c
JOIN per_customer p ON p.customer_id = c.id
ORDER BY p.total DESC, c.id
LIMIT 50;
```

Aggregate at the final grain, then join dimensions for display. This avoids fan-out and lets the optimizer work with a smaller intermediate.

## Portability notes

- `LIMIT`/`OFFSET` is not standard; standard SQL uses `FETCH FIRST n ROWS ONLY` with `OFFSET n ROWS`. SQL Server uses `OFFSET ... FETCH` with an `ORDER BY`; MySQL and SQLite use `LIMIT`.
- `EXPLAIN` output format is engine-specific; never present one engine's plan vocabulary as universal.
- `EXPLAIN QUERY PLAN` on SQLite is coarser than PostgreSQL's plan.

## Verification checklist

- The query returns the expected rows for the smallest interesting dataset.
- The plan matches the shape you intended (index used, no accidental cross join).
- Pagination is stable: no row appears twice across pages.
- The timing was measured, not guessed, and on representative data.
