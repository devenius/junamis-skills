# Aggregation and window functions

## Aggregation

An aggregate collapses a set of rows into one value per group. Without `GROUP BY`, the whole result is a single group. `HAVING` filters groups after aggregation; `WHERE` filters rows before it.

```sql
SELECT region,
       COUNT(*)            AS orders,
       COUNT(discount)     AS orders_with_discount,  -- skips NULL
       SUM(amount)         AS revenue,
       AVG(amount)         AS avg_amount,            -- divides by non-NULL count
       SUM(amount) / COUNT(*) AS avg_over_all_rows    -- explicit denominator
FROM orders
WHERE status = 'paid'
GROUP BY region
HAVING SUM(amount) > 1000;
```

Rules:

- Every selected column must be grouped or aggregated (functional-dependency exceptions are engine-specific; do not rely on them).
- `COUNT(*)` counts rows; `COUNT(col)` counts non-NULL; `COUNT(DISTINCT col)` counts distinct non-NULL.
- `SUM`/`AVG`/`MIN`/`MAX` over zero rows return NULL; `COUNT` returns 0. Use `COALESCE(SUM(x), 0)` for a zero total.
- `AVG` ignores NULLs, so it is not "sum over row count" unless no values are NULL.
- `FILTER (WHERE ...)` (standard, supported by PostgreSQL and SQLite 3.30+) aggregates a subset without a `CASE`: `COUNT(*) FILTER (WHERE status = 'paid')`.
- `GROUPING SETS`, `ROLLUP`, `CUBE` produce subtotals; `GROUPING()` distinguishes a subtotal NULL from a data NULL.

### Grouping by expression and ordinals

`GROUP BY 1` refers to the first output column in most engines; `GROUP BY lower(email)` groups by an expression. Prefer explicit expressions for clarity; ordinals are convenient in exploration but brittle under edits.

### Duplicates

`DISTINCT` removes duplicate rows after the `SELECT` list is computed. It is not a substitute for a correct grain: if a join duplicated rows, `DISTINCT` hides the bug and usually costs a sort. Aggregate first.

## Window functions

A window function computes over a set of rows related to the current row *without collapsing them*. The `OVER` clause defines the window:

```sql
function(...) OVER (
  PARTITION BY ...
  ORDER BY ...
  ROWS|RANGE|GROUPS BETWEEN ... AND ...
)
```

- `PARTITION BY` splits rows into independent groups.
- `ORDER BY` orders within the partition and enables running aggregates.
- The frame selects which rows each row "sees".

### The frame is the usual bug

The default frame when `ORDER BY` is present is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which includes peers. That makes an aggregate a running total. If you wanted the partition total, omit `ORDER BY` or use `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

```sql
SELECT customer_id, order_id, amount,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY order_id) AS running_total,
       SUM(amount) OVER (PARTITION BY customer_id)                   AS customer_total
FROM orders;
```

`ROWS` counts physical rows; `RANGE` counts value ranges and treats peers together; `GROUPS` counts peer groups. `ROWS` with a non-unique `ORDER BY` is nondeterministic.

### Ranking and deduplication

| Function | Ties | Gaps |
|---|---|---|
| `ROW_NUMBER()` | Arbitrary unless the order is unique | None (1,2,3) |
| `RANK()` | Same rank for peers | Yes (1,1,3) |
| `DENSE_RANK()` | Same rank for peers | No (1,1,2) |
| `NTILE(n)` | Distributes as evenly as possible | Buckets |

Dedup with `ROW_NUMBER`:

```sql
SELECT * FROM (
  SELECT t.*,
         ROW_NUMBER() OVER (PARTITION BY email ORDER BY updated_at DESC, id DESC) AS rn
  FROM users t
) x WHERE rn = 1;
```

Always include a unique tiebreaker in the `ORDER BY`, or the "kept" row is arbitrary.

### Offset functions

`LAG`/`LEAD` read another row in the partition; `FIRST_VALUE`/`LAST_VALUE`/`NTH_VALUE` read from the frame. `LAST_VALUE` with the default frame returns the *current* row's peer-group last value, not the partition's last; widen the frame to `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` when you mean the partition end.

```sql
SELECT order_id, amount,
       amount - LAG(amount) OVER (ORDER BY order_id) AS delta
FROM orders;
```

### Named windows

```sql
SELECT ... FROM t
WINDOW w AS (PARTITION BY customer_id ORDER BY created_at)
-- then use OVER w, OVER (w ROWS ...)
```

### Where windows are evaluated

Window functions run after `WHERE`, `GROUP BY` and `HAVING`, and before `ORDER BY`/`LIMIT`. You cannot reference a window result in the same `WHERE`; wrap it in a CTE or subquery:

```sql
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rn
  FROM orders
)
SELECT * FROM ranked WHERE rn <= 3;
```

### Aggregates as windows

Any ordinary aggregate can be used with `OVER`. An aggregate with `ORDER BY` but no frame is a running value; without `ORDER BY` it is the partition total. This is the same function, two very different results.

## Portability notes

- Window functions are standard (SQL:2003 onward) and available in PostgreSQL, MySQL 8.0+, SQLite 3.25+, and SQL Server. MySQL 5.7 and SQLite before 3.25 lack them.
- `FILTER` is standard but not universal; MySQL does not support it in all versions, so use `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` there.
- `GROUPS` frame mode is newer and less widely supported than `ROWS`/`RANGE`.
- `NULLS FIRST/LAST` in window ordering is engine-dependent in support.
- `IGNORE NULLS` for `LAG`/`LEAD` is supported by some engines and not others.

Verify the specific function on the target engine before relying on it.
