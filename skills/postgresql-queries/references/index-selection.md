# Index selection

## When to load this reference

Load when an index exists but is not chosen, a new index is proposed, a composite column order is disputed, or a query predicate must be rewritten to use an index. Load it before writing `CREATE INDEX`; index design that ignores workload and write cost is only guesswork.

## Sargability

A predicate is sargable when the planner can translate it into an index range or lookup. Index columns must appear unmodified on one side of an indexable operator.

| Predicate | Sargable? | Fix |
|---|---|---|
| `tenant_id = $1` | Yes | Nothing. |
| `created_at >= $1 AND created_at < $2` | Yes | Prefer a half-open range for timestamps. |
| `lower(email) = $1` | Only with an expression index | Add `CREATE INDEX ... (lower(email))`, or store a normalized column. |
| `date(created_at) = $1` | No for a plain `created_at` index | Rewrite to `created_at >= $1 AND created_at < $1 + interval '1 day'`, or index the expression. |
| `created_at::date = $1` | No | Same range rewrite; a cast on the column removes sargability. |
| `name LIKE 'ann%'` | Yes with the right operator class/collation | See the pattern section. |
| `name LIKE '%ann%'` | No for btree | Trigram GIN (`pg_trgm`) or a search design. |
| `status != 'closed'` | Usually not useful | Negation returns most rows; consider a partial index for the wanted subset. |
| `a = 1 OR b = 2` | Maybe, via BitmapOr | Check the plan; `UNION ALL` can use separate indexes. |
| `(created_at, id) < ($1, $2)` | Yes with a matching composite index | Row comparison is the keyset pattern. |

An implicit cast can break sargability even when the values look compatible: `int8` versus `int4`, `timestamptz` versus `timestamp`, or a domain and its base type. Inspect the index operator class and the expression in the plan's `Index Cond`; if the condition appears as a `Filter` instead, the index is not constraining the scan.

## Composite column order

A btree index serves a leading prefix of its columns. Order by the query's question:

1. **Equality columns first.** They pin the index to a contiguous range.
2. **Ordering column next** when the query sorts and limits.
3. **Range column last**, because a range stops effective use of later columns for further narrowing.

```sql
-- Query: tenant, status equality; newest first; bounded page.
CREATE INDEX orders_tenant_status_created_idx
ON public.orders (tenant_id, status, created_at DESC, id DESC);
```

This supports `WHERE tenant_id = $1 AND status = $2 ORDER BY created_at DESC, id DESC LIMIT 50`. An index on `(created_at)` alone still needs to filter tenant and status; an index on `(tenant_id)` alone still needs to sort. Neither is equivalent.

`(a)` is usually redundant with `(a, b)` for queries that filter on `a` alone, but not for every query: a narrower index is smaller and may be cheaper to scan, and a unique constraint on `(a)` is not replaced by `(a, b)`. Compare definitions, size and `idx_scan` before dropping.

## Index types

| Type | Best for | Limits |
|---|---|---|
| `btree` | Equality, ranges, sorting, prefix `LIKE` | Not for arbitrary containment or full-text. |
| `hash` | Equality only | No ranges, no ordering; write-ahead logging behavior is version-dependent. |
| `gin` | Arrays, `jsonb`, full-text, trigram search | Expensive updates; pending list and fast-update behavior. |
| `gist` | Geometry, ranges, nearest-neighbor | Operator-class specific; can be lossy. |
| `brin` | Very large, physically ordered tables | Only useful when values correlate with physical order; block-range summaries. |

Confirm the extension and operator class exist before proposing `gin_trgm_ops` or `jsonb_path_ops`.

## Partial, expression and covering indexes

**Partial** indexes shrink the structure to the rows a query needs. The query predicate must imply the index predicate for the planner to use it.

```sql
CREATE INDEX jobs_pending_idx
ON public.jobs (run_at)
WHERE status = 'pending';
```

This helps `WHERE status = 'pending' AND run_at <= now()`; it does not help a query that also reads `status = 'running'`. Keep the predicate stable; changing it requires a new index.

**Expression** indexes make a computed predicate sargable. Match the expression exactly, including casts and function volatility.

