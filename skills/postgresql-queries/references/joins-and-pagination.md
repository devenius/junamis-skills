# Joins and pagination

## When to load this reference

Load when a query joins several tables, the planner picks an unexpected join strategy, a report aggregates before or after joining, a page uses `OFFSET`, or a UI needs a total count. Load it with [statistics](statistics.md) when join estimates are wrong.

## Join strategies

| Strategy | Planner picks it when | Failure signature |
|---|---|---|
| Nested loop | Outer side is small and the inner side has an efficient index | Large `loops`, repeated inner scans, underestimated outer rows |
| Hash join | Inputs are large and there is no useful ordering | `Batches > 1`, high `Memory Usage`, temp blocks |
| Merge join | Both sides are already sorted or an index provides order | Extra sorts on one or both inputs |
| Semi join | `EXISTS` / `IN` only needs existence | Duplicate rows if rewritten as a regular join |
| Anti join | `NOT EXISTS` needs absence | `NOT IN` with NULLs returns no rows |

The planner chooses by estimated cost, not by table size alone. A nested loop is correct for ten outer rows and an indexed inner lookup; it is catastrophic for 200,000 outer rows even with an index, because the per-loop overhead dominates.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT o.id, o.total_cents, c.email
FROM public.orders o
JOIN public.customers c ON c.id = o.customer_id
WHERE o.tenant_id = $1
  AND o.created_at >= $2;
```

Check in order:

1. Outer input estimated rows versus actual rows.
2. Inner side's `Index Cond`; if the join key is not indexed, each loop scans.
3. `loops` on the inner node; total inner work is roughly `outer rows × inner work per loop`.
4. Hash `Batches` and `Memory Usage`; spill means the estimated hash size exceeded `work_mem`.
5. `Rows Removed by Join Filter`; a join condition applied after the join can signal a missing equality or a bad estimate.

## Join order and cardinality

- Join order follows estimated cardinality. Fix the estimate before forcing an order.
- Index both sides of a frequent join; the foreign-key side usually needs an index for deletes, updates and joins, while the primary-key side already has one.
- A join on expressions needs expression indexes on both sides if it must be indexed.
- `LATERAL` is for a per-row subquery, commonly top-N per group. It is not a hint; without an index and a `LIMIT`, it can multiply work.

```sql
-- Latest order per customer, with a bounded inner scan.
SELECT c.id, latest.id, latest.created_at
FROM public.customers c
JOIN LATERAL (
  SELECT o.id, o.created_at
  FROM public.orders o
  WHERE o.customer_id = c.id
  ORDER BY o.created_at DESC
  LIMIT 1
) latest ON true
WHERE c.tenant_id = $1;
```

`EXISTS` expresses existence without multiplying rows. `NOT EXISTS` is usually safer than `NOT IN` when the subquery column is nullable. If a join is only used for filtering, ask whether a semi/anti join communicates the intent and avoids duplicates.

Project only the columns needed. Wide rows increase sort and hash memory, can trigger TOAST reads, and make network transfer part of the latency. `SELECT *` in a join is a performance decision even when it looks convenient.

## Pagination: why `OFFSET` grows

`OFFSET n` makes the executor produce and discard `n` rows before returning the page. The cost grows with page depth even when an index provides the order. It also makes pages unstable under concurrent writes: rows inserted or deleted before the cursor shift the window, producing duplicates or gaps.

```sql
-- Deep offset: reads and discards every earlier row.
SELECT id, created_at
FROM public.orders
WHERE tenant_id = $1
ORDER BY created_at DESC, id DESC
LIMIT 50 OFFSET 100000;
```

Keyset (seek) pagination remembers the last row and asks for rows after it:

```sql
SELECT id, created_at
FROM public.orders
WHERE tenant_id = $1
  AND (created_at, id) < ($2, $3)
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

