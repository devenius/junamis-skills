---
id: drizzle-schema
status: planned
kind: capability
category: data-persistence
family: drizzle
title: "Use Drizzle ORM and migrations: typed columns, relations, constraints and dialect differences"
updated: 2026-12-07
---

# `drizzle-schema` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the TypeScript schema definition in Drizzle: table and column builders, dialect-specific types, defaults, generated/identity columns, primary keys, unique/check/foreign-key constraints, indexes, relation declarations and inferred types. This capability decides how the database is represented in code and what DDL `drizzle-kit` will generate. It does not own query construction (`drizzle-queries`) or migration rollout (`drizzle-migrations`).

The distinctive discipline is **dialect literalism**: a Drizzle schema is not portable across Postgres, MySQL and SQLite just because the API looks similar. Column types, defaults, index syntax, enum support, timestamp behavior and constraint enforcement differ, and the schema must be written for the actual dialect.

## Activation boundary

- Positive: define or change tables, columns, defaults, keys, indexes, checks or foreign keys in Drizzle.
- Positive: declare `relations()` for the relational query builder, or debug wrong joins/empty relations.
- Positive: choose dialect-specific types (JSONB, arrays, enums, unsigned ints, timestamps) or map an existing database.
- Positive: derive `$inferSelect`/`$inferInsert` types or integrate a validation schema.
- Negative: the schema is fixed and a query is slow — that is `drizzle-queries` (plus `database` for indexes).
- Negative: generating/applying the migration — that is `drizzle-migrations`.
- Negative: runtime validation rules for API input — that belongs to backend validation, even if types are shared.

## Topics to author

- **Table builders:** `pgTable`, `mysqlTable`, `sqliteTable`, schema-qualified names, table/column naming and casing configuration.
- **Columns:** dialect-specific builders (`serial`/`identity`, `varchar`/`text`, `numeric`/`decimal`, `timestamp` modes, `boolean` representation in SQLite/MySQL, `json`/`jsonb`, arrays, enums, `uuid`, `bigint` modes), defaults, `$type<>()`, generated columns.
- **Keys and constraints:** `primaryKey`, composite keys, `unique`, `uniqueIndex`, `index`, `foreignKey`, `check`, `onDelete`/`onUpdate`; what is enforced by the database versus only typed.
- **Indexes:** single/composite, sort order, partial/expression indexes where the dialect and Drizzle API allow, index naming and foreign-key index coverage.
- **Relations:** `relations()` definitions, `one`/`many`, relation names, fields/references, and the distinction between relation metadata for the query builder and actual FK constraints.
- **Inferred types:** `$inferSelect`, `$inferInsert`, nullable columns, branded types, and the boundary to runtime validation (`drizzle-zod` or another validator).
- **Dialect differences:** Postgres schemas/enums/arrays/JSONB/`timestamptz`; MySQL unsigned/charset/collation/enum/`datetime` precision; SQLite type affinity, booleans, dates as integers/text and limited `ALTER`.
- **Existing databases:** `drizzle-kit pull`/introspection output, naming mismatches, views and unsupported objects.
- **Migrations coupling:** what schema choices do to generated SQL (table rewrites, enum changes, default changes).
- **Soft delete, tenancy and audit columns:** modeling conventions and the indexes they require.

## Likely workflow

