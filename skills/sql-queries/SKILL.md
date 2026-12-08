---
name: sql-queries
description: "Use when writing or debugging a SQL query: choosing join types and fixing fan-out, aggregating at the right grain, using window functions and CTEs, comparing EXISTS with IN, rewriting correlated subqueries, implementing offset versus keyset pagination, and reading a query shape with EXPLAIN. Covers portable SQL first, then the dialect-specific differences that change the answer."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sql
  category: languages
  kind: capability
---

# SQL queries

## Purpose and activation

Produce a query that returns exactly the intended rows at the intended grain, is readable enough to review, and can be reasoned about with a plan. Query bugs are usually grain bugs or join bugs, not syntax errors, so this skill starts from the question the query must answer and the cardinality of the data.

Activate when:

- a join returns duplicated, inflated or missing rows;
- an aggregate or window result is wrong or hard to explain;
- a query needs a CTE, recursive CTE, `LATERAL`, or a subquery rewrite;
- `EXISTS` versus `IN` versus a join is the decision;
- pagination is slow, unstable, or skips and repeats rows;
- a query must be portable across engines but currently relies on one dialect;
- a plan needs to be read before deciding what to change.

Do not activate for server tuning, index configuration or storage internals; those belong to the engine skill. Do not activate for injection safety; that is `sql-safety`.

## When not to use

- **Parameter binding, injection, identifier quoting**: `sql-safety`.
- **Isolation levels, locking, deadlocks, retries**: `sql-transactions`.
- **Schema design, keys and constraints**: `database-modeling` or the `sql` family entry.
- **Index selection and server statistics on one engine**: `postgresql-queries`, `mysql-performance`, `sqlite-design`.
- **ORM query API**: `sqlalchemy-queries`, `typeorm-queries`, or `orm-patterns-querying`.
- **Engine choice or persistence architecture**: `database`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Engine and version | `version()` / `VERSION()` / `sqlite_version()`; note the major and minor. |
| Schema and keys | Primary keys, unique constraints, foreign keys, nullability, indexes. |
| Cardinality | Row counts and the relationship between joined tables (1:1, 1:N, N:M). |
| Data quality | NULL counts, duplicates, orphan foreign keys, sentinel values. |
| Existing query | The current SQL, its result, and what the caller expects. |
| Plan | `EXPLAIN` (and `EXPLAIN ANALYZE` only when it is safe to execute) with row estimates and actual rows. |
| Statistics | When `ANALYZE` last ran; whether estimates match reality. |
| Acceptance | The exact rows or total that prove the query is correct, and a performance bound. |

Check uniqueness before trusting a join:

```sql
-- Does this key identify one row?
SELECT COUNT(*) AS rows, COUNT(DISTINCT customer_id) AS distinct_keys
FROM customers;
```

If `rows > distinct_keys`, a join on `customer_id` will fan out.

## Workflow

1. **Write the question in words.** "For each customer, the total of their paid orders in 2026, including customers with zero."
2. **State the grain** of the result: one row per customer, per order, per day.
3. **Identify the base table and the filters** before joining anything.
4. **Choose the join type from the requirement, not habit.** Inner keeps matches; left keeps all left rows; full keeps both; cross is a deliberate product.
5. **Check cardinality** on each join key; aggregate the many side first if the result grain is the one side.
6. **Prefer `EXISTS` over `IN`** when the subquery can return NULL or when you only need a semi-join; use `IN` for small literal lists.
7. **Aggregate at the right level**, then use a window function if you need per-row context (`SUM(...) OVER`).
8. **Name steps with CTEs** when it makes the grain explicit; avoid deeply nested derived tables.
9. **Make ordering total** wherever the result is paginated or presented.
10. **Paginate deliberately**: offset for small/static data, keyset for large or changing data.
11. **Read the plan** if it is slow: look for big estimate-vs-actual gaps, sequential scans on large filtered tables, nested loops with many iterations, and sorts spilling to disk.
12. **Verify** with counts, edge cases (empty set, all-NULL, duplicates) and, where possible, a second independent query or source.

## Correctness, security and operations

### Correctness

- A join on a non-unique key multiplies rows; aggregate before joining when the grain must be preserved.
- Outer joins plus `WHERE` on the outer side collapse to inner joins; filter in `ON` to keep unmatched rows.
- `COUNT(*)`, `COUNT(col)` and `COUNT(DISTINCT col)` differ; pick one and justify it.
- `SUM` of no rows is NULL; wrap with `COALESCE(..., 0)` for a zero total.
- `AVG` divides by non-NULL count; compute a ratio from `SUM`/`COUNT` when the denominator differs.
- Window frames default to `RANGE UNBOUNDED PRECEDING ... CURRENT ROW`, which turns an aggregate into a running total when `ORDER BY` is present. Specify the frame for anything else.
- `ROW_NUMBER` breaks ties arbitrarily; add a unique tiebreaker for deterministic dedup.
- `UNION` removes duplicates (and is slower); `UNION ALL` keeps them. Use `ALL` unless dedup is required.
- `LIMIT` without `ORDER BY` is an arbitrary subset.

