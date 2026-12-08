# Joins

A join combines rows from two inputs according to a condition. The type decides which unmatched rows survive; the condition decides what counts as a match. Most join bugs come from confusing those two.

## Join types

| Type | Keeps | Use for |
|---|---|---|
| `INNER JOIN` (or `JOIN`) | Rows matching on both sides | Required relationships |
| `LEFT [OUTER] JOIN` | All left rows, NULLs on the right | Optional relationship; "with their X, if any" |
| `RIGHT [OUTER] JOIN` | All right rows | Rarely needed; rewrite by swapping tables |
| `FULL [OUTER] JOIN` | All rows from both sides | Reconciliation, diffing two sources |
| `CROSS JOIN` | Every pair | Deliberate Cartesian product (calendar, combinations) |
| `NATURAL JOIN` | Match on all same-named columns | Discouraged: fragile when columns change |
| `USING (cols)` | Match on named columns, output one copy | Cleaner than `ON` for shared key names |
| Semi-join (`EXISTS`/`IN`) | Left rows with at least one match, no duplication | Existence tests |
| Anti-join (`NOT EXISTS`) | Left rows with no match | "Has no", "missing" |

`RIGHT JOIN` is a `LEFT JOIN` with the inputs swapped. Prefer the `LEFT` form for readability and because `RIGHT` support arrived late on some engines (SQLite 3.39.0, 2022-06-25) and `FULL` is absent on MySQL.

## The join condition

- Equi-join: `ON o.customer_id = c.id`.
- Non-equi: ranges, `BETWEEN`, inequality. Beware that these can be much more expensive and can multiply rows.
- `ON` vs `WHERE`: for an inner join they are equivalent. For an outer join they are not. A predicate in `ON` filters *matches*; a predicate in `WHERE` filters the *final rows*, which for an outer join removes the NULL-extended rows.

```sql
-- Keeps every customer, shows only 2026 orders as a count.
SELECT c.id, COUNT(o.id) AS orders_2026
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id AND o.created_at >= '2026-01-01'
GROUP BY c.id;

-- Drops customers with no 2026 orders (the WHERE rejects the NULLs).
SELECT c.id, COUNT(o.id)
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= '2026-01-01'
GROUP BY c.id;
```

## Fan-out

A join on a one-to-many key repeats the parent row once per child. If you then `SUM` a parent column, you count it once per child.

```sql
-- Wrong: total is multiplied by the number of items per order.
SELECT SUM(o.total)
FROM orders o JOIN order_items i ON i.order_id = o.id;

-- Right: aggregate the many side, then join.
SELECT SUM(o.total)
FROM orders o
JOIN (SELECT order_id, SUM(price * qty) AS item_total
      FROM order_items GROUP BY order_id) t ON t.order_id = o.id;
```

Detect fan-out by comparing the row count before and after adding a join, or by checking `COUNT(*)` vs `COUNT(DISTINCT parent_id)`.

## `LATERAL` / `CROSS APPLY` / `OUTER APPLY`

A lateral join lets the right side reference the left side, evaluated per left row. This is invaluable for "top N per group".

```sql
-- Top 3 orders per customer (PostgreSQL; LATERAL is standard-optional).
SELECT c.id, o.id, o.total
FROM customers c
CROSS JOIN LATERAL (
  SELECT id, total FROM orders
  WHERE customer_id = c.id
  ORDER BY total DESC LIMIT 3
) o;
```

Portability:

- PostgreSQL, SQL Server (`CROSS APPLY`) and Oracle support lateral joins. SQLite does not accept the `LATERAL` keyword, though it implicitly correlates table-valued functions in `FROM`; use a window function or a correlated subquery for other cases. MySQL did not support `LATERAL` for derived tables before 8.0.14.
- `CROSS APPLY` is SQL Server's spelling; `LATERAL` is the standard/PostgreSQL spelling.
- An equivalent with window functions works almost everywhere:

```sql
SELECT customer_id, id, total FROM (
  SELECT customer_id, id, total,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY total DESC) AS rn
  FROM orders
) t WHERE rn <= 3;
```

## Semi-join and anti-join

`EXISTS` and `NOT EXISTS` express existence without duplicating rows:

```sql
SELECT c.id FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

SELECT c.id FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

`NOT EXISTS` is NULL-safe; `NOT IN` is not (see the CTE/subquery reference). Both are usually optimized to a semi/anti join when indexes exist.

## Self-joins

Use an alias per role. Common uses: employee/manager hierarchies, comparing a row to its predecessor, finding duplicates.

```sql
SELECT e.name, m.name AS manager
FROM employees e LEFT JOIN employees m ON m.id = e.manager_id;
```

## Checklist

- Cardinality of each side stated.
- Join key unique on the preserving side where required.
- Outer-join filters placed in `ON` when unmatched rows must survive.
- No accidental `CROSS JOIN` (a missing `ON`).
- `NATURAL JOIN` avoided in code that will evolve.
- Dialect support for `RIGHT`/`FULL`/`LATERAL` confirmed.
