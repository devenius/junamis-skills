# Roles, migrations and write safety

## Least-privilege roles

Separate the identities by job:

| Role | Needs | Must not have |
|---|---|---|
| Application runtime | `SELECT`/`INSERT`/`UPDATE`/`DELETE` on the tables it uses | `DDL`, ownership, `SUPERUSER`, `GRANT` |
| Migration | `CREATE`/`ALTER`/`DROP` on the schema, ownership of new objects | Application credentials |
| Reporting / BI | `SELECT` on views or a replica | Write access |
| Admin / DBA | Full control, used interactively | Embedded in an app |

Principles:

- Start from zero and grant what is needed; do not start from admin and revoke.
- Grant on the smallest object (column, view, table) that works.
- Separate read and write paths where the workload allows.
- Do not let the app role own tables; ownership implies the ability to drop and alter.
- Use `SECURITY DEFINER` functions sparingly; they run with the definer's privileges and need a fixed `search_path` (PostgreSQL).
- For multi-tenant data, enforce tenant isolation with row-level security or a mandatory predicate, and test as the app role.

```sql
-- PostgreSQL sketch
CREATE ROLE app_rw LOGIN;
GRANT USAGE ON SCHEMA app TO app_rw;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.orders TO app_rw;
-- no CREATE, no ownership, no GRANT
ALTER TABLE app.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON app.orders
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

MySQL and SQLite have different models: MySQL uses account+host and database-level grants; SQLite has no users (file permissions and optional authorizer/extension controls). Defer engine detail to the matching engine skill.

## Default privileges

New objects can silently reopen a hole. In PostgreSQL, `ALTER DEFAULT PRIVILEGES` controls grants on future objects; without it a new table may be inaccessible, or (worse) `PUBLIC` may retain broad rights from an old default. In MySQL, the account model is different but the same idea applies: check what a new object inherits.

## DDL and migrations

### Know the engine's DDL transactionality

- PostgreSQL: DDL is transactional; a failed migration can be rolled back.
- SQLite: most schema changes are transactional, but some operations rewrite the table.
- MySQL: DDL causes implicit commits; a failure mid-migration can leave a partial state. Plan each step to be idempotent or reversible.

### Locks

DDL takes locks that can block reads and writes. On a busy table:

- Prefer online/concurrent operations where offered (`CREATE INDEX CONCURRENTLY` in PostgreSQL, `ALGORITHM=INSTANT`/`INPLACE` in MySQL where the operation supports it).
- Set `lock_timeout` (PostgreSQL) so a migration waits briefly rather than blocking traffic indefinitely.
- Acquire locks in a consistent order and keep the migration short.
- Avoid `ALTER TABLE ... ADD COLUMN ... DEFAULT <volatile>` patterns that rewrite the table on older engines; check the target version's behavior.

### Expand / migrate / contract

For a live system with rolling deploys:

1. **Expand**: add the new column/table/index without breaking old code (nullable, or with a safe default).
2. **Migrate**: backfill in bounded batches, then dual-write or read both.
3. **Verify**: reconcile counts and constraints.
4. **Contract**: switch reads/writes, then remove the old column in a later deploy.

Never rename or drop in the same step that the old code still uses.

### Backfills

- Batch by key range, commit per batch.
- Make each batch idempotent and resumable (checkpoint).
- Throttle to protect the primary.
- Set timeouts and monitor replication lag.
- Test on a production-sized copy.

### Constraints

Add a constraint after cleaning data, not before. PostgreSQL supports `ADD CONSTRAINT ... NOT VALID` then `VALIDATE CONSTRAINT`, which takes a weaker lock for the scan. Check the engine's equivalent.

## Bounding writes

```sql
BEGIN;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '2s';
UPDATE orders SET status = 'archived'
WHERE status = 'stale' AND created_at < :cutoff
RETURNING id;
COMMIT;
```

Rules:

- Run the `WHERE` as a `SELECT COUNT(*)` first; know the blast radius.
- Use `RETURNING` to observe what changed.
- Keep the transaction short; no network calls inside.
- Have a rollback: backup, snapshot, or a reverse statement.
- For deletions, archive before deleting when the data may be needed.
- Make retries idempotent (unique key, idempotency record, `ON CONFLICT` where appropriate).

## Destructive operations

`DROP`, `TRUNCATE`, `DELETE` without a narrow `WHERE`, column removal and role revocation all need:

- explicit confirmation and a named target environment;
- a verified backup or snapshot;
- a blast-radius statement;
- a tested restore or forward fix.

Never run them against production on assumption. Prefer reversible steps.

## Checklist

- Runtime role is minimal and separate from migration/admin.
- RLS or a mandatory tenant predicate is tested as the app role.
- DDL transactionality, lock, and online options are known for the target engine.
- Migration is expand/migrate/contract and idempotent per step.
- Backfill is batched, resumable and throttled.
- Writes have timeouts, a bounded `WHERE`, and an idempotent retry.
- Destructive changes have confirmation and a backup.