### Security

- Values are bound, never concatenated; see `sql-safety`.
- A query that returns another tenant's rows is an authorization bug, not just a SQL bug; check row-level filters and the caller's identity.
- `EXPLAIN` output can expose literals, table names and predicates; redact before sharing.
- Recursive CTEs over untrusted graphs need a depth or cycle guard to avoid runaway execution.

### Performance

- Filter early and on indexed columns; a function on a column (`WHERE lower(email) = ...`) can prevent index use unless a matching expression index exists.
- Select only needed columns; wide `SELECT *` hurts at scale and hides intent.
- Prefer `EXISTS`/semi-join to `DISTINCT` when dedup is the goal; `DISTINCT` forces a sort or hash of everything.
- Keyset pagination avoids the `OFFSET` scan: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 50`.
- Read the plan before adding indexes; the engine skill owns index design.
- Measure on realistic data volume; a plan on ten rows says little.

### Operations

- Set a statement timeout for ad-hoc and reporting queries.
- Run heavy reports on a replica when one exists.
- Avoid `EXPLAIN ANALYZE` on writes unless the execution is intentional and reversible.
- Save the query text and plan with any performance claim.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Fan-out | Totals inflated after a join | Aggregate the many side first; verify key uniqueness. |
| Outer-join filter | Left join loses unmatched rows | Move filter to `ON`; test `IS NULL` deliberately. |
| Wrong grain | One number correct per group only | Restate the grain; group or window at that level. |
| `NOT IN` + NULL | Empty result | Use `NOT EXISTS` or filter NULLs. |
| Non-total order | Pagination repeats/skips | Add a unique tiebreaker; keyset pagination. |
| Window frame surprise | Running total where a partition total was wanted | Specify `ROWS BETWEEN ...` or omit `ORDER BY` for the partition total. |
| Correlated subquery | Very slow nested loop | Rewrite as a join or `EXISTS` with an index; inspect the plan. |
| Stale statistics | Plan choices look irrational | `ANALYZE` (engine skill), then re-check estimates. |
| String comparison | Case or trailing-space mismatch | Normalize or use the documented collation. |

Recovery: reproduce with a minimal dataset, compare the current result to the expected grain, fix the query, and re-run the edge-case checks. Never "fix" a wrong result with `DISTINCT` without explaining why the duplicates appeared.

## Verification and completion criteria

Complete when:

- the intended grain and the row count are stated and match;
- join cardinality is checked and aggregates are not inflated;
- NULL behavior is decided for each predicate and aggregate;
- the result is stable under pagination (total order);
- edge cases (empty, one row, all-NULL, duplicate keys) are tested;
- for portability, each dialect-specific construct is marked and verified on the target;
- if performance matters, a plan was read and the bottleneck named;
- no query, plan or timing is reported as run unless it was run.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `sql` | The question spans the language or needs routing | Family entry |
| `sql-safety` | The query takes user input or runs with a privileged role | Injection and privilege |
| `sql-transactions` | The query locks rows or runs inside a write transaction | Isolation and locking |
| `database-modeling` | Keys and constraints could make the query simpler | Schema invariants |
| `postgresql-queries` | The target is PostgreSQL and the plan is the question | PostgreSQL plan and indexes |
| `mysql-performance` | The target is MySQL | MySQL optimizer and InnoDB |
| `sqlite-design` | The target is SQLite | SQLite query planner |
| `orm-patterns-querying` | An ORM generates the SQL | Querying patterns |
| `sqlalchemy-queries` / `typeorm-queries` | The concrete ORM API is involved | ORM implementation |

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to portable query authoring, and no external skill is required or bundled. First-party fallback is this skill, `sql-safety`, the engine skill for the target server and the official documentation below.

## Sources

- ISO/IEC 9075-2:2023, *SQL Foundation*, 6th edition (2023-06; Cor 1:2026), accessed 2026-12-08: https://www.iso.org/standard/76584.html
- PostgreSQL 19.0, *SELECT* and *Window Functions* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/sql-select.html and https://www.postgresql.org/docs/current/functions-window.html
- SQLite, *SELECT* (updated 2026-11-16), accessed 2026-12-08: https://sqlite.org/lang_select.html
- MySQL 8.4 Reference Manual, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/

## Reference map

- [Joins](references/joins.md): load when choosing a join type, fixing fan-out, or using `LATERAL`/semi-joins.
- [Aggregation and windows](references/aggregation-and-windows.md): load for grouping, `HAVING`, window frames and ranking/dedup.
- [CTEs and subqueries](references/ctes-and-subqueries.md): load for recursive CTEs, `EXISTS` vs `IN`, and correlated rewrites.
- [Query shape and EXPLAIN](references/query-shape-and-explain.md): load when reading a plan or choosing pagination.
- [Sources](references/sources.md): load when checking versions and URLs.
