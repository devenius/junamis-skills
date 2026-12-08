# Query performance

## When to load this reference

Load when a list endpoint is slow, a query count grows with rows, memory climbs on a large table, or an index change needs before/after evidence.

## Measure first

```php
DB::listen(fn ($q) => logger($q->sql, ['ms' => $q->time, 'bindings' => $q->bindings]));
// or in a test:
$this->expectsDatabaseQueryCount(4);
```

- Count queries for one request with a small dataset and a large one. A constant count is the goal.
- Time the query in the environment that matters; a laptop on SQLite is not the production engine.
- Use the engine's `EXPLAIN` (and `EXPLAIN ANALYZE` where available) on the real query with real bindings.

## N+1

| Where it hides | Detection | Fix |
|---|---|---|
| Blade loop over a relation | Query count scales with rows | `with()` in the controller |
| Accessor reading another model | Query logged inside serialization | Eager-load or a computed column |
| Resource calling `->count()` | One query per item | `withCount()` |
| Nested resource relation | Depth × rows | Nested `with('a.b')` |
| Auth check in a loop | `can()` per row loading a relation | Preload the relation or check in bulk |

Turn on `Model::preventLazyLoading()` in non-production so a lazy load throws instead of silently issuing a query.

## Unbounded work

- Always paginate lists; cap `per_page` against a maximum.
- Project columns with `select()`; do not ship `SELECT *` to the client.
- Use `chunkById`/`lazyById` for writes and `cursor()` for read-only streaming over large tables.
- Aggregate in SQL (`withSum`, `withAvg`, `groupBy`) instead of loading rows into PHP.
- Bound eager loads with a closure (`->limit`) only where the engine and version support it correctly; otherwise use a dedicated query.

## Indexes

- Match the index to the predicate order: equality columns first, then range, then sort.
- Composite index `(tenant_id, status, created_at)` serves `where tenant_id = ? and status = ? order by created_at`.
- A function on a column (`whereYear(created_at, ...)`) defeats the index; rewrite as a range.
- `LIKE '%term%'` cannot use a normal index; use a full-text or trigram index if the engine supports it.
- Verify with `EXPLAIN` that the index is chosen, then re-measure. Remove indexes that no query uses.

## Joins and duplicates

- A `has`/`whereHas` is usually a subquery and safe; a join to a has-many multiplies parent rows. Add `distinct` or aggregate.
- Count after a join can be wrong; count the base table.
- Prefer `exists` for a boolean condition.

## Caching

- Cache derived aggregates, not authorization decisions.
- Invalidate on write with a key that includes the tenant and the filter.
- Do not cache a paginated result by page number without a stable ordering key.

## Verification

- Query count and latency before/after, same environment, same dataset.
- `EXPLAIN` before/after an index change.
- A test that fails if the eager load is removed.
- Record what was measured and what was not.
