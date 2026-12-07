---
name: drizzle-schema
description: "Use when defining, reviewing or mapping a Drizzle schema: dialect-specific column types, defaults, primary and foreign keys, unique/check constraints, indexes, relations() or defineRelations() metadata, inferred select/insert types, runtime-validation boundaries, or introspecting an existing database with drizzle-kit pull. Writes for the actual dialect instead of assuming PostgreSQL builders are portable."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: drizzle
  category: data-persistence
  kind: capability
---

# Drizzle schema

## Purpose and activation

Own the TypeScript definition of the database: tables, dialect column types, defaults, keys, constraints, indexes, relation metadata and inferred types. The schema is the input to both runtime queries and `drizzle-kit` DDL, so an error here propagates to every layer.

The discipline is **dialect literalism**. `pgTable`, `mysqlTable` and `sqliteTable` look alike but do not share types, defaults, index syntax, enum support, time semantics or `ALTER TABLE` behavior. A schema is written for one dialect, not a portable abstraction.

Activate when:

- adding or changing tables, columns, defaults, keys, checks or indexes;
- choosing dialect-specific types such as `jsonb`, arrays, enums, unsigned integers or timestamps;
- declaring relations for relational queries or fixing wrong/empty relation results;
- deriving `$inferSelect`/`$inferInsert` or connecting a validation schema;
- mapping an existing database with `drizzle-kit pull`, including objects Drizzle cannot represent;
- deciding whether a constraint or index is enforced by the database or only by TypeScript.

## When not to use

- The schema is settled and a query is slow: use `drizzle-queries` plus `database` for index evidence.
- Generating, reviewing or applying the migration: use `drizzle-migrations`.
- Runtime request validation: use `backend-validation`; inferred types are not validation.
- Engine-level type, index or locking semantics: use `postgresql`/`postgresql-schema`.
- Repository boundaries, DTOs or connection lifecycle: use `backend-data-access` or `nestjs-persistence`.
- A migration already applied must be corrected: `drizzle-migrations`, not a schema edit alone.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Dialect and version | `drizzle-orm` version, imported core (`pg-core`/`mysql-core`/`sqlite-core`), `dialect` in `drizzle.config.*`. |
| Database | Engine and server version, provider, extensions, actual column types and defaults from the catalog. |
| Existing objects | Tables, views, materialized views, enums, sequences, partitions, triggers, RLS policies, generated columns. |
| Constraints and indexes | PK/FK/unique/check definitions, `onDelete`/`onUpdate`, tenant-scoped uniqueness, FK coverage, partial/expression indexes. |
| Relations | `relations()` (0.45.x) or `defineRelations()` (v1 RC), relation names, FK alignment, and what is passed to `drizzle()`. |
| Types and validation | `$inferSelect`/`$inferInsert`, branded IDs, nullable fields, and where runtime validation is applied. |
| Migration coupling | Kit `out` directory, snapshot age, who reviews DDL, whether `push` is used anywhere. |

Inspect the live database, not only the TypeScript. A schema file can claim `notNull` while production allows nulls; generated DDL will then propose a rewrite.

```bash
pnpm list drizzle-orm drizzle-kit --depth 0
rg -n "pgTable|mysqlTable|sqliteTable|relations\\(|defineRelations" src
rg -n "dialect:|schema:|out:|casing:" drizzle.config.*
psql "$DATABASE_URL" -c "\\d+ orders"   # or the provider's catalog view
```

## Workflow

1. **Confirm the dialect and version.** These decide available builders. If the imported core and config dialect disagree, stop and fix that first.
2. **Extract invariants.** Identity, required fields, uniqueness (including tenant scope), cardinality, deletion behavior and the filters/orders that need indexes.
3. **Map types precisely.** Match the database's real type, precision and time-zone semantics. Money and large IDs stay exact; timestamps record whether they are instants or wall-clock values.
4. **Declare constraints, indexes and relations.** Add PK/FK/unique/check constraints, indexes for FKs/tenants/sorts, and relation metadata aligned with the FKs; test the relational path with two parents.
5. **Infer and validate.** Export `$inferSelect`/`$inferInsert`, connect runtime validation at the trust boundary, and typecheck representative selects/inserts.
6. **Generate and read.** Run `drizzle-kit generate`, read every statement, and hand the SQL to `drizzle-migrations` for apply and rollout.
7. **Verify on a disposable database.** Apply, then test insert/update/delete, nullability, uniqueness, cascade, and relation reads. Record what the dialect does not enforce.

