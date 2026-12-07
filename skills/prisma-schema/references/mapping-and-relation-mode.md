# Mapping an existing database and relation mode

## When to load this reference

Load when Prisma must describe a database that already exists, when names and case do not match PSL conventions, when switching `relationMode`, or when orphan rows and missing foreign keys are a risk.

## 1. Map before you rewrite

Adopting Prisma in an existing database is a mapping exercise, not a greenfield model. Preserve the database contract first, then improve it deliberately.

```prisma
model UserAccount {
  id        String   @id @db.Uuid
  email     String   @unique @map("email_address")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  memberships Membership[]

  @@map("user_accounts")
}

model Membership {
  userID         String @map("user_id")
  organizationID String @map("organization_id")

  user         UserAccount  @relation(fields: [userID], references: [id])
  organization Organization @relation(fields: [organizationID], references: [id])

  @@id([userID, organizationID])
  @@map("memberships")
}
```

Rules:

- `@map` changes the column name; `@@map` changes the table name.
- The PSL field name remains the TypeScript property. Do not rename fields just to match SQL if the application already depends on them.
- Map every table and column that does not match the project's convention. Partial mapping creates confusing mixed naming.
- Set native types (`@db.Uuid`, `@db.Timestamptz`) to match the real column, not the generic PSL type.
- Keep index and constraint names with `map:` only when the database already uses stable names.

## 2. Introspect safely

`prisma db pull` rewrites `schema.prisma`. Never run it against a schema that contains hand-written changes you have not committed.

```bash
cp prisma/schema.prisma /tmp/schema.before.prisma
npx prisma db pull --print > /tmp/schema.introspected.prisma
diff -u /tmp/schema.before.prisma /tmp/schema.introspected.prisma
```

Review the diff for:

- renamed or dropped models/fields;
- lost relation attributes or referential actions;
- `Unsupported("...")` columns;
- missing check, exclusion, partial or expression indexes;
- enum values and native type drift;
- schema qualification and search path.

For genuinely external tables, v7 exposes `externalTables` under an experimental config flag plus `tables.external`/`enums.external`. Confirm the installed version; this is not a universal escape hatch.

## 3. Case sensitivity and quoting

PostgreSQL folds unquoted identifiers to lower case; Prisma quotes identifiers in generated SQL. A table created as `"User"` is not the same as `user`. MySQL table-name case sensitivity depends on the filesystem and `lower_case_table_names`; SQL Server collation affects comparison, not just storage.

Verify with the catalog:

```sql
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'User';
```

If the existing database uses lower-case names, map to them explicitly rather than relying on a provider default that differs between environments.

## 4. Relation mode: foreignKeys vs prisma

| Behavior | `foreignKeys` (relational default) | `prisma` (emulated) |
|---|---|---|
| Referential integrity | Enforced by database foreign keys | Emulated by Prisma Client queries |
| Create with missing parent | Database rejects | Prisma does not emulate the check on create; invalid data is possible |
| Update/delete actions | Database executes them | Prisma issues additional queries |
| FK indexes | Provider-dependent; PostgreSQL does not create them automatically, MySQL often does | Not created; add `@@index` manually for PostgreSQL |
| Raw SQL | Constraints still apply | Emulation does not apply to raw queries |
| Performance | Generally better | Extra queries and race windows |
| Use when | Normal relational database | PlanetScale-style no-FK, or MongoDB |

`relationMode = "prisma"` is not a drop-in equivalent. It cannot prevent every orphan, especially on create and on concurrent writes, and it adds query overhead. Prefer real foreign keys whenever the database supports them.

## 5. Orphan and integrity risks

With emulated relations:

- creating a child with a non-existent parent may succeed;
- concurrent parent deletion and child creation can interleave;
- raw SQL bypasses the emulation entirely;
- an FK column without an index causes full scans on the emulated checks;
- cascade behavior is implemented by Prisma, so bulk SQL and other writers do not get it.

Mitigations:

1. add indexes on every relation scalar field;
2. enforce parent existence in the application transaction or with a real FK where possible;
3. run a periodic orphan query;
4. keep raw writes behind the same repository boundary;
5. test cross-parent deletion and creation races, not only the happy path.

Example orphan check:

```sql
SELECT m.user_id
FROM memberships m
LEFT JOIN user_accounts u ON u.id = m.user_id
WHERE u.id IS NULL
LIMIT 100;
```

## 6. Switching relation modes

Switching from `foreignKeys` to `prisma` removes foreign keys in the next migration. Switching back adds them, which fails if orphan rows already exist.

Before switching:

- [ ] Count orphans for every relation.
- [ ] Decide how to repair or quarantine them.
- [ ] Add indexes on relation scalar fields.
- [ ] Check whether the migration history still creates foreign keys that the target cannot support.
- [ ] Rehearse on a disposable copy with the real provider.
- [ ] Plan a rollback that does not depend on dropping data.

A migration history created for a foreign-key database may not replay on a provider that forbids foreign keys. In that case, the plan is usually a new baseline or a different migration strategy, not editing old migrations.

## 7. Existing-schema review checklist

- [ ] Every table and column that differs from PSL convention is mapped.
- [ ] Native types match the catalog.
- [ ] Primary keys, unique constraints and indexes are represented or explicitly listed as unsupported.
- [ ] Foreign keys and their indexes are present.
- [ ] Referential actions match the real delete/update policy.
- [ ] Relation mode is recorded, with orphans checked and indexes added.
- [ ] `prisma validate` and `generate` pass, and a representative query typechecks.
- [ ] A migration `diff` against the live database is empty, or the remaining differences are deliberate.

## Sources

- Prisma, *Database mapping* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/database-mapping
- Prisma, *Relation mode* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode
- Prisma, *Referential actions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions
- Prisma, *Introspection* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/introspection
- Prisma, *Config API* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- PostgreSQL 19, *Identifiers and Key Words* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/sql-syntax-lexical.html
