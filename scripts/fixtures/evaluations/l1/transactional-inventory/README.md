# Transactional inventory (L1-A)

A small Python 3 standard-library inventory workflow that exercises one shared
scenario across three first-party skills:

| Skill | What the fixture exercises |
|---|---|
| `sqlite-design` | `STRICT` tables, `CHECK`/`UNIQUE`/`FOREIGN KEY` constraints, a composite index matched to the order query, WAL, `integrity_check`. |
| `backend-data-access` | Repository functions take an explicit connection handle, never commit, and return rows instead of leaking query builders; the use case owns the unit of work. |
| `backend-business-logic` | A sale is one invariant with one commit point: guarded stock decrement, order + line in the same transaction, domain error and full rollback on oversell. |

The manifest declares `sqlite-design` as its single catalog skill; the other two
are covered by the same scenario and documented here.

## Layout

```
schema.sql              DDL: products, orders, order_items, indexes
inventory/db.py         connection factory (foreign_keys, WAL, busy_timeout)
inventory/repository.py data access, explicit connection, no commits
inventory/service.py    unit of work and the record_sale use case
inventory/errors.py     domain failures (no database text)
tests/test_inventory.py unittest behaviours, each printing PASS/FAIL
tests/support.py        temp databases and shared helpers
```

## How it runs

`python3 -m unittest discover -s tests -v` from this directory.

- Every test uses a database from `tempfile.mkdtemp()` and removes it in
  cleanup.
- `tests/support.py` also keeps one database at
  `$TMPDIR/l1-transactional-inventory/app.db` so the manifest's second command
  can run `sqlite3 ... 'PRAGMA integrity_check;'` against a database a test
  really wrote. `TMPDIR` is private and disposable for an L1 run, so the file
  is removed with the run directory; the tests recreate it at startup.

## Behaviours

1. A successful sale decrements stock and inserts the order and its line.
2. An oversell raises and rolls back both the inserted order and the stock.
3. An unknown product raises and leaves no order.
4. A non-positive sale quantity is rejected before any write.
5. A duplicate `(order, product)` line is rejected by `UNIQUE`.
6. A zero or negative quantity is rejected by `CHECK (qty > 0)`.
7. Negative stock is rejected by `CHECK (stock >= 0)`.
8. `order_items` foreign keys reject an unknown product and an unknown order.
9. The order-lines query uses `idx_order_items_order_product`.
10. Two connections use WAL and a busy timeout, see only committed state, and a
    second writer reports the lock after the timeout.
11. `PRAGMA integrity_check` and `PRAGMA foreign_key_check` are clean.