The supporting index is `(tenant_id, created_at DESC, id DESC)`. The tiebreaker is mandatory: `created_at` alone is not unique, so rows with the same timestamp can be skipped or repeated. Row comparison `(created_at, id) < (...)` matches the composite index and keeps the predicate sargable.

| Approach | Cost profile | Correctness under writes |
|---|---|---|
| `OFFSET` / `LIMIT` | Grows with page depth | Unstable; rows shift between pages |
| Keyset with unique tiebreaker | Roughly constant per page | Stable for the chosen ordering |
| Cursor (`DECLARE ... CURSOR`) | Server holds a portal; transaction-scoped | Snapshot depends on isolation and cursor options |
| `FETCH FIRST n ROWS ONLY` | Same as `LIMIT`; SQL-standard spelling | Same as `LIMIT` |

`FETCH FIRST` is syntax, not a different execution strategy. A cursor is useful for a server-side batch, but a cursor inside a long transaction holds a snapshot and can delay vacuum; close it and keep the transaction short.

Keyset pagination has no random access to page 500; the UI must use next/previous or a stored cursor. Design the contract around that constraint instead of pretending arbitrary page numbers are free.

## Count alternatives

`SELECT count(*)` with the same predicates can be as expensive as the page query, especially on a large filtered set.

| Need | Method | Caveat |
|---|---|---|
| Exact total for a bounded filter | `count(*)` with the same `WHERE`, run separately | Doubles the work; cache or compute asynchronously. |
| Exact total over the whole table | `count(*)` may use an index-only scan | Still scans an index; not free on a large table. |
| Approximate total | `reltuples` from `pg_class`, or the planner's row estimate | Stale after bulk changes; label it approximate. |
| "Has more" only | Fetch `LIMIT n + 1` and hide the extra row | No total, but cheap and stable. |
| Cursor pagination | No total by design; offer next/previous | Product decision, not a database limitation. |

Use `EXPLAIN` to see whether a count uses an index-only scan and how many buffers it touches. Do not present `reltuples` as an exact count. If the product needs an exact total, decide where it is computed and how stale it may be; that is an application design decision, not a planner setting.

## Aggregation and grouping

- Filter before aggregating; a `HAVING` clause is not a substitute for a sargable `WHERE`.
- `GROUP BY` on a high-cardinality column can spill; check `HashAggregate` batches and memory.
- `DISTINCT ON (key)` returns one row per key when the ordering is deterministic; it is not a general deduplication tool.
- Window functions can avoid self-joins but may force a sort; compare plans.
- Grouping sets and `ROLLUP` multiply output rows; bound the input and verify the row estimate.

## Verification

1. Capture the baseline plan with actual rows, loops, buffers and temp.
2. Change one thing: predicate, index, join form or pagination key.
3. Run both queries on comparable data and parameters; compare node-level rows and buffers, not only total time.
4. For pagination, test first page, a deep page, the last page and a page after inserting a row with the same timestamp.
5. For counts, state whether the number is exact or approximate and how stale it can be.

A join or pagination change is complete when the plan shows the intended strategy, the row estimates are plausible, deep pages do not rescan the prefix, and the tiebreaker makes page boundaries deterministic.

## Sources

- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/using-explain.html
- PostgreSQL 19, *Performance Tips* — join and sorting advice, accessed 2026-12-07: https://www.postgresql.org/docs/19/performance-tips.html
- PostgreSQL 19, *SELECT* — `LIMIT`, `OFFSET`, `FETCH FIRST`, locking clause, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-select.html
- PostgreSQL 19, *VALUES Lists* and *LATERAL*, accessed 2026-12-07: https://www.postgresql.org/docs/19/queries-table-expressions.html
- PostgreSQL 19, *DECLARE* cursor, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-declare.html
- PostgreSQL 19, *Multicolumn Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-multicolumn.html
- Markus Winand, *Use The Index, Luke!* — pagination, accessed 2026-12-07: https://use-the-index-luke.com/no-offset