```sql
CREATE INDEX users_lower_email_idx ON public.users (lower(email));
-- Matches: WHERE lower(email) = $1
```

**Covering** indexes add payload columns with `INCLUDE`, enabling an index-only scan when the visibility map says the heap page is all-visible.

```sql
CREATE INDEX orders_cover_idx
ON public.orders (tenant_id, created_at DESC)
INCLUDE (status, total_cents);
```

An index-only scan still reports `Heap Fetches`; high values mean vacuum or visibility-map lag, not a broken index. Widening `INCLUDE` increases index size and write cost.

## Pattern matching and collation

In a non-C collation, a plain btree on `text` may not support prefix `LIKE` efficiently because comparison uses locale rules. Options:

```sql
-- Pattern operator class for prefix matching.
CREATE INDEX users_name_pattern_idx ON public.users (name text_pattern_ops);

-- Or a C-collation index when the column semantics allow it.
CREATE INDEX users_name_c_idx ON public.users (name COLLATE "C");
```

`text_pattern_ops` supports `LIKE 'prefix%'` but not general ordering under the database collation. `%suffix` and `%infix%` are not btree-friendly; use `pg_trgm` GIN or a dedicated search design. Verify collation and operator class in `pg_get_indexdef` rather than assuming.

## `IN`, `OR` and row comparison

- A moderate `IN` list can use a btree; a very large list may be better as `= ANY($1::type[])` or a join against a values list. Measure the plan rather than assuming a threshold.
- `OR` across different columns may become a `BitmapOr`; if each branch is highly selective, `UNION ALL` with separate indexes can be better, at the cost of deduplication semantics.
- Row comparison `(created_at, id) < ($1, $2)` matches a composite index and expresses keyset pagination without arithmetic on columns.
- `IS NULL` can use a btree; `NOT IN` with a nullable subquery has three-valued semantics and may not behave as intended. Fix the query before blaming the index.

## Why an index is not chosen

| Cause | Evidence | Response |
|---|---|---|
| Predicate not sargable | Condition appears as `Filter`, not `Index Cond` | Rewrite the expression or index it. |
| Leading column missing | Query filters only on the second column | Reorder or add an index for that access path. |
| Low selectivity | Estimate returns a large fraction of the table | Seq scan may be correct; do not force the index. |
| Stale statistics | Estimate far from actual rows | `ANALYZE`; see [statistics](statistics.md). |
| Type or collation mismatch | Cast in the plan, operator class mismatch | Align types or add the matching operator class. |
| Partial predicate mismatch | Index predicate is not implied by the query | Align predicates or create a matching partial index. |
| Invalid or not ready index | `indisvalid = false` | Drop and rebuild safely; investigate the failed build. |
| Table is small | Few pages, seq scan cheap | Accept it; index tuning is not the problem. |
| Cost model prefers sort | Sort is cheaper than index order for the estimated rows | Re-check with actual rows and `work_mem`. |

Inspect definitions and usage before adding anything:

```sql
SELECT indexrelid::regclass AS index,
       pg_get_indexdef(indexrelid) AS definition,
       indisunique, indisvalid, indisready,
       pg_relation_size(indexrelid) AS bytes
FROM pg_index
WHERE indrelid = 'public.orders'::regclass;

SELECT indexrelid::regclass, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
WHERE relid = 'public.orders'::regclass;
```

`idx_scan = 0` is a hint, not proof: the index may enforce uniqueness, serve a rare report or be needed after failover. Check constraints and the workload first.

## Write and storage cost

Every index is a second write target: inserts and non-HOT updates write entries and WAL, updating an indexed column prevents HOT, and larger indexes consume cache and vacuum work. State the size and write path; build with `CREATE INDEX CONCURRENTLY` where supported and sequence it through `database-migrations`.

## Sources

- PostgreSQL 19, *Indexes* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes.html
- PostgreSQL 19, *Multicolumn Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-multicolumn.html
- PostgreSQL 19, *Partial Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-partial.html
- PostgreSQL 19, *Index-Only Scans and Covering Indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-index-only-scans.html
- PostgreSQL 19, *Operator Classes and Operator Families*, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-opclass.html
- PostgreSQL 19, *CREATE INDEX*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19, *pg_index* and *pg_stat_user_indexes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