## Schema building blocks

```ts
import { check, index, pgTable, primaryKey, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const memberships = pgTable("memberships", {
  tenantId: uuid("tenant_id").notNull(),
  userId: uuid("user_id").notNull(),
  email: text().notNull(),
  role: text({ enum: ["owner", "admin", "member"] }).notNull(),
}, (t) => [
  primaryKey({ columns: [t.tenantId, t.userId] }),
  uniqueIndex("memberships_tenant_email_uq").on(t.tenantId, t.email),
  index("memberships_user_idx").on(t.userId),
  check("memberships_role_ck", sql`${t.role} in ('owner','admin','member')`),
]);
```

The third argument returns an **array** in current examples. Older 0.45-era code may use an object keyed by index name. Do not rewrite a working schema solely to change that style; confirm which form the installed version supports before generating. Dialect type substitutions are in [column types](references/column-types.md).

## Constraints, indexes and enforcement

| Object | Declared with | Enforced by |
|---|---|---|
| Primary key | `.primaryKey()`, `primaryKey({ columns })` | Database |
| Foreign key | `.references(() => t.id, { onDelete, onUpdate })`, `foreignKey(...)` | Database (when DDL applied) |
| Unique | `.unique()`, `uniqueIndex().on(...)` | Database |
| Check | `check(name, sql\`...\`)` | Database, if the dialect supports it |
| Index | `index(name).on(...)`, `.using(...)`, `.where(...)` | Database; performance only |
| Relation | `relations()` / `defineRelations()` | **Drizzle query metadata only** |
| Type/schema inferred | `$inferSelect`, `$inferInsert` | Compile time only |

Rules:

- Index every foreign key you delete or join on. The database does not create one automatically.
- Tenant uniqueness must include the tenant column: `unique(tenantId, email)`, not `unique(email)`, unless global uniqueness is the actual rule.
- `onDelete: "cascade"` is a data-loss decision. Prefer `restrict`/`no action` for shared parents and document cascades.
- Partial and expression indexes may not be expressible; if created manually, they are drift unless the schema or a custom migration records them.
- A check constraint cannot replace runtime validation for user-friendly errors, and runtime validation cannot replace a database constraint under concurrency.

## Relations, inference and validation

```ts
// 0.45.x style
import { relations } from "drizzle-orm";

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(memberships),
}));

export const membershipsRelations = relations(memberships, ({ one }) => ({
  user: one(users, { fields: [memberships.userId], references: [users.id] }),
}));
```

On the 1.0 RC line, `defineRelations(schema, (r) => ({ ... }))` replaces per-table `relations()` and is passed as `relations` to `drizzle()`. The names and shape are not interchangeable. Check the installed major before writing either.

Inference:

```ts
export type User = typeof users.$inferSelect;       // includes DB defaults as present
export type NewUser = typeof users.$inferInsert;    // defaults/nullable make fields optional
```