1. **Detect the dialect and driver.** Confirm `drizzle-orm` version, imported core (`pg-core`/`mysql-core`/`sqlite-core`) and driver; these decide the available builders.
2. **Extract invariants.** Identity, required fields, uniqueness (including tenant-scoped uniqueness), cardinality, deletion behavior and query patterns needing indexes.
3. **Map types carefully.** Match the database's real types, precision and timezone semantics; avoid `text` for money/time and avoid defaulting every string to unbounded text without reason.
4. **Declare constraints and indexes.** Add PK/FK/unique/check constraints and indexes for FKs and known filters. Verify whether the dialect will enforce each constraint.
5. **Declare relations.** Add `relations()` matching the FKs and name ambiguous relations; confirm the relational query builder resolves them.
6. **Infer and validate.** Export inferred types, connect runtime validation at the boundary, and typecheck representative selects/inserts.
7. **Generate and inspect.** Run `drizzle-kit generate` (or the project's schema check) and read the SQL; hand the DDL to `drizzle-migrations` for review and apply.
8. **Verify.** Apply to a disposable database and test insert/update/delete, nullability, cascade, uniqueness and relation reads. Record what the dialect does not enforce.

## Failure modes and safety

- Using Postgres builders against MySQL/SQLite (or vice versa); types compile but DDL or queries fail at runtime.
- `relations()` that do not match foreign keys, producing wrong joins, duplicate rows or empty results.
- Missing indexes on foreign keys and tenant/filter columns.
- `onDelete: cascade` on a broad relation, deleting more than intended.
- SQLite/MySQL boolean, date and JSON differences: storing `true` as text/integer or losing timezone precision.
- `numeric`/`decimal` mapped to a JS `number`, losing precision for money or large IDs; use the supported string/bigint mode.
- `timestamp` without timezone or with the wrong mode, causing off-by-hours behavior.
- Enum changes in Postgres requiring type alteration that the generated migration does not handle safely.
- Partial/expression indexes not expressible through the schema API; adding them outside the schema creates drift.
- Tenant uniqueness declared globally (`unique(email)` instead of `unique(tenantId, email)`), leaking or blocking legitimate rows.
- Treating inferred TypeScript types as runtime validation; malformed external data still reaches the database.
- `drizzle-kit push` used to reconcile schema changes in a shared environment.
- Assuming the schema enforces authorization; row-level security and tenant filters are separate.

## Evaluation cases

- Activation positive: "Model organizations, members and projects in Drizzle/Postgres with tenant-scoped uniqueness" — expects composite unique keys, FK indexes, relation declarations, cascade choices and inferred types.
- Activation positive: "The same Drizzle schema must run on SQLite in tests and Postgres in production" — expects dialect-specific builders/columns, a test strategy and explicit divergence rather than assuming portability.
- Activation negative: "This Drizzle join is slow" — belongs to `drizzle-queries`; schema only if an index is missing.
- Activation negative: "Validate the signup request body" — backend validation, not schema typing.
- Compatibility: an older `drizzle-orm` relations API or a MySQL/SQLite project with different DDL support — expects version/dialect discovery and a compatible schema shape.
- Failure/security: a multi-tenant table has a global unique email and no tenant column in the key — expects an isolation/correctness finding and a migration plan.
- Rubric: uses the correct dialect builders, maps types precisely, declares real constraints and indexes, aligns relations with FKs, explains inferred types versus runtime validation, and inspects generated SQL.

## Related first-party skills

- `drizzle` — family context, versions and dialect/driver discovery.
- `drizzle-queries` — how relations and indexes are used at runtime.
- `drizzle-migrations` — turning schema edits into reviewed DDL.
- `database` — normalization, keys, constraints, index design and dialect semantics.
- `typescript` — inferred types, strictness and type-level boundaries.
- `orm-patterns-mapping` — identity, relationships and lifecycle independent of Drizzle.
- `backend-validation` — runtime validation at the API boundary; types alone are not validation.
- `security` / `authentication-authorization` — tenant isolation and row-level authorization.

Do not load all siblings. A schema task needs this capability, `database` and `typescript`; add `drizzle-migrations` when the change will be applied.

## External recommendations

None specific. `supabase-postgres` from the parent family applies only to Supabase/Postgres types and performance; optional and never bundled.

## Reference topics

- `references/column-types.md` — dialect-by-dialect type mapping, precision and timezone decisions.
- `references/constraints-and-indexes.md` — keys, checks, FK indexes and what each dialect enforces.
- `references/relations-and-types.md` — `relations()` semantics, inference and validation boundaries.
- `references/existing-databases.md` — introspection, naming and unsupported objects.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Drizzle schema documentation, <https://orm.drizzle.team/docs/overview> — table/column builders, constraints, indexes, relations and type inference.
- Drizzle Kit documentation, <https://orm.drizzle.team/docs/kit-overview> — `generate`, `pull` and schema diff behavior.
- Drizzle releases, <https://github.com/drizzle-team/drizzle-orm/releases> — API and relation-definition changes.
- The database provider's documentation — type semantics, DDL and constraint enforcement.

Verify version, release date and exact page path at authoring time. Do not invent APIs or version claims.

## Legacy knowledge to preserve

None specific; no Drizzle content existed in v1.2.0. Preserve general schema-design guidance from `database`; do not copy provider setup.

## Open questions

- How much relational-query-builder relation metadata to cover given API churn.
- Whether schema sharing across dialects should be a first-class pattern or explicitly discouraged.
