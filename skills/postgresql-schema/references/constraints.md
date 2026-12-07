# Constraints

## When to load this reference

Load when choosing a constraint form, enforcing an invariant that spans rows or tables, adding a constraint to a large live table, or deciding whether a rule can be declarative at all. Load before writing `CHECK`, `NOT NULL`, `UNIQUE`, `PRIMARY KEY`, `FOREIGN KEY`, `EXCLUDE` or domain DDL, and when a migration must avoid a long blocking validation.

## Constraint forms

| Form | Enforces | Validation on add | Lock and cost | Notes |
|---|---|---|---|---|
| `CHECK` | A row-local Boolean expression | Scans the table unless `NOT VALID` | `ACCESS EXCLUSIVE` to add; `SHARE UPDATE EXCLUSIVE` to validate | Passes when the expression is `NULL`; combine with `NOT NULL` when null must fail. |
| `NOT NULL` | No null in the column | On an existing column, scans unless a valid `CHECK` proves it; 18+ supports `NOT VALID` | `ACCESS EXCLUSIVE`; the scan can dominate | `SET NOT NULL` validates an existing invalid not-null constraint; a new column with a non-volatile default is metadata-only. |
| `UNIQUE` | No duplicate non-null combination; nulls distinct by default | Builds a unique B-tree | `ACCESS EXCLUSIVE`; blocks writes for the build | `NULLS NOT DISTINCT` (15+) changes null treatment; not allowed on a primary key. |
| `PRIMARY KEY` | Unique plus not-null row identity | Builds a unique B-tree and validates not-null | `ACCESS EXCLUSIVE` | One per table; secondary indexes reference the heap TID, not the key. |
| `FOREIGN KEY` | Referencing rows exist in the parent | Scans the child unless `NOT VALID` | `SHARE ROW EXCLUSIVE` on child and parent to add; `SHARE UPDATE EXCLUSIVE` to validate, plus `ROW SHARE` on the parent | Does not index the child; `MATCH FULL` and `ON DELETE` actions matter. |
| `EXCLUDE` | No two rows satisfy the operator pair | Builds a GiST/SP-GiST index and scans | `ACCESS EXCLUSIVE`; no concurrent form | Overlap rules; scalar equality needs `btree_gist`. |
| Domain `CHECK` | A reusable rule for every column of the domain | Validates existing values when added | Locks dependent tables | A domain change is a schema migration, not a free edit. |

## Adding constraints without a long block

The safe pattern separates the brief catalog change from the long scan:

```sql
-- Add without scanning existing rows; new writes are still checked.
ALTER TABLE app.orders
  ADD CONSTRAINT orders_total_positive CHECK (total_minor >= 0) NOT VALID;

-- Scan under SHARE UPDATE EXCLUSIVE; reads and writes continue.
ALTER TABLE app.orders VALIDATE CONSTRAINT orders_total_positive;

-- Confirm the catalog state.
SELECT conname, convalidated FROM pg_constraint
WHERE conrelid = 'app.orders'::regclass AND conname = 'orders_total_positive';
```

`NOT VALID` does not mean unenforced: new and updated rows must satisfy it immediately. Only pre-existing rows are exempt until validation. If validation fails, keep the constraint `NOT VALID`, repair the data in batches, then validate again.

For a unique constraint on a large table, build the index concurrently first and attach it:

```sql
CREATE UNIQUE INDEX CONCURRENTLY customers_tenant_email_key
  ON app.customers (tenant_id, email);
ALTER TABLE app.customers
  ADD CONSTRAINT customers_tenant_email_key UNIQUE USING INDEX customers_tenant_email_key;
```

The index must be a plain B-tree on columns, with default sort order and no predicate or expression, and the form is not supported on partitioned tables. A unique *expression* rule (for example `lower(email)`) can be enforced by a unique expression index, but that index cannot be attached as a constraint with `USING INDEX`.

## Not-null without a full scan on older versions

Before PostgreSQL 18, the portable pattern is a validated check followed by `SET NOT NULL`:

```sql
ALTER TABLE app.orders
  ADD CONSTRAINT orders_customer_not_null CHECK (customer_id IS NOT NULL) NOT VALID;
ALTER TABLE app.orders VALIDATE CONSTRAINT orders_customer_not_null;
ALTER TABLE app.orders ALTER COLUMN customer_id SET NOT NULL;
ALTER TABLE app.orders DROP CONSTRAINT orders_customer_not_null;
```

