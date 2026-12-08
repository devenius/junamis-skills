# Verification fixtures

## When to load this reference

Load when a model or schema review needs executable proof: the rows that must be rejected, the rows that must be accepted, and the queries that detect drift. Load it before claiming a constraint works.

A constraint is unproven until a bad row fails and a legitimate neighbour succeeds. Run fixtures on a copy or a disposable database, never on production; the user runs DDL and data changes.

## Fixture design

For every invariant, write three fixtures:

| Fixture | Purpose | Expected |
|---|---|---|
| Violating row | Proves the rule is enforced | Statement fails with the named constraint |
| Legitimate neighbour | Proves the rule is not over-broad | Statement succeeds |
| Boundary row | Proves the edge is understood | Success or failure as documented |

Name the fixture after the invariant, not the table. Record the engine, version and session settings (isolation, `foreign_keys`, time zone, SQL mode) with the result.

## Example invariants and rows

### One active membership per person per workspace

```text
setup: memberships(tenant_id, user_id, status, deleted_at)
violating: insert ('t1', 'u1', 'active', null) when one active row exists
neighbour: insert ('t1', 'u1', 'invited', null)
neighbour: insert ('t2', 'u1', 'active', null)   -- different tenant
neighbour: insert ('t1', 'u1', 'active', now())  -- soft-deleted history
```

Mechanism: partial unique index on `(tenant_id, user_id)` where `status = 'active'` and `deleted_at IS NULL` (syntax varies by engine). Accept the unique violation as a normal conflict and return a domain error.

### Tenant cannot reference another tenant's parent

```text
setup: orders(tenant_id, id) and order_items(tenant_id, order_id)
violating: insert order_items('t1', order_id belonging to 't2')
neighbour: insert order_items('t1', order_id belonging to 't1')
```

Mechanism: composite foreign key `(tenant_id, order_id)` referencing `(tenant_id, id)`, or a constraint that includes the tenant key. A single-column foreign key does not prevent the cross-tenant reference.

### Order total agrees with line items

```text
setup: orders.total_minor, order_items(price_minor, quantity)
violating: set total_minor to a value that differs from sum(price_minor * quantity)
neighbour: recompute and store the exact sum
```

If the total is maintained, prove the writer runs in the same transaction and that a direct update cannot bypass it. If it is derived, prove the read query is bounded and uses the intended index. A `CHECK` cannot reference other rows on most engines, so do not promise one.

### Non-overlapping validity periods

```text
setup: prices(entity_id, valid_from, valid_to)
violating: insert [2026-01-01, 2026-07-01) when [2026-06-01, 2026-12-01) exists
neighbour: insert [2026-07-01, 2026-12-01)   -- shared boundary, half-open
neighbour: insert [2026-12-01, null)          -- open-ended
```

Mechanism: exclusion constraint where supported; otherwise a conflict row updated by both writers or a serialized transaction. Test the exact boundary, not only the obvious overlap.

### Soft delete allows recreation

```text
setup: accounts(email, deleted_at)
violating: insert the same active email twice
neighbour: insert the same email after the first row is soft-deleted
```

Mechanism: partial unique index over live rows. A plain unique constraint fails the legitimate case; that is a modeling defect, not a data problem.

### Null semantics

```text
setup: products(sku UNIQUE, price CHECK (price > 0))
violating: insert price = -1
violating: insert price = null when null is not allowed
neighbour: insert price = 0 only if zero is a valid price
```

If two nulls are accepted by the unique constraint and that is wrong, use a not-null constraint or the engine's null-distinct option. If `CHECK (price > 0)` passes a null, that is expected; add `NOT NULL`.

## Drift and orphan detection

Run read-only queries and compare counts. Adapt names and syntax to the engine.

```sql
-- orphan children (no matching parent)
SELECT count(*) FROM order_items i
LEFT JOIN orders o ON o.id = i.order_id
WHERE o.id IS NULL;

-- cross-tenant references
SELECT count(*) FROM order_items i
JOIN orders o ON o.id = i.order_id
WHERE i.tenant_id <> o.tenant_id;

-- duplicate active records
SELECT tenant_id, user_id, count(*)
FROM memberships
WHERE status = 'active' AND deleted_at IS NULL
GROUP BY tenant_id, user_id
HAVING count(*) > 1;

-- denormalized total drift
SELECT o.id, o.total_minor, sum(i.price_minor * i.quantity) AS computed
FROM orders o JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.total_minor
HAVING o.total_minor <> sum(i.price_minor * i.quantity);

-- validity overlap
SELECT a.id, b.id
FROM prices a JOIN prices b
  ON a.entity_id = b.entity_id AND a.id < b.id
 AND a.valid_from < coalesce(b.valid_to, 'infinity')
 AND b.valid_from < coalesce(a.valid_to, 'infinity');
```

Treat any nonzero result as a finding: the constraint is missing, disabled, or bypassed by a writer. Do not "fix" data before identifying which path allowed it.

## Engine-specific checks

| Engine | Verify |
|---|---|
| PostgreSQL | `pg_constraint.convalidated`, `pg_index.indisvalid`, constraint definitions via `pg_get_constraintdef()`; run as the application role too. |
| MySQL | `information_schema.CHECK_CONSTRAINTS`, `SHOW CREATE TABLE`, `@@sql_mode`, engine per table; older servers may not enforce `CHECK`. |
| SQLite | `PRAGMA foreign_keys` on every connection, `PRAGMA foreign_key_check`, `PRAGMA integrity_check`, table SQL in `sqlite_schema`. |
| MongoDB | Collection validator and validation level/action, unique index existence, sample invalid documents, transaction topology. |

## Completion checklist

- [ ] Every invariant has a named violating fixture and a legitimate neighbour.
- [ ] Boundary rows are tested, including null, empty, zero and open-ended ranges.
- [ ] Tenant isolation is tested with two tenants, not one.
- [ ] Fixtures run as the application role, not only as an owner or superuser.
- [ ] Drift queries return zero on the corrected model and were actually run.
- [ ] Any unrun fixture is reported as a plan, not as a passed check.

## Sources

- PostgreSQL 19, *Constraints*, accessed 2026-12-08: https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- SQLite, *Foreign Key Support* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/foreignkeys.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MySQL 8.4 Reference Manual, *CHECK Constraints*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/