- `$inferSelect` describes what a select returns, not what is safe to serialize. Dates, decimals and binary values still need boundary conversion.
- `$inferInsert` reflects defaults and nullability; it does not validate an HTTP body. Use a runtime schema (`drizzle-zod` or the project's validator) and keep the database constraints as the final guard.
- Branded IDs (`$type<Branded<string>>()`) improve type safety but do not change the database type.
- If a column is nullable in the database but non-null in TypeScript, the mismatch will surface as a runtime null, not a compile error.

## Existing databases and unsupported objects

`drizzle-kit pull` introspects a live database and writes a TypeScript schema (and, on newer Kit lines, a relations file). It is the starting point for an existing database, not a finished migration.

1. Pull into a scratch directory, not over the hand-written schema.
2. Diff the pulled file against the project schema by table and column.
3. **Check names, casing, enum values, defaults, generated columns and composite keys.** Verify views, triggers, functions, RLS policies and extensions; Drizzle may not model them, so keep them in SQL migrations and document the gap.
4. **Regenerate from the reconciled schema** and confirm the diff is empty before trusting the chain.

Unsupported or partially supported objects create drift: Kit sees a database it cannot describe and may propose to drop it. Never let a generated migration remove an object the schema cannot represent; add a reviewed custom SQL migration and a note.

## Correctness, security, performance and operability

### Correctness

- One schema definition per table; no duplicate table objects exported from different files.
- Constraints live in the database, not only in TypeScript or a validator.
- Relations match real foreign keys, including composite keys and nullable sides.
- Time, money and identifiers have explicit precision and semantics; enum/default changes are planned with migration impact.

### Security

- Tenant/owner columns are `notNull` where the model requires them and are part of every tenant-scoped unique key.
- Do not put secrets in defaults, comments or seed data.
- RLS policies, grants and roles are engine objects; a Drizzle schema does not grant access or enforce authorization. Runtime validation at the API boundary is still mandatory.

### Performance

- Index foreign keys, tenant filters, status filters and sort columns used by list endpoints; composite order follows equality predicates first, then range/sort.
- Every index costs writes and storage; remove unused ones with evidence.
- Large table rewrites (non-null default, type change, enum change with rewrite) belong to `drizzle-migrations` planning.

### Operability

- Generated DDL is reviewed and applied by one controlled process; record dialect/version, snapshot age and introspection gaps in the change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong dialect core | DDL/runtime type errors; generated SQL for another engine | Align core, config, driver and database; regenerate |
| Relations mismatch FK | Empty/duplicated nested rows or wrong join | Compare fields/references to actual FKs; add a two-parent fixture |
| Missing FK index | Slow deletes/joins or lock contention | Add an index in the schema, generate, verify the plan |
| Globally unique email in a tenant table | Cross-tenant collision or leak | Change to `unique(tenantId, email)`; plan the index migration |

If the live schema cannot be inspected, report `blocked`; do not generate DDL against an unknown database.

## Verification and completion criteria

- [ ] Dialect, ORM version and builder imports recorded; every column maps to the intended database type, precision and nullability.
- [ ] PK, FK, unique, check and tenant-scoped uniqueness are present and intentional.
- [ ] FK/filter/sort indexes exist; index cost is acknowledged.
- [ ] Relations align with FKs and a relational query test returns the expected shape.
- [ ] `$inferSelect`/`$inferInsert` compile and runtime validation sits at the trust boundary.
- [ ] `drizzle-kit generate` output was read; no unintended drop/rewrite, and the migration was applied to a disposable database with insert/update/delete/cascade/relation checks.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `drizzle` | Version, dialect, driver or child selection is unclear | Family context and discovery |
| `drizzle-queries` | The schema's indexes/relations are used at runtime | Query construction and plans |
| `drizzle-migrations` | The schema edit must become applied SQL | Generation, review, rollout |
| `database` | Keys, normalization or index design needs neutral method | Technology-neutral modeling |
| `postgresql-schema` | Postgres types, DDL locks, partitions or constraints need depth | Engine schema semantics |
| `backend-validation` | External input needs runtime validation | Request boundary |

## External recommendations

None specific. The parent family's `supabase-postgres` recommendation applies only when Supabase is the Postgres platform and its type/performance behavior matters; it is optional, never bundled, and does not change schema rules.

## Sources

- Drizzle schema declaration, accessed 2026-12-07: https://orm.drizzle.team/docs/sql-schema-declaration
- Drizzle column types, accessed 2026-12-07: https://orm.drizzle.team/docs/column-types
- Drizzle indexes and constraints, accessed 2026-12-07: https://orm.drizzle.team/docs/indexes-constraints
- Drizzle relations, accessed 2026-12-07: https://orm.drizzle.team/docs/relations
- Drizzle Kit `pull`, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-pull
- Drizzle 1.0.0-rc.5 release notes (relations and casing changes), published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Relational Queries v1 to v2 guide, accessed 2026-12-07: https://orm.drizzle.team/docs/relations-v1-v2

## Reference map

| File | Load when |
|---|---|
| [Column types](references/column-types.md) | Mapping a concept to a dialect type, precision, time zone or default |
| [Constraints and indexes](references/constraints-and-indexes.md) | Designing keys, checks, FK indexes, partial/expression indexes and enforcement |
| [Relations and types](references/relations-and-types.md) | Declaring relations, debugging inference and placing runtime validation |
| [Existing databases](references/existing-databases.md) | Introspecting with `pull`, reconciling names and handling unsupported objects |
| [Sources and version notes](references/sources.md) | Confirming an API or type claim against the installed version |
