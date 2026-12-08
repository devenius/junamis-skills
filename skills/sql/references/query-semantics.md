# Query semantics: statement classes, NULL and execution order

Three things cause most "the database is wrong" reports: the statement was a different class than assumed, NULL did something non-obvious, or a clause ran in a different order than the author imagined.

## Statement classes

| Class | Statements | Characteristics |
|---|---|---|
| DQL (query) | `SELECT`, `VALUES`, `TABLE`, query `WITH` | Returns rows; can be read-only or can lock rows |
| DML (data) | `INSERT`, `UPDATE`, `DELETE`, `MERGE` | Changes rows; transactional; can `RETURNING` on many engines |
| DDL (definition) | `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `COMMENT` | Changes schema; commit behavior and locking vary by engine |
| TCL (transaction) | `BEGIN`/`START TRANSACTION`, `COMMIT`, `ROLLBACK`, `SAVEPOINT`, `RELEASE`, `SET TRANSACTION` | Controls boundaries and isolation |
| DCL (control) | `GRANT`, `REVOKE` | Privileges |
| Procedural / other | `CALL`, `DO`, `SET`, `COPY`, `EXPLAIN`, `ANALYZE`, `VACUUM` | Engine-specific side effects |

Why the class matters:

- DDL is transactional in PostgreSQL and (mostly) SQLite but causes implicit commits in MySQL. Never assume you can roll back a schema change on every engine.
- `TRUNCATE` is DDL-like: often non-transactional or differently logged, and it resets identity counters on some engines. It is not a fast `DELETE`.
- `SELECT ... FOR UPDATE` looks like DQL but takes write locks and needs a transaction.
- `EXPLAIN ANALYZE` executes the statement; `EXPLAIN` alone usually does not. Never run `EXPLAIN ANALYZE` on a write without understanding it.

## NULL and three-valued logic

SQL predicates are TRUE, FALSE or UNKNOWN. NULL means "unknown or not applicable", not zero and not empty string.

| Expression | Result |
|---|---|
| `NULL = NULL` | UNKNOWN |
| `NULL <> 5` | UNKNOWN |
| `NULL IS NULL` | TRUE |
| `NULL IS NOT DISTINCT FROM NULL` | TRUE (SQL-standard; supported by PostgreSQL and SQLite 3.39+) |
| `TRUE AND NULL` | UNKNOWN |
| `FALSE AND NULL` | FALSE |
| `TRUE OR NULL` | TRUE |
| `NOT NULL` | UNKNOWN |

`WHERE` and `HAVING` keep only rows where the predicate is TRUE; UNKNOWN rows are dropped. Consequences:

- `WHERE status <> 'closed'` drops rows where `status` is NULL. Add `OR status IS NULL` if those rows should stay.
- `NOT IN (1, 2, NULL)` is never TRUE, so it returns no rows. Prefer `NOT EXISTS`, or remove NULLs from the subquery.
- A `LEFT JOIN` with a WHERE filter on the right table's column silently becomes an inner join, because unmatched rows have NULL there. Move the filter into the `ON` clause to keep unmatched rows.
- `CHECK` constraints accept UNKNOWN as "not violated".
- `UNIQUE` treats NULLs as distinct on most engines, so several NULLs can coexist.

Aggregates and NULL:

- Most aggregates ignore NULL inputs: `SUM`, `AVG`, `MIN`, `MAX`, `COUNT(col)`.
- `COUNT(*)` counts rows regardless of NULL.
- `SUM`/`AVG`/`MIN`/`MAX` over zero rows return NULL, not 0. `COUNT` returns 0.
- `AVG` divides by the count of non-NULL values, not the row count.

Grouping:

- `GROUP BY` puts all NULLs in one group (NULLs are "not distinct" for grouping).
- `DISTINCT` also treats NULLs as equal to each other, unlike `=`.

## Logical execution order

The written order is not the evaluation order. A commonly used logical order for a single `SELECT` block:

1. `FROM` / `JOIN` — build the working set, apply `ON`.
2. `WHERE` — filter rows.
3. `GROUP BY` / aggregate functions.
4. `HAVING` — filter groups.
5. Window functions.
6. `SELECT` list (compute expressions and aliases).
7. `DISTINCT`.
8. `UNION` / `INTERSECT` / `EXCEPT`.
9. `ORDER BY`.
10. `LIMIT` / `OFFSET` / `FETCH`.
11. Locking clause (`FOR UPDATE` ...).

Practical consequences:

- A `SELECT` alias is not visible in `WHERE` or `HAVING` on most engines (it is visible in `ORDER BY`). Repeat the expression or wrap the query in a CTE.
- Window functions are computed after `WHERE` and `GROUP BY`, so you cannot filter on a window result in the same `WHERE`; use a CTE or subquery and filter outside.
- `HAVING` without `GROUP BY` makes the whole result one group.
- `LIMIT` without `ORDER BY` returns an arbitrary subset.

This is a logical model, not a promise about physical execution: the optimizer may rewrite freely as long as the result is the same. Do not rely on evaluation order for side effects (e.g. hoping `LIMIT` avoids calling an expensive function in `SELECT`).

## Discovering engine behavior

```sql
-- Which standard does the vendor claim?
SELECT version();          -- PostgreSQL
SELECT VERSION();          -- MySQL
SELECT sqlite_version();   -- SQLite
```

Record the engine and version next to any claim about NULL ordering, identifier folding or DDL transactionality. These are exactly the areas where vendors diverge.
