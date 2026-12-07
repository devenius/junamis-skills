# Drizzle expand and contract

## When to load this reference

Load for any rename, type change, required column, unique constraint, table split or column drop that must survive a rolling deploy or a code rollback. Use it to write the compatibility matrix and to split one TypeScript schema edit into several generated migrations.

## Compatibility matrix first

For each step, state what old and new code can read and write. If either version breaks, the step is not ready.

| Step | Old code reads | Old code writes | New code reads | New code writes |
|---|---|---|---|---|
| 1. Add new shape | Unaffected | Unaffected | New shape may be absent | Both shapes |
| 2. Dual write + backfill | Unaffected | Old shape only | New shape | Both shapes |
| 3. Switch reads | Unaffected | Old shape only | New shape | Both shapes |
| 4. Enforce constraint | Unaffected | Old shape only | New shape | Both shapes |
| 5. Remove old shape | Old deploy must be gone | Old deploy must be gone | New shape only | New shape only |

Contract is a separate release after the old code is gone. Dropping in the same release as the read switch is the most common avoidable outage.

## How splitting works in Drizzle

`generate` diffs the current TypeScript schema against the latest snapshot. To produce separate migrations, make one schema change, generate and commit it, then make the next change and generate again. Do not hand-write several folders for one schema state; the next generate will produce no diff or a confusing one.

For steps that are data-only or unsupported DDL, use `generate --custom` so the SQL still has a snapshot/journal entry.

| Change | Migrations to produce |
|---|---|
| Add nullable column | One generated |
| Rename | Add new, backfill (custom), enforce, drop old |
| Required column | Add nullable, backfill (custom), enforce |
| Type change | Add new, backfill, enforce, drop old |
| Unique constraint | Deduplicate (custom), build index, attach constraint |
| Drop | Stop usage (code), then one drop migration |

## Worked example: rename `users.name` to `displayName`

**Release A — expand.** Add the new nullable column.

```ts
import { pgTable, text, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  displayName: text("display_name"),
});
```

```bash
pnpm drizzle-kit generate --name add_display_name
```

```sql
ALTER TABLE "users" ADD COLUMN "display_name" text;
```

Deploy code that writes both fields and still reads `name`.

**Release A — backfill.** Generate a custom migration and write bounded SQL.

```bash
pnpm drizzle-kit generate --name backfill_display_name --custom
```

```sql
UPDATE "users" u
SET "display_name" = u."name"
WHERE u."id" IN (
  SELECT "id" FROM "users"
  WHERE "display_name" IS NULL
  ORDER BY "id"
  LIMIT 5000
);
```

For a large table, run this as a separate job rather than a migration file; a migration file is fine only for a small, bounded table. Record the last key and repeat. Verify:

```sql
SELECT count(*) FROM "users" WHERE "display_name" IS NULL;
SELECT count(*) FROM "users" WHERE "name" IS DISTINCT FROM "display_name";
```

**Release B — switch reads.** Deploy code that reads `display_name` and writes both. Keep `name` for rollback.

**Release C — contract.** Make the new field required and remove the old one in the schema, generate, and review:

```ts
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name").notNull(),
});
```

```sql
ALTER TABLE "users" ALTER COLUMN "display_name" SET NOT NULL;
ALTER TABLE "users" DROP COLUMN "name";
```

`SET NOT NULL` scans the table and takes a strong lock. On a large table, enforce with a `NOT VALID` check first, validate it, then set not-null in a later migration.

## Worked example: change a column type

Treat a type change as a new column unless the dialect proves the change is metadata-only on the installed version.

1. Add `new_value` with the target type, nullable.
2. Dual-write both forms, converting in application code or with an explicit cast.
3. Backfill in batches, handling invalid values and precision.
4. Verify value parity: numeric precision, time zone, collation, encoding.
5. Switch reads, keep dual writes.
6. Contract: drop the old column, then rename or keep the new name.

```sql
ALTER TABLE "orders" ADD COLUMN "total_cents" bigint;

UPDATE "orders" o
SET "total_cents" = round(o."total" * 100)::bigint
WHERE o."id" IN (
  SELECT "id" FROM "orders"
  WHERE "total_cents" IS NULL
  ORDER BY "id"
  LIMIT 5000
);
```

Do not assume `ALTER COLUMN ... TYPE` is cheap. It can rewrite the table under an exclusive lock, and one invalid cast aborts the migration.

## Worked example: add a required `tenant_id`

```sql
-- 1. nullable add
ALTER TABLE "orders" ADD COLUMN "tenant_id" uuid;

-- 2. batched backfill from the owning row
WITH batch AS (
  SELECT "id"
  FROM "orders"
  WHERE "tenant_id" IS NULL
  ORDER BY "id"
  LIMIT 5000
  FOR UPDATE SKIP LOCKED
)
UPDATE "orders" o
SET "tenant_id" = c."tenant_id"
FROM batch b
JOIN "orders" target ON target."id" = b."id"
JOIN "customers" c ON c."id" = target."customer_id"
WHERE o."id" = b."id";

-- 3. verify, then enforce without a long validation lock
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_tenant_id_not_null"
  CHECK ("tenant_id" IS NOT NULL) NOT VALID;
ALTER TABLE "orders" VALIDATE CONSTRAINT "orders_tenant_id_not_null";
ALTER TABLE "orders" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "orders" DROP CONSTRAINT "orders_tenant_id_not_null";
```

Add the foreign key as `NOT VALID`, validate it separately, and only then rely on it. A required column with a volatile default can rewrite the table; a constant default may be metadata-only on modern PostgreSQL, but verify on the target version.

## Worked example: drop a column or table

1. Search code, views, triggers, functions, reports and other services.
2. Stop writes, then reads; deploy that change.
3. Wait a full deploy cycle and confirm no errors reference the object.
4. Take a verified backup or export the data if retention requires it.
5. Drop in a dedicated migration with explicit approval.
6. Verify the application with smoke tests.

A down migration cannot restore dropped rows. Say so in the handoff.

## Worked example: unique constraint on dirty data

```sql
SELECT "email", count(*)
FROM "users"
GROUP BY "email"
HAVING count(*) > 1;

CREATE UNIQUE INDEX CONCURRENTLY "users_email_key" ON "users" ("email");
```

Deduplicate before the concurrent build. If duplicates remain, the build fails and leaves an invalid index; drop it, fix data and retry. For a large table, put the concurrent statement in a custom migration and verify the runner does not wrap it in a transaction.

## Rollback posture

Drizzle has no universal automatic down migration. A generated SQL file is forward-only. Prefer:

- a code rollback that works while the expanded schema still accepts the old shape;
- a corrective forward migration after a failed apply;
- a backup before the destructive contract step;
- an explicit statement of what cannot be restored.

Do not present a hand-written "down" file as a restore. It can reverse DDL, not recover deleted rows or values overwritten in place.

## Rehearsal checklist

- Apply the exact files to a production-like copy with realistic row counts.
- Record duration, lock mode, blocked queries and table size before and after.
- Run old and new application versions during the compatibility window.
- Run the backfill to completion, then constraint validation.
- Measure replication lag and disk/WAL growth.
- Keep the commands, abort conditions and forward-fix plan in the handoff.

## Sources

- Drizzle, *Custom migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-custom-migrations
- Drizzle, *Migrations fundamentals* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- PostgreSQL 19, *ALTER TABLE* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19, *CREATE INDEX* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- Martin Fowler, *ParallelChange*, accessed 2026-12-07: https://martinfowler.com/bliki/ParallelChange.html
