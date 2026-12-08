# Transactions and migrations

Load this when the unit of work, executor ownership, or a migration is the question.

## Transaction scope

```rust
// Illustrative SQLx shape; verify against the installed version.
let mut tx = pool.begin().await?;               // one connection held here
sqlx::query("UPDATE accounts SET balance = balance - $1 WHERE id = $2")
    .bind(amount).bind(from)
    .execute(&mut *tx).await?;
sqlx::query("UPDATE accounts SET balance = balance + $1 WHERE id = $2")
    .bind(amount).bind(to)
    .execute(&mut *tx).await?;
tx.commit().await?;                             // drop without commit rolls back
```

Rules:

- Open the transaction late and commit or roll back early. Keep the connection for the unit of
  work only.
- Never call an external service inside the transaction. Do prepare/validate before, and
  compensate after if needed.
- Pass `&mut *tx` (or the Diesel/SeaORM equivalent) to every statement in the unit.
- On error, return and let the drop roll back, or roll back explicitly and log.
- Nested transactions are savepoints; use them only when a partial rollback is the intent.
- Isolation level is a design decision: read committed is the default; `SELECT ... FOR UPDATE`
  or a serialisable transaction is for invariants that need it.

## Idempotent write

```sql
INSERT INTO orders (tenant_id, external_id, amount)
VALUES ($1, $2, $3)
ON CONFLICT (tenant_id, external_id) DO UPDATE
SET amount = EXCLUDED.amount
RETURNING id, tenant_id, external_id, amount;
```

The unique constraint is the guarantee; `ON CONFLICT` is the reaction. `DO NOTHING` then a select,
or `DO UPDATE ... RETURNING`, both return the existing row. Test two concurrent inserts.

## Migrations (SQLx)

- `sqlx migrate add <name>` creates `migrations/<timestamp>_<name>.up.sql` (and down if enabled).
- `sqlx migrate run`, `sqlx migrate revert`, `sqlx migrate info`.
- Applied migrations are tracked with checksums. Editing an applied file causes drift; create a
  new migration instead.
- Rehearse on a disposable database: up, down, up. For destructive changes use expand/contract:
  add the new shape, backfill in a separate step, switch reads/writes, then drop later.

## Migrations (Diesel)

- `diesel migration generate <name>` creates `up.sql`/`down.sql`.
- `diesel migration run`, `diesel migration revert`, `diesel migration redo`, `diesel migration list`.
- `schema.rs` is regenerated from the database; keep it consistent with the migrations.

## Testing

- `#[sqlx::test]` provisions a test database per test and applies migrations (SQLx).
- Diesel/SeaORM: a disposable database plus per-test transaction rollback is a common pattern.
- Add a concurrent-write test for uniqueness and lost-update invariants; serial tests hide races.
- Never point tests at a shared or production database.