PostgreSQL 18 stores not-null constraints in `pg_constraint` and allows the `NOT VALID` attribute; verify the exact syntax on the target minor before relying on it. Either way, `SET NOT NULL` on a column with no proof still scans the table under `ACCESS EXCLUSIVE`.

## Foreign keys and actions

| Action | Meaning | Use when |
|---|---|---|
| `NO ACTION` (default) | Check at end of statement/transaction; can be deferred | The default; allows a transaction to fix the reference. |
| `RESTRICT` | Reject immediately; cannot be deferred | The reference must never dangle, even transiently. |
| `CASCADE` | Delete/update child rows | The child cannot exist without the parent; review the blast radius. |
| `SET NULL` | Null the referencing columns | The relationship is optional; columns must be nullable or a column list must exclude key parts. |
| `SET DEFAULT` | Set the default value | A valid default row always exists; otherwise the action fails. |

`MATCH SIMPLE` (default) lets a composite foreign key with any null column escape the check. `MATCH FULL` requires all columns null or all non-null; it is the safer choice for optional composite relationships. A composite key that includes `tenant_id` prevents cross-tenant references.

```sql
ALTER TABLE app.orders
  ADD CONSTRAINT orders_customer_fk
  FOREIGN KEY (tenant_id, customer_id)
  REFERENCES app.customers (tenant_id, id)
  MATCH FULL
  ON DELETE RESTRICT
  DEFERRABLE INITIALLY IMMEDIATE;
```

Deferrable foreign keys and unique/exclusion constraints can be checked at commit with `SET CONSTRAINTS ... DEFERRED`. This helps circular references and bulk loads, but moves errors to commit time and can hold locks longer. `CHECK` and `NOT NULL` are never deferrable.

## Exclusion constraints for overlap

An exclusion constraint is the declarative way to prevent two bookings for the same room from overlapping:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE app.bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (room_id WITH =, during WITH &&);
```

`during` is a `tstzrange`; `&&` is range overlap. The scalar equality on `room_id` needs the `btree_gist` extension, which must be allowlisted on a managed platform. Use `'[)'` bounds consistently so adjacent bookings do not overlap. Exclusion constraints on partitioned tables require PostgreSQL 17+; on older versions enforce per partition or with a trigger, and test the race.

## Null semantics to test

- `CHECK (total_minor > 0)` passes when `total_minor` is `NULL`; add `NOT NULL` or write `total_minor IS NOT NULL AND total_minor > 0` if null is invalid.
- A unique constraint treats nulls as distinct unless `NULLS NOT DISTINCT` is declared (15+); two rows with null email can coexist by default.
- A primary key is always not-null; do not rely on a separate unique index to make it so.
- `IS DISTINCT FROM` gives null-safe comparison inside a check when null is a meaningful value.
- An exclusion constraint permits rows where the comparison returns false or null; test boundary and null range cases explicitly.

## Validation and completion

- Apply the constraint to a production-like copy; record add and validate times and locks.
- Insert rows that must fail: duplicate key, negative total, null required value, cross-tenant reference, overlapping range.
- Insert rows that must pass: boundary values, adjacent non-overlapping ranges, null optional columns.
- Check `pg_constraint.convalidated` and confirm the name is stable for future migrations.
- For a foreign key, test a parent delete and confirm the chosen action; confirm the child index is used.
- State which constraints are `NOT VALID`, why, and the repair/validation plan.

## Sources

- PostgreSQL 19 constraints, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-constraints.html
- PostgreSQL 19 `ALTER TABLE` (`NOT VALID`, `VALIDATE CONSTRAINT`, `USING INDEX`), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE TABLE` constraint syntax, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createtable.html
- PostgreSQL 19 `CREATE INDEX` (`CONCURRENTLY`, unique indexes), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 18 release notes (not-null constraints in `pg_constraint`, `NOT VALID`), accessed 2026-12-07: https://www.postgresql.org/docs/18/release-18.html
- PostgreSQL 17 release notes (exclusion constraints on partitioned tables), accessed 2026-12-07: https://www.postgresql.org/docs/17/release-17.html
- PostgreSQL 19 `btree_gist`, accessed 2026-12-07: https://www.postgresql.org/docs/19/btree-gist.html
