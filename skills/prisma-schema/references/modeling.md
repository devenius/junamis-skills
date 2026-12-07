# Modeling Prisma types, identifiers and relations

## When to load this reference

Load when translating domain invariants into PSL: field types and native mappings, ID strategy, one-to-one/one-to-many/many-to-many shapes, self-relations, enums and referential actions.

## 1. Start from invariants, not syntax

Write these down before editing the schema:

- What identifies each entity, and is the key internal, public or both?
- Which fields are mandatory at creation, and which become mandatory later?
- What is unique globally, and what is unique only inside a tenant, organization or parent?
- Which relations are mandatory, and what must happen when a parent is deleted?
- Which queries will filter, sort or join, and at what volume?
- Which values are money, time, binary or genuinely schemaless?

A schema review that cannot answer these is a style review, not a data-model review.

## 2. Field types

| PSL type | Use for | Cautions |
|---|---|---|
| `String` | Text, IDs, enums stored as text | Add `@db.VarChar(n)` only when the database should enforce a limit |
| `Int` | 32-bit counters, small keys | Watch overflow; use `BigInt` for 64-bit values |
| `BigInt` | Large integers, external numeric IDs | Serializes as `BigInt` in JS; convert at the DTO boundary |
| `Float` | Scientific/approximate values | Never money |
| `Decimal` | Money, precise quantities | Set `@db.Decimal(p, s)`; serialization needs a decimal strategy |
| `Boolean` | Flags | Nullable boolean has three states; decide whether that is intended |
| `DateTime` | Instants and dates | Choose `@db.Timestamptz` vs `@db.Timestamp`/`@db.Date` explicitly |
| `Json` | Truly schemaless payloads | Validate in the application; indexing is provider-specific |
| `Bytes` | Binary | Can bloat rows and payloads; consider object storage |
| Enum | Closed value sets | Adding/removing values has migration consequences |

Provider notes: PostgreSQL has rich native types (`Uuid`, `JsonB`, `Timestamptz`, `Inet`, arrays), MySQL has `Length`/index limits, SQLite is dynamically typed, SQL Server has `NVarChar`/`DateTime2`, and MongoDB uses `ObjectId` and `relationMode = "prisma"`. Do not copy a PostgreSQL model into another provider unchanged.

## 3. Identifiers

| Strategy | Good for | Cost |
|---|---|---|
| `Int @id @default(autoincrement())` | Compact internal keys, ordered inserts | Leaks volume; not globally unique; sequence contention at extreme write rates |
| `String @id @default(uuid())` | Distributed inserts, public IDs, offline creation | Larger keys and indexes; random insert locality |
| `String @id @default(cuid())` | Sortable-ish public IDs | Provider/version specifics; still larger than integers |
| Application-assigned | Imported systems, natural keys, idempotent retries | The application must guarantee uniqueness and immutability |
| `@@id([a, b])` | Join tables and tenant-scoped identity | Composite FKs and URLs are more complex |

Use a separate external ID when a sequential primary key must not be exposed. Keep the primary key immutable; changing it cascades through every referencing row.

## 4. Relations

### One-to-many

```prisma
model User {
  id    String @id @default(uuid())
  posts Post[]
}

model Post {
  id       String @id @default(uuid())
  authorId String
  author   User   @relation(fields: [authorId], references: [id], onDelete: Restrict)

  @@index([authorId])
}
```

The side with `fields`/`references` owns the foreign key. Index it unless another index already covers the leading column.

### One-to-one

```prisma
model User {
  id      String   @id @default(uuid())
  profile Profile?
}

model Profile {
  id     String @id @default(uuid())
  userId String @unique
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

The foreign key must be unique. Decide which side is optional; `SetNull` requires an optional FK.

### Many-to-many with payload

```prisma
model Membership {
  userId         String
  organizationId String
  role           Role     @default(MEMBER)
  createdAt      DateTime @default(now())

  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@id([userId, organizationId])
  @@index([organizationId])
}
```

Use an explicit join model as soon as the relationship has attributes, history, soft delete or its own authorization. Implicit many-to-many is only for a pure set relation.

### Self-relations

```prisma
model Employee {
  id        String     @id @default(uuid())
  managerId String?
  manager   Employee?  @relation("Management", fields: [managerId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  reports   Employee[] @relation("Management")

  @@index([managerId])
}
```

Name the relation when two models or one model has more than one link. SQL Server and MongoDB restrict cascade cycles; use `NoAction` on one side.

## 5. Referential actions

| Action | Meaning | Use when |
|---|---|---|
| `Cascade` | Delete/update children with the parent | Children have no meaning without the parent, and the graph is bounded |
| `Restrict` | Block the parent change | Children must be handled explicitly |
| `NoAction` | Defer/deny depending on provider | Cycles, or provider-specific deferred checks |
| `SetNull` | Null the FK | The relation is optional and the child survives |
| `SetDefault` | Reset the FK to its default | A documented fallback value exists; provider support is limited |

Defaults: optional relation → `onDelete: SetNull`; mandatory relation → `onDelete: Restrict`; `onUpdate: Cascade` in both cases. These defaults are rarely the domain decision you want for a broad parent such as `Organization` or `User`. Map the delete graph before accepting them.

Implicit many-to-many relations do not support referential actions. Explicit join models do, and that is one reason to prefer them.

## 6. Enums and state

Enums are appropriate for a closed set that the database enforces and the application switches on. Do not use them for values that change frequently by business configuration; use a lookup table.

When changing an enum:

- adding a value is usually backward-compatible but may still need a migration;
- removing or renaming a value can break old code and existing rows;
- PostgreSQL enum changes have their own transaction and lock behavior;
- MySQL/SQLite enum storage differs; verify the generated DDL.

## 7. A worked multi-tenant shape

```prisma
model Organization {
  id        String       @id @default(uuid())
  slug      String       @unique
  createdAt DateTime     @default(now()) @db.Timestamptz(6)
  members   Membership[]
  posts     Post[]
}

model Membership {
  userId         String
  organizationId String
  role           Role     @default(MEMBER)

  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@id([userId, organizationId])
  @@index([organizationId, role])
}

model Post {
  id             String    @id @default(uuid())
  organizationId String
  slug           String
  title          String
  deletedAt      DateTime?
  createdAt      DateTime  @default(now()) @db.Timestamptz(6)

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  tags         Tag[]

  @@unique([organizationId, slug])
  @@index([organizationId, createdAt(sort: Desc)])
}
```

This shape makes tenant scope part of uniqueness and indexing, keeps membership payload explicit, and blocks deleting an organization with posts.

## 8. Review checklist

- [ ] Every model has a stable, immutable identity.
- [ ] Required fields are either present at creation or have a backfill plan.
- [ ] Uniqueness matches the real scope, including tenant.
- [ ] Foreign keys are indexed and actions are chosen, not defaulted by accident.
- [ ] Implicit many-to-many is used only when the link has no payload.
- [ ] Money, time, binary and JSON have deliberate types.
- [ ] Unsupported constraints are listed with a raw-SQL owner.
- [ ] `prisma format`, `validate` and `generate` ran, and a representative query typechecks.

## Sources

- Prisma, *Models* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/models
- Prisma, *Relations* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations
- Prisma, *Referential actions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions
- Prisma, *Relation mode* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode
- PostgreSQL 19, *Data Types* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/datatype.html
