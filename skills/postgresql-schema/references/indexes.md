# Indexes

## When to load this reference

Load when choosing an index type, column order or operator class; when a query needs a covering, partial or expression index; when deciding whether an index is worth its write cost; or when a concurrent build failed. Load with the measured query and predicate, not from a table name alone. Query-plan diagnosis belongs to `postgresql-queries`; this reference owns index design and cost.

## Index types

| Type | Best for | Limits and cost |
|---|---|---|
| B-tree | Equality, range, `ORDER BY`, joins on ordered scalars; the default. | Large on wide keys; every index adds write and WAL cost. |
| Hash | Equality only. | No range or ordering; rarely better than B-tree; WAL-logged since 10. |
| GIN | `jsonb`, arrays, full-text, trigram membership. | Slow and large to update; pending list; choose the operator class for the operators used. |
| GiST | Ranges, geometry, nearest-neighbour, exclusion constraints. | Lossy searches; index build can be slow; `btree_gist` adds scalar equality. |
| SP-GiST | Non-balanced structures: quadtree, k-d tree, suffix trees. | Specialised; fewer opclasses than GiST. |
| BRIN | Very large, naturally ordered tables with range predicates. | Tiny index; useful only when physical order correlates with the column; `pages_per_range` matters. |

B-tree deduplication is on by default; `INCLUDE` columns disable deduplication. `fillfactor` defaults to 90 for B-tree and 100 for tables. A lower B-tree fillfactor leaves room for updates; a lower table fillfactor preserves HOT updates when indexed columns are not changed.

## Designing from queries

1. Write the exact predicate, join and ordering. Note equality columns, range columns and the desired output order.
2. Put equality columns first, then the range/sort column; a multicolumn B-tree can serve `WHERE tenant_id = $1 ORDER BY created_at DESC`.
3. Add `INCLUDE` only for columns the query reads and the index does not already key, and only when an index-only scan is realistic.
4. Consider a partial index when the hot query always filters the same state; the predicate must be implied by the query.
5. Consider an expression index when the query uses a stable expression; the query must match the expression and collation exactly.
6. Check selectivity and write rate. An index on a low-cardinality column is usually not worth it unless it is partial or part of a composite key.
7. Verify with `EXPLAIN (ANALYZE, BUFFERS)` and compare estimated with actual rows.

```sql
-- Tenant-scoped history, newest first; covering the list payload.
CREATE INDEX CONCURRENTLY orders_tenant_created_idx
  ON app.orders (tenant_id, created_at DESC)
  INCLUDE (total_minor, currency);

-- Only open orders are queried hot.
CREATE INDEX CONCURRENTLY orders_open_idx
  ON app.orders (tenant_id, created_at)
  WHERE status = 'open';

-- Case-insensitive lookup; the query must use lower(email).
CREATE INDEX CONCURRENTLY customers_email_lower_idx
  ON app.customers (lower(email));
```

An index-only scan still visits the heap when the visibility map says a page is not all-visible. `EXPLAIN (ANALYZE, BUFFERS)` reports heap fetches; a table with recent writes or insufficient vacuum may not benefit. `VACUUM` maintains the map, not the index alone.

Collation matters. A `text` index uses the column collation; a query with a different collation or `text_pattern_ops` requirement may not use it. For prefix `LIKE` under the C collation, the `text_pattern_ops` opclass can help; state the collation assumption.

## Cost, redundancy and removal

Every index consumes disk, cache, WAL and write CPU. On an insert-heavy table, ten indexes can dominate the write path. Before adding one:

- measure the query without it and estimate the rows and buffer reads;
- check whether an existing index already serves the predicate (a prefix of a composite index may be enough);
- state the write and storage cost in the proposal;
- remove an index only after checking constraint ownership, standby usage and statistics resets.

```sql
SELECT indexrelname, idx_scan, idx_tup_read,
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE relname = 'orders'
ORDER BY idx_scan, pg_relation_size(indexrelid) DESC;
```

`idx_scan = 0` is a hint, not proof: statistics can be reset, a standby may use the index for its own queries, and a unique index may exist only to enforce a constraint. An index owned by a `UNIQUE` or `PRIMARY KEY` constraint cannot be dropped with `DROP INDEX`; drop the constraint or use `ALTER TABLE ... DROP CONSTRAINT`. Duplicate detection requires comparing `indkey`, `indclass`, `indpred` and `indexprs`; inspect `pg_get_indexdef()` rather than relying on names.

## Concurrent builds

```sql
CREATE INDEX CONCURRENTLY orders_status_idx ON app.orders (status);
```

`CONCURRENTLY` takes `SHARE UPDATE EXCLUSIVE`, performs two table scans, waits for older snapshots and cannot run inside a transaction block. It is slower and uses more I/O than a normal build. On failure it leaves an index with `indisvalid = false`; that index consumes write overhead and is ignored by queries. Drop it and rebuild:

```sql
SELECT indexrelid::regclass, indisvalid FROM pg_index
WHERE indrelid = 'app.orders'::regclass AND NOT indisvalid;
DROP INDEX CONCURRENTLY app.orders_status_idx;
```

On a partitioned table, `CREATE INDEX CONCURRENTLY` is not supported directly. Create the parent index with `ONLY`, build each partition index concurrently, then attach:

```sql
CREATE INDEX orders_tenant_time_idx ON ONLY app.orders (tenant_id, created_at DESC);
CREATE INDEX CONCURRENTLY orders_2026_12_tenant_time_idx
  ON app.orders_2026_12 (tenant_id, created_at DESC);
ALTER INDEX orders_tenant_time_idx
  ATTACH PARTITION orders_2026_12_tenant_time_idx;
```

The parent index is invalid until every partition is attached, so queries will not use it yet. A failed concurrent unique build can still enforce uniqueness during its second scan; investigate before retrying.

## Verification

- `EXPLAIN (ANALYZE, BUFFERS)` uses the intended index and shows acceptable heap fetches.
- `pg_index.indisvalid` and `indisready` are true for every index.
- `pg_stat_user_indexes` shows usage after a representative workload; explain zero-use indexes.
- Index size and total relation size are recorded before and after.
- Write rate, WAL volume and replication lag are observed during the build.
- The query's collation and operator class match the index definition.

## Sources

- PostgreSQL 19 indexes, multicolumn, partial, expression and index-only scans, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes.html
- PostgreSQL 19 index types and operator classes, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes-types.html
- PostgreSQL 19 `CREATE INDEX`, `CONCURRENTLY`, `INCLUDE` and storage parameters, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 `REINDEX`, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-reindex.html
- PostgreSQL 19 `pg_index` and `pg_stat_user_indexes`, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19 partitioning and per-partition index attachment, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-partitioning.html
