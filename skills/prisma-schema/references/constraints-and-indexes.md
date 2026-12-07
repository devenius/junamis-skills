# Constraints and indexes in Prisma

## When to load this reference

Load when deciding which invariants Prisma can express, which need raw SQL, how to index foreign keys and tenant filters, and how to verify that the database actually has the intended constraints.

## 1. What Prisma expresses

| Constraint/index | Prisma syntax | Notes |
|---|---|---|
| Primary key | `@id`, `@@id([...])` | One per model; composite keys supported |
| Unique | `@unique`, `@@unique([...])` | Composite uniqueness is the tool for tenant scope |
| Ordinary index | `@@index([...])` | Single or composite; sort order supported |
| Named index/constraint | `map:` / `name:` | Use the database naming convention |
| PostgreSQL access method | `type: Gin`, `Gist`, `Brin`, `Hash`, `SpGist` | PostgreSQL only |
| Operator class | `ops: JsonbPathOps` | Must match the field's native type |
| Partial index | `where:` with `partialIndexes` preview | PostgreSQL, SQLite, SQL Server, CockroachDB; not MySQL |
| Full-text index | `@@fulltext([...])` with `fullTextIndex` preview | MySQL/MongoDB; verify client support |
| Check constraint | Not in PSL | Raw SQL migration |
| Exclusion constraint | Not in PSL | Raw SQL migration |
| Trigger | Not in PSL | Raw SQL migration |
| Expression index | Not generally expressible | Raw SQL; may not introspect |
| Generated column | Version/provider-dependent | Verify; often raw SQL |

A constraint that exists only in application code is not a constraint. Two concurrent requests can both pass an application check; only the database serializes them.

## 2. Index the real access paths

Add an index when a query filters, joins or sorts on columns and the table is large enough for a scan to hurt. Typical candidates:

- every foreign key column, especially with `relationMode = "prisma"`;
- tenant scope plus the list's sort key, for example `[organizationId, createdAt(sort: Desc)]`;
- a unique lookup used on every request;
- a status/queue column with a partial index for the active subset;
- a JSON path used with containment operators (GIN on PostgreSQL).

Do not add an index for every column. Each index costs write throughput, storage, vacuum work and cache space.

```prisma
model Post {
  id             String    @id @default(uuid())
  organizationId String
  slug           String
  status         Status    @default(DRAFT)
  createdAt      DateTime  @default(now()) @db.Timestamptz(6)
  deletedAt      DateTime?

  @@unique([organizationId, slug])
  @@index([organizationId, createdAt(sort: Desc)])
  @@index([status, createdAt])
}
```

The unique key enforces tenant-scoped slugs. The composite index serves the tenant list. The status index serves a queue or moderation view; remove it if no query uses that shape.

## 3. Composite order matters

An index on `(a, b)` serves filters on `a` and on `(a, b)`, but not generally on `b` alone. Put equality columns first and the range/sort column last for the common query.

| Query | Useful index |
|---|---|
| `where tenantId = ? order by createdAt desc` | `(tenantId, createdAt DESC)` |
| `where tenantId = ? and status = ?` | `(tenantId, status)` or `(tenantId, status, createdAt)` |
| `where lower(email) = ?` | Functional unique index (raw SQL) or normalized column |
| `where payload @> ?` | GIN on the JSON column with `JsonbPathOps` |

## 4. Partial and expression indexes

Partial indexes keep the index small and can enforce conditional uniqueness, such as one active email per tenant:

```prisma
generator client {
  provider        = "prisma-client"
  output          = "../src/generated/prisma"
  previewFeatures = ["partialIndexes"]
}

model User {
  id             String    @id @default(uuid())
  organizationId String
  email          String
  deletedAt      DateTime?

  @@unique([organizationId, email], where: { deletedAt: null })
}
```

This is a preview feature. Confirm the installed Prisma and provider support it; MySQL does not. For an expression index that Prisma cannot express, write the `CREATE INDEX` in a reviewed migration and record it in the model comment so the next `db pull` or review does not silently lose it.

## 5. Constraints Prisma cannot express

Write these as raw SQL in a migration and test them:

```sql
ALTER TABLE "Membership"
  ADD CONSTRAINT "Membership_role_check"
  CHECK ("role" IN ('OWNER', 'ADMIN', 'MEMBER'));

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_no_overlap"
  EXCLUDE USING gist (
    "roomId" WITH =,
    tstzrange("startsAt", "endsAt") WITH &&
  );
```

If the project uses `db pull`, verify whether the constraint is introspected or lost. Prisma may represent an unsupported type as `Unsupported("...")`; it will not necessarily recreate the constraint from the schema. Keep the SQL migration and a catalog test as the source of truth.

## 6. Naming and mapping

Use `map:` when the database has an established naming convention:

```prisma
model Post {
  id    String @id
  title String

  @@index([title], map: "posts_title_idx")
  @@unique([title], map: "posts_title_key")
}
```

Stable index names matter for migrations, monitoring and drop operations. Renaming an index because the ORM default changed creates unnecessary DDL and lock risk.

## 7. Verify in the catalog

After applying a migration, inspect the database rather than trusting the schema:

```sql
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'Post';
SELECT conname, contype, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = '"Post"'::regclass;
```

Check:

- [ ] The unique constraint exists with the intended columns and predicate.
- [ ] Every FK has a supporting index.
- [ ] The composite index column order matches the query.
- [ ] The index is actually used by a representative plan.
- [ ] No duplicate or redundant index was left behind.
- [ ] Raw-SQL constraints are present and have a regression test.

## 8. Index cost and removal

Before adding an index, state the query it serves and its expected selectivity. Before removing one, check for:

- foreign keys that rely on it for cascades;
- unique constraints implemented as indexes;
- replication or reporting queries outside the application;
- an index that is redundant only because another index has the same leading columns.

Removing an index is a schema change like any other: review the DDL, measure the query before and after, and keep a rollback path.

## Sources

- Prisma, *Indexes* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes
- Prisma, *Referential actions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions
- Prisma, *Relation mode* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode
- PostgreSQL 19, *Indexes* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/indexes.html
- PostgreSQL 19, *Constraints* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/ddl-constraints.html
