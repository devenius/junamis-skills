---
id: prisma-schema
status: planned
kind: capability
category: data-persistence
family: prisma
title: "Use Prisma ORM with reliable database practices: models, relations, constraints, mappings and generation"
updated: 2026-12-07
---

# `prisma-schema` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the `schema.prisma` data model and its generation step: datasource/generator blocks, models and fields, scalar and native types, identifiers, relations and referential actions, uniqueness and indexes, database mappings, enums, multi-schema/views where supported, and `prisma generate`. This capability decides what the database schema should be and how Prisma represents it; it does not own query shape (`prisma-queries`), migration rollout (`prisma-migrations`) or runtime pooling (`prisma-operations`).

The distinctive responsibility is to make the Prisma model express the real constraints without pretending Prisma is the database. Anything Prisma cannot express (partial indexes, exclusion constraints, check constraints, triggers, generated columns in some versions, advanced types) must be identified and handled explicitly rather than omitted.

## Activation boundary

- Positive: add or change models, fields, relations, enums, IDs, indexes or table/column mappings.
- Positive: diagnose "the generated client has no type for this relation", "the column name is wrong" or "cascade deleted too much".
- Positive: choose between implicit and explicit many-to-many, or between `relationMode = "prisma"` and foreign keys.
- Negative: the schema is fixed and the task is query optimization — that is `prisma-queries`.
- Negative: applying the generated migration, baselining or resolving drift — that is `prisma-migrations`.
- Negative: raw SQL DDL owned by a DBA with no Prisma representation — coordinate with `database`, but Prisma schema ownership is not the issue.

## Topics to author

- **Datasource and generator:** provider, URL/env handling, `output`, `previewFeatures`, engine type/driver adapter implications, and generated-client location.
- **Models and fields:** `String`, `Int`, `BigInt`, `Float`, `Decimal`, `Boolean`, `DateTime`, `Json`, `Bytes`, enums, optional (`?`) versus list (`[]`), defaults (`@default`), `@updatedAt`, `@id`, composite `@@id`.
- **Native types and mappings:** `@db.*` types (for example `VarChar`, `Text`, `Decimal`, `Timestamptz`, `Uuid`, `JsonB`), `@map`/`@@map` for existing naming, schema qualification and case sensitivity.
- **Identifiers:** `autoincrement()`, `uuid()`, `cuid()`, application-assigned IDs, composite keys, and the tradeoffs for distributed inserts and URL exposure.
- **Relations:** one-to-one, one-to-many, many-to-many (implicit versus explicit join model), required versus optional sides, relation fields and scalar foreign keys, self-relations and named relations.
- **Referential actions:** `onDelete`/`onUpdate` (`Cascade`, `Restrict`, `NoAction`, `SetNull`, `SetDefault`), database versus Prisma enforcement, and the blast radius of cascade.
- **Constraints and indexes:** `@unique`, `@@unique`, `@@index` with sort order/operator class where supported, composite indexes, index naming, and indexes needed for foreign keys and common filters.
- **Relation mode:** `foreignKeys` versus `prisma` for providers that cannot enforce FKs; the integrity and performance consequences, and which operations become application responsibilities.
- **Enums and evolution:** adding/removing values, database enum differences, and migration sequencing.
- **Views, multi-schema and unsupported features:** version-dependent support; how to represent read-only views or unsupported constraints without losing them.
- **Generation:** when to run `prisma generate`, output hygiene, stale client symptoms, and type-level verification.

## Likely workflow

1. **Read the existing model.** Inspect `schema.prisma`, datasource, generator, relation mode, naming conventions, migration history and the actual database catalog.
2. **Extract invariants.** List identity, required fields, uniqueness, cardinality, deletion behavior, tenant scope and query patterns that need indexes.
3. **Model in Prisma.** Choose field types and native mappings that match the database, explicit joins where the link table carries data, and referential actions that match the domain.
4. **Add indexes deliberately.** Cover foreign keys and known filters/sorts; avoid speculative indexes. Note that Prisma's `@@index` may not express partial/expression indexes, which require raw SQL migrations.
5. **Check generation and drift.** Run `prisma format`, `prisma validate` and `prisma generate`; confirm generated types and that the schema matches the intended migration state.
6. **Hand off.** Give `prisma-migrations` the DDL change and lock implications; give `prisma-queries` the relation shape and available indexes; give `prisma-operations` any generator/engine change.
7. **Verify.** Typecheck a representative query, inspect the generated SQL for the relation, and test create/update/delete behavior including cascade and nullability on a disposable database.

