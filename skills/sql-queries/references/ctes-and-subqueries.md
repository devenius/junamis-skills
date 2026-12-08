# CTEs and subqueries

## Subquery forms

| Form | Returns | Example |
|---|---|---|
| Scalar subquery | One value (or NULL, or error if >1 row) | `SELECT (SELECT MAX(total) FROM orders)` |
| Row subquery | One row | `WHERE (a, b) = (SELECT x, y FROM t)` |
| Table subquery | A relation | `FROM (SELECT ...) AS q` |
| Correlated subquery | Depends on the outer row | `WHERE EXISTS (SELECT 1 ... WHERE o.customer_id = c.id)` |
| Scalar in `SELECT` | One value per outer row | `SELECT c.id, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)` |

A scalar subquery must return at most one row; otherwise you get a runtime error. Aggregate inside it or add a `LIMIT` with a deterministic order.

## `EXISTS` vs `IN`

```sql
-- EXISTS: semi-join, stops at the first match, NULL-safe.
SELECT c.id FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- IN: compares to a value set.
SELECT id FROM customers
WHERE id IN (SELECT customer_id FROM orders);
```

Choose:

- `EXISTS`/`NOT EXISTS` when you only need existence, when the subquery may return NULL, or when the correlated column is indexed. `NOT EXISTS` is the safe anti-join.
- `IN` for small literal lists, or when the subquery is guaranteed non-NULL and the engine optimizes it well.
- `NOT IN` is dangerous with nullable columns: if the subquery yields even one NULL, the whole predicate is never TRUE and returns no rows. Fix with `NOT EXISTS`, `IS NOT NULL` in the subquery, or `NOT IN (...) AND col IS NOT NULL` carefully.

Many engines rewrite `IN (subquery)` to a semi-join and `EXISTS` similarly, so measure rather than assume which is faster. Correctness (NULL handling) comes first.

## Derived tables vs CTEs

```sql
-- Derived table
SELECT * FROM (SELECT customer_id, SUM(amount) AS total
               FROM orders GROUP BY customer_id) AS t
WHERE t.total > 100;

-- CTE
WITH totals AS (
  SELECT customer_id, SUM(amount) AS total
  FROM orders GROUP BY customer_id
)
SELECT * FROM totals WHERE total > 100;
```

The CTE form names the intermediate grain and reads top-down. In PostgreSQL before 12 a CTE was always an optimization fence (materialized); from 12 it can be folded, and `[NOT] MATERIALIZED` controls it explicitly. MySQL 8.0+ allows CTEs and has its own materialization rules. SQLite supports CTEs since 3.8.3. A `MATERIALIZED` CTE computes once and can help when it is referenced several times; it can also hurt when it blocks predicate pushdown.

## Recursive CTEs

```sql
WITH RECURSIVE tree AS (
  SELECT id, parent_id, 0 AS depth
  FROM nodes WHERE parent_id IS NULL
  UNION ALL
  SELECT n.id, n.parent_id, t.depth + 1
  FROM nodes n JOIN tree t ON n.parent_id = t.id
  WHERE t.depth < 100          -- guard
)
SELECT * FROM tree;
```

Rules:

- The anchor member runs once; the recursive member repeats until it returns no rows.
- Use `UNION ALL` unless you need dedup; `UNION` can be much more expensive.
- Always add a depth or cycle guard for untrusted or cyclic graphs.
- The SQL:2016 `SEARCH` and `CYCLE` clauses exist in the standard and in PostgreSQL 14+ and some others; support is not universal, so a manual depth column is often more portable.
- Termination, not just correctness, is the acceptance test.

## Correlated subquery rewriting

A correlated subquery runs conceptually per outer row. With an index it can be cheap; without one it can be quadratic.

```sql
-- Correlated
SELECT o.id,
       (SELECT SUM(i.price * i.qty) FROM order_items i WHERE i.order_id = o.id) AS total
FROM orders o;

-- Rewritten as a grouped join
SELECT o.id, COALESCE(t.total, 0) AS total
FROM orders o
LEFT JOIN (
  SELECT order_id, SUM(price * qty) AS total
  FROM order_items GROUP BY order_id
) t ON t.order_id = o.id;
```

The join form usually lets the optimizer hash or merge once; the correlated form may be a nested loop. But the optimizer might rewrite it anyway, so check the plan before "optimizing".

## Set operations

`UNION`, `INTERSECT`, `EXCEPT` (SQL Server/Oracle call the last `MINUS`). They require the same number of columns with compatible types. `ALL` keeps duplicates and is usually faster. Operator precedence differs: `INTERSECT` binds tighter than `UNION`/`EXCEPT` in standard SQL. Use parentheses when mixing.

`EXCEPT`/`INTERSECT` treat NULLs as equal for set purposes (unlike `=`), which is useful for data diffing.

## Readability heuristics

- One CTE per meaningful grain or step, named for what it contains (`paid_orders`, not `cte1`).
- Keep the final `SELECT` small; the CTE chain tells the story.
- Do not nest five levels of derived tables; lift each level to a CTE.
- Do not create a CTE used once "for symmetry" if it hurts the plan; measure.
