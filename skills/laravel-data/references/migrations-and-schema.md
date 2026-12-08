# Migrations and schema

## When to load this reference

Load when a schema change must ship to a database that already holds data, or when a migration has failed, locked a table or cannot be rolled back.

## Before writing the migration

1. Read the current schema (`php artisan db:table <name>` where available, or the engine's describe command) and the applied state (`php artisan migrate:status`).
2. Identify the engine and version; DDL is not transactional everywhere (PostgreSQL and SQLite differ from MySQL in what can be rolled back).
3. Estimate table size and write traffic. A migration that is instant on an empty table can lock a large one.
4. Decide the rollout: same deploy, or expand/contract across two deploys.

## Expand/contract

For any breaking change (rename, drop, type change, new non-null column):

1. **Expand** — add the new column/table/index, nullable or with a safe default.
2. **Deploy** code that writes both shapes and reads the old one.
3. **Backfill** in batches, outside the request path, with an idempotent job.
4. **Switch** reads to the new shape and deploy.
5. **Wait** one deploy cycle so no old code remains.
6. **Contract** — drop the old column/index in a later migration.

Each step is reversible until the contract step. Never combine expand and contract in one deploy.

## Patterns

| Goal | Do | Avoid |
|---|---|---|
| New non-null column | Add nullable, backfill, then `->nullable(false)->change()` after verification | Adding non-null without default to a populated table |
| New index | Create after measuring the query | Indexing every column |
| Foreign key | Clean orphan rows first | Adding a constraint that fails on real data |
| Rename | New column + dual write | In-place rename while old code runs |
| Large backfill | Batched `chunkById` job | One `UPDATE` over millions of rows |
| Data fix | A dedicated, tested migration or command | Hand-editing rows in production |

## Writing the migration

- One concern per migration; give it a descriptive name.
- Provide a real `down()` unless the change is genuinely irreversible; if irreversible, say so in a comment and in the report.
- Use the schema builder for portability and raw DDL only when the engine feature requires it, with a comment.
- Set explicit index names when they may collide with engine limits.
- Do not call models or business logic inside a migration; models change and migrations must not. Use the query builder.
- Guard data migrations that assume columns you add in the same file: run DDL, then data, in order.

## Running safely

```bash
php artisan migrate --pretend    # see the SQL for pending migrations
php artisan migrate:status
php artisan migrate --force     # non-interactive; only in a deploy step you control
```

- Take a backup or a snapshot before a destructive change.
- Rehearse `up` and `down` on a production-sized copy and record the time.
- Do not run migrations concurrently from several deploy hosts; use one migration owner or a lock.
- If a migration fails midway, inspect the actual schema before retrying; do not blindly re-run.

## Rollback

- Code rollback and schema rollback are separate decisions. Rolling back code is usually safe; rolling back a migration that dropped data is not.
- Prefer fix-forward: a new migration that reverses the effect while preserving data.
- If `down()` is unsafe, document it and make the deploy plan not depend on it.

## Verification

- `migrate` then `migrate:rollback` then `migrate` again on a disposable database.
- A query that uses the new index and an `EXPLAIN` showing it is chosen.
- A row-count and checksum comparison before and after a backfill.
- Record the engine, version, duration and anything not exercised.
