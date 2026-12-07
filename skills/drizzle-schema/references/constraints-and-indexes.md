# Constraints and indexes

## When to load this reference

Load when designing primary keys, foreign keys, unique rules, checks, composite/partial/expression indexes, or when generated DDL produced an index or constraint you did not expect. This reference covers what Drizzle can declare and what the dialect actually enforces.

## Declare constraints in the table definition

```ts
import { sql } from "drizzle-orm";
import {
  check, foreignKey, index, integer, pgTable, primaryKey,
  text, unique, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

export const tenants = pgTable("tenants", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
});

export const members = pgTable("members", {
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  email: text().notNull(),
  seat: integer().notNull(),
  active: text({ enum: ["yes", "no"] }).default("yes").notNull(),
}, (t) => [
  primaryKey({ columns: [t.tenantId, t.userId] }),
  unique("members_tenant_email_uq").on(t.tenantId, t.email),
  uniqueIndex("members_tenant_seat_uq").on(t.tenantId, t.seat),
  index("members_email_idx").on(t.email),
  check("members_seat_positive", sql`${t.seat} > 0`),
  check("members_active_valid", sql`${t.active} in ('yes','no')`),
]);
```

The callback returns an array in current examples. Code written for older 0.45-era projects may return an object of named indexes. Both shapes can exist; keep the project's style and verify against installed types before generating.

## Constraint semantics

| Constraint | Drizzle declaration | Enforced | Notes |
|---|---|---|---|
| Primary key | `.primaryKey()`, `primaryKey({ columns })` | Yes | One per table; composite order matters for indexes |
| Foreign key | `.references(() => target.col, { onDelete, onUpdate })`, `foreignKey({ columns, foreignColumns })` | Yes, after DDL | Does not create an index on the referencing column |
| Unique | `.unique()`, `unique(...)` | Yes | Creates a unique index/constraint; null handling differs by dialect |
| Unique index | `uniqueIndex(name).on(...)` | Yes | Named explicitly; preferred when you need a stable name |
| Check | `check(name, sql\`...\`)` | Yes, if supported | MySQL 8.0.16+ enforces; SQLite enforces; verify the engine |
| Not null | `.notNull()` | Yes | Adding to a populated table needs a default/backfill plan |
| Default | `.default(...)` | Yes | Database-side; `$defaultFn` is client-side only |
| Relation metadata | `relations()` / `defineRelations()` | **No** | Query builder only; not a constraint |

Foreign-key actions:

- `restrict` / `no action`: block the parent delete; the safest default for shared parents.
- `cascade`: delete children automatically. Use for composition (order lines), not for tenants or users with independent data.
- `set null`: requires the child column to be nullable.
- `set default`: requires a default that satisfies the constraint.

A foreign key without an index is legal and common in generated schemas. Postgres does not index the referencing side automatically; deletes of the parent and joins on the child can scan. Add the index deliberately.

## Index design

| Need | Index |
|---|---|
| Equality on tenant + filter | `index().on(t.tenantId, t.status)` |
| Filter then sort | `index().on(t.tenantId, t.createdAt.desc())` |
| Unique business key | `uniqueIndex().on(t.tenantId, t.email)` |
| FK delete/join | `index().on(t.childId)` |
| Partial set | `index().on(t.createdAt).where(sql\`${t.status} = 'open'\`)` |
| Expression lookup | `index().on(sql\`lower(${t.email})\`)` |
| Text search / JSON path | Dialect-specific: GIN/`using("gin")`, generated column, or engine-specific operator class |

Examples:

```ts
index("orders_tenant_created_idx").on(t.tenantId, t.createdAt.desc());
index("orders_open_idx").on(t.createdAt).where(sql`${t.status} = 'open'`);
index("users_lower_email_idx").on(sql`lower(${t.email})`);
```

Rules:

- Every index adds write cost and storage. Justify it with a query pattern, then confirm with a plan.
- Composite order: equality columns first, then range, then sort; a separate index on the leading column may be redundant.
- Do not index every column "for safety". Unused indexes slow writes and can mislead the planner.
- Partial/expression indexes may not be expressible in an older schema API. If created by custom SQL, record them in the migration chain or they become drift.
- `concurrently` index creation is a Postgres migration concern, not a schema-definition toggle; see `drizzle-migrations` and `postgresql-schema`.
- MySQL index prefixes and included columns are engine-specific; verify generated DDL.

## Tenant and soft-delete patterns

```ts
// Tenant-scoped uniqueness: the same email may exist in two tenants.
uniqueIndex("users_tenant_email_uq").on(t.tenantId, t.email);

// Soft delete: partial unique index keeps one active row per key.
uniqueIndex("users_active_email_uq")
  .on(t.tenantId, t.email)
  .where(sql`${t.deletedAt} is null`);
```

Consequences:

- Every query must add `deletedAt is null`; the index does not filter rows for you.
- A global `unique(email)` in a multi-tenant table is an isolation bug: it blocks a legitimate second tenant and can leak existence.
- If soft-deleted rows must be restorable, uniqueness and FK behavior need an explicit policy.

## Generated DDL review

Before applying:

1. Read `CREATE TABLE` order; forward references and enums must exist before use.
2. Confirm `NOT NULL` additions have a default or a backfill step.
3. Confirm unique/index names and columns match the intent, including sort direction.
4. Check `ON DELETE` actions; a default `NO ACTION` may be what you want, or may block a required delete.
5. Look for table rewrites: type changes, enum changes, added constraints on large tables.
6. Verify what the dialect ignored. If the generated SQL omits a partial index or check, the schema does not express it.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Duplicate key on a tenant row | Unique constraint is global, not tenant-scoped | Change to `(tenantId, email)`; plan the migration |
| Parent delete blocked unexpectedly | FK is `restrict`/`no action` | Choose the intended action; test the delete path |
| Cascade removed more than expected | Broad `onDelete: "cascade"` | Narrow to composition relations; prefer `restrict` |
| Slow child delete/join | No index on the FK column | Add the index; verify the plan |
| `check` absent in DDL | Dialect/version does not support it or it was not generated | Add a database trigger or application constraint; record the gap |
| Manual partial index disappears | Not represented in the schema/snapshot | Add a custom SQL migration and document it |
| Migration wants to drop an index it cannot model | Drift between live schema and snapshot | Reconcile before generating; never accept a blind drop |

## Sources

- Drizzle indexes and constraints, accessed 2026-12-07: https://orm.drizzle.team/docs/indexes-constraints
- Drizzle schema declaration (table extra config), accessed 2026-12-07: https://orm.drizzle.team/docs/sql-schema-declaration
- PostgreSQL `CREATE INDEX` and constraint documentation, accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-createindex.html
- MySQL 8.4 indexes and foreign keys, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-indexes.html
- SQLite constraints and indexes, accessed 2026-12-07: https://www.sqlite.org/lang_createtable.html
- Drizzle Kit generate and DDL diff behavior, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-generate