## Failure modes and safety

- `onDelete: Cascade` on a broad parent relation, deleting far more than intended; verify the graph before applying.
- Missing indexes on foreign keys and filter columns, causing slow joins and deletes.
- Implicit many-to-many when the join table needs timestamps, roles or soft delete; migrate to an explicit model early.
- `@map`/`@@map` mismatches that silently point at the wrong column or table.
- Changing a field from optional to required without a backfill plan; generation succeeds but the migration fails on existing rows.
- Using `String` for money, IDs or timestamps instead of `Decimal`/native types; precision and comparison bugs follow.
- `DateTime` without timezone semantics; Postgres `timestamp` versus `timestamptz` confusion.
- `relationMode = "prisma"` assumed to behave like real foreign keys; orphaned rows and race conditions become possible.
- Expecting Prisma to create check constraints, partial indexes, triggers or exclusion constraints automatically.
- Editing the generated client or committing it inconsistently; regenerate from the schema.
- Changing the generator output path without updating imports/build steps.
- Applying schema changes with `db push` in a shared environment, bypassing migration review.
- Renaming a model/field and letting Prisma interpret it as drop-and-create; plan the migration explicitly.

## Evaluation cases

- Activation positive: "Model users, organizations, memberships with roles, and posts with tags" — expects explicit membership model, composite uniqueness, relation actions, indexes for tenant queries and a reasoned ID strategy.
- Activation positive: "Deleting a user removed their entire organization" — expects cascade-graph analysis, corrected referential actions and a migration/backfill caution.
- Activation negative: "This `findMany` with nested `include` is slow" — belongs to `prisma-queries`; schema changes only if an index is missing.
- Activation negative: "Resolve migration drift in staging" — belongs to `prisma-migrations`.
- Compatibility: a MySQL or SQLite project, or one using `relationMode = "prisma"`, where native types, enums, case sensitivity or FK enforcement differ — expects provider discovery and provider-specific modeling.
- Failure/security: a multi-tenant `Post` model has no tenant column or uniqueness scoped by tenant — expects a tenant-isolation finding and a schema/migration plan, not only a query filter.
- Rubric: maps invariants to concrete Prisma syntax, chooses relations and actions with stated consequences, covers indexes and native types, flags unsupported constraints, and verifies generation and generated SQL.

## Related first-party skills

- `prisma` — family context, versions and child routing.
- `prisma-queries` — how the modeled relations are loaded and whether indexes serve the filters.
- `prisma-migrations` — turning schema edits into reviewed, safe DDL.
- `prisma-operations` — generator/engine changes and client regeneration in deployment.
- `database` — normalization, keys, constraints, index design and provider semantics.
- `typescript` — generated types, nullability and strictness.
- `orm-patterns-mapping` — entity lifecycle, identity and relationship ownership independent of Prisma.
- `security` / `authentication-authorization` — tenant and authorization columns; schema alone does not enforce access.

Do not load all siblings. A modeling task needs this capability, `database` and `typescript`; add `prisma-migrations` when the change will be applied.

## External recommendations

None specific to schema authoring. `supabase-postgres` from the parent family applies only when the database is Supabase/Postgres and Postgres-specific types or performance are involved; it is optional and never bundled.

## Reference topics

- `references/modeling.md` — field/type/ID/relation decision tables and provider differences.
- `references/constraints-and-indexes.md` — what Prisma expresses, what needs raw SQL, and index selection.
- `references/mapping-and-relation-mode.md` — existing-schema mapping, naming, FK enforcement and orphan risks.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Prisma schema documentation, <https://www.prisma.io/docs> — models, relations, referential actions, native types, indexes, `relationMode` and multi-schema/views.
- Prisma releases, <https://github.com/prisma/prisma/releases> — feature availability and breaking changes.
- The database provider's documentation — type semantics, FK behavior, enum and index support.
- `prisma validate`/`prisma format`/`prisma generate` CLI help for the installed version.

Verify version, release date and exact page path at authoring time. Do not invent syntax, URLs or version claims.

## Legacy knowledge to preserve

None specific; no Prisma content existed in v1.2.0. Preserve general schema-design guidance from `database`; do not copy provider setup.

## Open questions

- How much of Prisma's multi-schema/view support to cover given version variance.
- Whether generated-client commit policy belongs here or in `prisma-operations`.
