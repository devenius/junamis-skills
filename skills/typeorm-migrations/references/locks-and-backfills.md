# Locks, transaction modes and backfills

## What the transaction mode wraps

`migrationsTransactionMode` (DataSource option) or `--transaction`:

- `all` (default): all pending migrations in one transaction.
- `each`: one transaction per migration.
- `none`: no wrapping transaction.

A migration class can declare `transaction = false`, but it only takes effect in `each` or `none` mode. Use it for statements that cannot run in a transaction.

```ts
export class AddIndexTIMESTAMP implements MigrationInterface {
  transaction = false

  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`CREATE INDEX CONCURRENTLY post_names_idx ON post(name)`)
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DROP INDEX CONCURRENTLY post_names_idx`)
  }
}
```

## Dialect behavior

### PostgreSQL

- DDL is transactional: a failure rolls the whole migration back (in `all`/`each`).
- Most `ALTER TABLE` forms take an `ACCESS EXCLUSIVE` lock; adding a nullable column without a volatile default is cheap, while many type changes rewrite the table.
- `CREATE INDEX CONCURRENTLY` cannot run inside a transaction block; use `none` mode or a separate step. It also cannot run on a table inside another transaction.
- Adding a FK validates existing rows; `NOT VALID` then `VALIDATE CONSTRAINT` reduces the lock.
- Long transactions block vacuum and hold locks.

### MySQL / MariaDB

- DDL causes an implicit commit. A failure can leave a partially applied migration even in `all` mode.
- Metadata locks can block both the migration and live traffic.
- Online DDL (`ALGORITHM=INPLACE`, `LOCK=NONE`) is operation-dependent; some changes still copy the table.
- Splitting statements into small migrations limits a partial state.

### SQLite

- Limited `ALTER TABLE`; TypeORM/driver may rebuild a table (create new, copy, drop, rename), which is a full rewrite and sensitive to foreign keys.
- Run with foreign-key enforcement understood; the rebuild can interact with `PRAGMA foreign_keys`.
- Concurrent writers are limited; a migration holds a write lock.
- Prefer small, tested migrations and a backup file.

Defer exact engine semantics to `postgresql`, `mysql` and `sqlite`.

## Choosing the mode

| Case | Mode |
|---|---|
| Normal DDL, single migration | `all` or `each` |
| Concurrent index build (Postgres) | `none`, or split the index into a `transaction = false` migration with `each` |
| Mixed DDL and long backfill | Split: DDL migration, then a separate batched job |
| MySQL where atomicity is not real anyway | `each` with small, idempotent migrations |

Do not assume `all` gives atomicity on every driver.

## Batched backfills

Backfill as a separate, resumable job:

```sql
UPDATE "user"
SET "displayName" = "name"
WHERE id IN (
  SELECT id FROM "user" WHERE "displayName" IS NULL ORDER BY id LIMIT 5000
);
```

Guidelines:

- **Idempotent**: safe to re-run (`WHERE … IS NULL`).
- **Keyset-batched**: order by primary key, not offset.
- **Throttled**: sleep between batches; watch replication lag.
- **Resumable**: checkpoint the last processed key.
- **Observable**: log remaining rows, rate, errors.
- **Separate transaction per batch** so locks are short.
- **Validate before enforcing**: only add NOT NULL/constraints after a clean check.

A typical loop: batch → measure → repeat until zero → validate constraint → enforce.

## Deploy ordering

1. Backup/restore point.
2. Migration job with a lock, before the new app version needs the schema.
3. Expand migration is backward compatible; deploy the app.
4. Backfill job.
5. Enforcement migration after validation.
6. Contract once the old version is gone.

For destructive changes, require explicit approval, a restore drill, and a forward-fix plan.

## Monitoring

- Migration duration and rows affected.
- Lock waits and blocked queries.
- Replication lag during backfills.
- Error rate and app health on both sides of the rollout.
