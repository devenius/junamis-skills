# Constraints and integrity

## When to load this reference

Load when adding foreign keys, unique constraints, checks or defaults, or when deciding how MySQL enforces (or fails to enforce) an invariant.

## What MySQL enforces

| Mechanism | Enforced by | Notes |
|---|---|---|
| `PRIMARY KEY` | InnoDB | Implies `NOT NULL` and uniqueness; clustered index. |
| `UNIQUE` | InnoDB | Multiple `NULL`s are allowed because `NULL` is distinct. |
| `FOREIGN KEY` | InnoDB | Requires an index on the child columns; InnoDB creates one if absent. |
| `CHECK` | MySQL 8.0.16+ | Parsed and ignored before 8.0.16. Not enforced by all older forks. |
| `NOT NULL` | Server | Rejects `NULL`; beware non-strict SQL mode converting to defaults for inserts. |
| `DEFAULT` | Server | Applies when the column is omitted, not when `NULL` is inserted explicitly. |
| `AUTO_INCREMENT` | InnoDB | Monotonic per table; values can have gaps after rollbacks. |
| Triggers | Server | Can enforce cross-row rules, with hidden cost and replication implications. |

MySQL has no deferrable constraints and no exclusion constraints. Every check happens at statement time, so transaction order matters.

## Unique constraints

```sql
ALTER TABLE users ADD UNIQUE KEY uq_users_tenant_email (tenant_id, email);
```

- The uniqueness is over the pair; the same email can exist in two tenants.
- `NULL` in either column makes the row distinct, so a nullable tenant or email weakens the guarantee. Use `NOT NULL` when the invariant is "exactly one".
- Order the columns for the queries that use the index, not just for uniqueness. A unique index is also a read index.

## Foreign keys

```sql
ALTER TABLE orders
  ADD CONSTRAINT fk_orders_customer
  FOREIGN KEY (customer_id) REFERENCES customers (id)
  ON DELETE RESTRICT ON UPDATE RESTRICT;
```

- The parent columns must be indexed (primary or unique).
- The child columns need an index. Define it explicitly with the columns your queries use; otherwise InnoDB may create one you do not want.
- `ON DELETE CASCADE` can silently delete large subtrees and amplify lock time. Prefer `RESTRICT` plus explicit application deletes unless the cascade is truly the domain rule.
- Cross-engine foreign keys are not supported; both tables must be InnoDB.
- Foreign keys on partitioned tables are not supported in MySQL InnoDB.
- Dropping an index required by a foreign key fails; drop the constraint or add a replacement first.

```sql
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE REFERENCED_TABLE_SCHEMA = DATABASE();
```

## CHECK constraints

```sql
ALTER TABLE orders ADD CONSTRAINT chk_orders_total CHECK (total >= 0);
```

- Enforced from MySQL 8.0.16. On 5.7 and earlier, and on some forks, it is parsed and ignored.
- Check the version before relying on it, and test with an insert that must fail.
- `CHECK` cannot reference other tables or nondeterministic functions.

## Generated columns and constraints

Generated columns can participate in indexes and constraints:

```sql
ALTER TABLE users ADD COLUMN email_lower VARCHAR(255)
  GENERATED ALWAYS AS (LOWER(email)) STORED,
  ADD UNIQUE KEY uq_users_email_lower (email_lower);
```

This makes case-insensitive uniqueness explicit instead of depending on collation. It costs storage for `STORED` and a rebuild when added to a large table.

## Normalization versus denormalization

- Normalize first: one fact in one place, updates cannot create anomalies.
- Denormalize only for a named read path with measured benefit, and own the consistency mechanism:
  - generated column for a deterministic expression;
  - trigger or application transaction for a copied value;
  - scheduled or event-driven rebuild for an aggregate.
- Every denormalized copy needs a staleness statement and a repair procedure.
- Do not denormalize to avoid a join before measuring the join.

## Test constraints adversarially

On a copy, attempt the inserts and updates that must fail:

```sql
-- duplicate tenant email
INSERT INTO users (tenant_id, email) VALUES (1, 'a@x');
INSERT INTO users (tenant_id, email) VALUES (1, 'a@x');  -- must fail
-- negative total
INSERT INTO orders (total) VALUES (-1);                   -- must fail if CHECK is enforced
-- orphan child
INSERT INTO orders (customer_id) VALUES (999999);         -- must fail if FK exists
```

If a statement succeeds that should fail, the constraint is missing or unenforced on this version. Record which case failed.

## Discovery

```sql
SHOW CREATE TABLE orders;
SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE FROM information_schema.TABLE_CONSTRAINTS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders';
SELECT * FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE();
SELECT * FROM information_schema.CHECK_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE();
```
