# InnoDB keys and indexes

## When to load this reference

Load when choosing a primary key, designing secondary or covering indexes, reviewing an existing index set, or explaining index cost.

## The clustered index

InnoDB stores row data in the leaf pages of the clustered index. The clustered index is:

1. the `PRIMARY KEY` if one is declared;
2. otherwise the first `UNIQUE` index whose columns are all `NOT NULL`;
3. otherwise a hidden `GEN_CLUST_INDEX` on a 6-byte row ID.

Consequences:

- Every secondary index entry stores the primary-key columns as its row pointer.
- A wide primary key inflates every secondary index and every foreign-key index.
- A random primary key inserts into random leaf pages, causing page splits and fragmentation.
- An ordered primary key (`AUTO_INCREMENT`, or a time-ordered UUID mapped to `BINARY(16)`) keeps inserts local.
- Rows are physically ordered by primary key, so primary-key range scans are sequential and secondary-key scans are not.

The hidden row ID is a real cost: you cannot query it directly, and you lose control of locality. Always declare a primary key.

## Primary-key choices

| Option | Width | Locality | Notes |
|---|---|---|---|
| `BIGINT AUTO_INCREMENT` | 8 bytes | Excellent | Narrow, ordered; exposes sequence and is awkward across shards or offline inserts. |
| Random `UUID()` as `CHAR(36)` | 36 bytes (`utf8mb4` can be more) | Poor | Widest and worst for InnoDB locality. Avoid as the clustered key. |
| Random UUID as `BINARY(16)` | 16 bytes | Poor | Smaller, still random. |
| Time-ordered UUID as `BINARY(16)` | 16 bytes | Good | Sortable, opaque, shard-friendly. Needs a generator contract. |
| Natural key (email, ISBN) | Varies | Depends | Changes over time and widens every index; prefer a surrogate key plus a unique constraint. |

Guidance: choose a surrogate, ordered, narrow primary key; keep natural keys as unique secondary constraints. Document the choice.

## Secondary indexes

- B-tree, ordered by the index columns then the primary key.
- Leftmost-prefix rule: an index on `(a, b, c)` serves `a`, `(a, b)`, `(a, b, c)`; it does not serve `b` alone.
- A covering index contains every column the query reads (including the primary key, which is implicit). It avoids the clustered-index lookup.
- Index condition pushdown lets the engine filter on index columns before the row lookup, but it does not make a non-covering index covering.
- Multi-range read can batch primary-key lookups; check whether the plan uses it rather than assuming.

```sql
EXPLAIN SELECT id, status FROM orders WHERE tenant_id = 7 AND status = 'open' ORDER BY created_at DESC LIMIT 50;
-- candidate: (tenant_id, status, created_at)  -> equality, equality, sort; covering only if id/status are included
```

## Composite order

Derive the order from the query:

1. equality predicates (`tenant_id = ?`);
2. the column used for sorting (`ORDER BY created_at`);
3. range predicates (`created_at > ?`) last, because a range stops the index from being used for later columns.

A common mistake is `(status, created_at)` when the query also filters `tenant_id`: the leftmost column is not the most selective equality predicate.

## Prefix indexes

For long `VARCHAR`/`TEXT` columns, an index on a prefix saves space:

```sql
ALTER TABLE articles ADD INDEX idx_slug (slug(32));
```

Limits: a prefix index cannot be covering for the full column, cannot be used for `ORDER BY` on the full value, and the chosen length must be selective enough. Measure distinct prefixes rather than guessing.

## Key length and charset

With `utf8mb4`, a `VARCHAR(255)` column can consume up to 1020 bytes of key space (4 bytes per character), plus length bytes. InnoDB has a maximum index key length (3072 bytes with the default page size in modern versions, but verify on the target). Prefer `VARCHAR` sized to the real data, and consider `BINARY(16)` for identifiers.

## Invisible and descending indexes

- Invisible indexes (8.0+) remain maintained but are ignored by the optimizer. Use them to test whether an index can be removed before dropping it.
- Descending indexes (8.0+) let a mixed `ORDER BY a ASC, b DESC` use one index. Older versions parse the syntax but ignore direction.

```sql
ALTER TABLE orders ALTER INDEX idx_old INVISIBLE;  -- observe plans, then drop
ALTER TABLE orders DROP INDEX idx_old;
```

## Index cost and redundancy

- Every index costs insert/update/delete work, buffer-pool space and backup size.
- `(a)` is usually redundant with `(a, b)` unless `a` alone must be unique or is needed by a foreign key.
- Duplicate and near-duplicate indexes are common after ORM-driven migrations. Detect with `information_schema.STATISTICS` and `sys.schema_redundant_indexes`.
- Removing an index must account for foreign keys and uniqueness, not just read plans.

## Discovery queries

```sql
SHOW INDEX FROM orders;
SELECT INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS cols, NON_UNIQUE
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
GROUP BY INDEX_NAME, NON_UNIQUE;
SELECT * FROM sys.schema_redundant_indexes;
SELECT INDEX_NAME, STAT_NAME, STAT_VALUE FROM mysql.innodb_index_stats
WHERE database_name = DATABASE() AND table_name = 'orders';
```
