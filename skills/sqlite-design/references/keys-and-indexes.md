# Keys and indexes

## When to load this reference

Load when choosing a primary key, deciding on `WITHOUT ROWID`, defining foreign keys, or designing composite, partial, expression or covering indexes for known queries.

## Primary keys

- `INTEGER PRIMARY KEY` is the rowid alias: one B-tree, fastest joins, smallest index entries. Prefer it for entity tables unless the id must be unique across shards or hidden from users.
- A non-integer `PRIMARY KEY` creates a separate unique index and leaves the rowid as the real key. Queries that use the declared key go through that index.
- `WITHOUT ROWID` stores the row in the primary-key B-tree. It is best for small rows with a natural composite key (join tables, key-value settings) and worst for wide rows or large blobs, because secondary indexes carry the full primary key.
- `AUTOINCREMENT` only matters when rowid reuse after deletion would be harmful. It maintains a `sqlite_sequence` row and adds a write.

## Foreign keys

Foreign keys are declared in DDL but enforced only when `PRAGMA foreign_keys=ON` on the connection, and the pragma is a no-op inside a transaction.

```sql
PRAGMA foreign_keys = ON;
CREATE TABLE invoice (
  id        INTEGER PRIMARY KEY,
  customer  INTEGER NOT NULL REFERENCES customer(id) ON DELETE RESTRICT
);
CREATE INDEX invoice_customer ON invoice(customer);
```

Rules:

- Index the child key. Without it, deleting or updating a parent scans the whole child table.
- The parent key must be a `PRIMARY KEY` or have a `UNIQUE` index with matching collation.
- `ON DELETE`/`ON UPDATE` default to `NO ACTION`; choose `RESTRICT`, `CASCADE`, `SET NULL` or `SET DEFAULT` deliberately.
- `DEFERRABLE INITIALLY DEFERRED` allows cycles and rebuilds, but violations surface at `COMMIT`.
- Run `PRAGMA foreign_key_check;` on legacy data before enabling enforcement; fix orphans first.
- During a table rebuild, disable foreign keys (they cannot change inside the transaction), rebuild, check, then re-enable.

## Index design

SQLite uses B-tree indexes. A composite index serves a query when the query's equality predicates match a prefix, followed by a range, followed by the sort order.

```
CREATE INDEX orders_customer_status ON orders(customer_id, status, created_at);
-- Serves: WHERE customer_id = ? AND status = ? ORDER BY created_at
-- Not:    WHERE status = ?              (leading column missing)
```

- **Covering index**: include every column the query reads so SQLite can answer from the index alone. Verify with `EXPLAIN QUERY PLAN` for `COVERING INDEX`.
- **Partial index**: `CREATE INDEX ... WHERE status='open'` is smaller and faster when the query uses the same predicate.
- **Expression index**: `CREATE INDEX ... ON t(lower(email))` helps only if the query uses exactly `lower(email)`.
- **Unique index**: enforces a rule and provides lookup; multiple NULLs are allowed.
- **Collation**: an index on a column uses the column's collation; a `NOCASE` comparison needs a matching index.

## Cost and evidence

Every index adds write cost, WAL volume and file size, and must be maintained on insert, update and delete. Before adding one:

1. Capture the real query and `EXPLAIN QUERY PLAN` before the change.
2. Add the index and re-capture.
3. Measure with representative data; run `ANALYZE` (or `PRAGMA optimize`) so statistics exist.
4. Remove indexes that are unused or redundant with a longer composite index.

`sqlite_stat1` holds the planner statistics. Stale statistics after a large data change can produce a bad plan; re-run `ANALYZE`.

## Discovery commands

```sql
PRAGMA index_list('orders');
PRAGMA index_info('orders_customer_status');
PRAGMA foreign_key_list('invoice');
EXPLAIN QUERY PLAN SELECT ...;
SELECT * FROM sqlite_stat1 WHERE tbl='orders';
```

## Checklist

- Rowid strategy chosen and justified.
- `WITHOUT ROWID` only where its trade-offs are understood.
- Foreign keys enabled per connection and child keys indexed.
- Each index tied to a real query and its write cost named.
- Plan captured before and after, with statistics current.
