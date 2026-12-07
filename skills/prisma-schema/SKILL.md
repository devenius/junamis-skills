---
name: prisma-schema
description: "Use when modeling or changing the Prisma schema: fields and native types, identifiers, relations and referential actions, uniqueness, indexes, database mappings, enums, relation mode and client generation. Turns domain invariants into reviewed PSL, flags what Prisma cannot express, and verifies generation before a migration is applied."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: prisma
  category: data-persistence
  kind: capability
---

# Prisma schema

## Purpose and activation

Own the data model in `schema.prisma` and its generation step. The deliverable is a schema that expresses identity, required fields, cardinality, uniqueness, deletion behavior and the indexes the real queries need — plus an explicit list of invariants Prisma cannot express and how they will be enforced.

Activate when:

- adding or changing models, fields, enums, IDs, relations or referential actions;
- choosing between implicit and explicit many-to-many, or between `relationMode = "foreignKeys"` and `"prisma"`;
- diagnosing "the generated client has no type for this relation", "the column name is wrong" or "a delete cascaded too far";
- mapping an existing database into Prisma, or aligning naming with `@map`/`@@map`;
- deciding which constraints and indexes belong in Prisma and which need raw SQL.

This capability decides what the database schema should be and how Prisma represents it. It does not own query shape (`prisma-queries`), migration rollout (`prisma-migrations`) or runtime pooling (`prisma-operations`).

## When not to use

| Concern | Use instead |
|---|---|
| The schema is fixed and only query shape is slow | `prisma-queries` |
| Applying, baselining or repairing migrations | `prisma-migrations` |
| Pool, client lifecycle or version upgrade | `prisma-operations` |
| Index design from a measured plan, or engine type semantics | `database`, `postgresql` |
| Raw SQL DDL for a view, trigger or check constraint with no Prisma model change | `database` with the migration owner |
| Authorization policy and tenant access decisions | `security`, `authentication-authorization` |
| Generated TypeScript nullability and strictness | `typescript` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Schema layout | Single file, schema folder or multi-file `.prisma`; `schema` path in `prisma.config.ts`. |
| Datasource | Provider, server version, `relationMode`, multi-schema or extensions, actual search path. |
| Generator | `provider`, `output`, `runtime`, `moduleFormat`, `previewFeatures`; whether `prisma-client-js` is still in use. |
| Conventions | Table/column naming, pluralization, ID strategy, timestamps, soft delete, tenant columns, enum naming, audit fields. |
| Migrations | Migration directory and lock file; whether the next change will be generated or hand-written. |
| Live catalog | Tables, columns, constraints, indexes, foreign keys and row counts from the database, not only the schema. |
| Query patterns | Top filters, joins, sorts and tenant scopes that need index support. |
| Acceptance | The client compiles, generated SQL matches the intent, and create/update/delete behavior is tested on a disposable database. |

```bash
npx prisma validate
npx prisma format
npx prisma db pull --print   # inspect before overwriting a schema
psql "$DATABASE_URL" -c '\d+ "Post"'
```

Version gates: v7 uses the `prisma-client` generator with a required `output`. `relationJoins` and `partialIndexes` are preview features. Multi-schema, views and external tables are version- and provider-dependent. Confirm support in the installed version before using them.

## Workflow

1. **Read the current model and database.** Compare `schema.prisma`, migration history and the live catalog. A schema that validates can still differ from the database.
2. **Extract invariants.** List identity, required fields, uniqueness (including tenant scope), cardinality, deletion rules, state transitions, money/time precision and query patterns that need indexes.
3. **Choose types deliberately.** Use `Decimal` for money, `DateTime` with an explicit timezone decision, `Bytes` for binary, `Json` only for genuinely schemaless payloads, and native `@db.*` types when the database contract requires them.
4. **Model relations and actions.** Make the owning side explicit with `fields`/`references`; choose implicit many-to-many only when the join carries no data; set `onDelete`/`onUpdate` from the domain, not from the default.
5. **Add constraints and indexes.** Encode uniqueness in `@unique`/`@@unique`; add `@@index` for foreign keys and known filters/sorts. Identify partial, expression, check and exclusion constraints that need raw SQL.
6. **Map to the existing database when required.** Use `@map`/`@@map`, verify case sensitivity, and introspect rather than guessing names.
7. **Generate and verify.** Run `prisma format`, `prisma validate`, `prisma generate`, typecheck a representative query, and test create/update/delete behavior including cascade and nullability on a disposable database.
8. **Hand off.** Give `prisma-migrations` the DDL and lock implications, `prisma-queries` the relation shape and available indexes, and `prisma-operations` any generator/engine change.

## Modeling decisions

### Types and identifiers

| Need | Safe default | Avoid |
|---|---|---|
| Surrogate primary key | `String @id @default(uuid())` for distributed/URL-safe IDs; `Int @id @default(autoincrement())` for compact internal keys | Exposing sequential IDs in public URLs without a separate external ID |
| Money | `Decimal @db.Decimal(p, s)` | `Float`/`String` for amounts |
| Timestamp | `DateTime @db.Timestamptz(6)` on PostgreSQL, stored UTC | Naive `timestamp` without a documented zone policy |
| Binary | `Bytes` | Base64 strings in `String` unless the contract requires it |
| Schemaless payload | `Json` with application validation | `Json` for fields that are actually relational |
| Short text | `String @db.VarChar(n)` when the database enforces a limit | Relying only on application validation |

Use enums for closed sets that the database should enforce. Adding a value is usually safe; removing or renaming one needs a data migration and a compatibility plan. Native enum behavior differs by provider.

### Relations

| Relation | Shape | Rule |
|---|---|---|
| One-to-one | Optional/required opposite sides; unique FK on one side | The FK side must be `@unique`; decide which side may be null |
| One-to-many | Parent list + child FK | Index the FK; set `onDelete` deliberately |
| Many-to-many, no payload | Implicit `Post[]` / `Tag[]` | No referential actions; join table is managed by Prisma |
| Many-to-many with payload | Explicit join model with FKs and extra columns | Add uniqueness such as `@@unique([postId, tagId])` |
| Self-relation | Named relation, two fields | Required on both sides; SQL Server/MongoDB may require `NoAction` |

Implicit many-to-many cannot carry timestamps, roles, soft delete or audit data. If any of those are plausible, start with an explicit join model.

### Referential actions

Prisma defaults when none is set:

| Clause | Optional relation | Mandatory relation |
|---|---|---|
| `onDelete` | `SetNull` | `Restrict` |
| `onUpdate` | `Cascade` | `Cascade` |

`Cascade` is a blast-radius decision. Deleting an organization should not silently delete audit records, billing history or another tenant's data. `SetNull` requires an optional FK; `SetDefault` requires a default and is not supported by every provider. `NoAction` semantics differ by database. Implicit many-to-many relations do not support referential actions.

### Constraints and indexes

Prisma expresses primary keys, unique constraints, ordinary and composite indexes, sort order, index names, PostgreSQL index access methods and operator classes, and (behind the `partialIndexes` preview) partial indexes. It does not express check constraints, exclusion constraints, triggers, expression indexes in all forms, or generated columns universally.

| Need | Where |
|---|---|
| Unique email per tenant | `@@unique([tenantId, email])`, not a global `@unique` |
| Fast tenant list | `@@index([tenantId, createdAt(sort: Desc)])` |
| FK lookup and cascade performance | `@@index([authorId])`; required when `relationMode = "prisma"` |
| JSON containment | `@@index([payload(ops: JsonbPathOps)], type: Gin)` on PostgreSQL |
| Partial unique index | `@@unique([email], where: { deletedAt: null })` with `partialIndexes` preview |
| Check constraint | Raw SQL migration; document it in the model comment |
| Case-insensitive uniqueness | Provider-specific: `citext`, functional unique index, or normalized column |

Every index has write and storage cost. Add indexes for observed filters and joins, not speculative ones. Name indexes when the database has an operational naming convention.

## Correctness, security, performance and operability

### Correctness

- The schema is not the database. Verify constraints, indexes and defaults in the live catalog after a migration.
- A required field added to a populated table needs a backfill or a two-step migration; `prisma generate` succeeding does not mean the migration will apply.
- Renaming a model or field can be interpreted as drop-and-create. Plan an explicit rename in the migration.
- `@updatedAt` is client-side behavior; other writers and raw SQL will not update it.
- Generated types are compile-time only. They do not validate tenant scope or runtime data.

### Security

- Include the tenant/owner key in uniqueness and indexes. A globally unique email in a multi-tenant table is a cross-tenant oracle.
- Do not model secrets as ordinary readable columns without a separate access path and redaction plan.
- Schema comments and generated artifacts can leak internal names; review what is committed.
- Prisma does not enforce row-level authorization. A model with no tenant column cannot be safely filtered later.

### Performance

- Index foreign keys and the actual filter/sort combinations. A join without an index becomes a scan as data grows.
- Prefer narrow, purpose-built composite indexes over many single-column indexes.
- `relationMode = "prisma"` adds queries and removes database-enforced FK indexes; add indexes manually.
- Check that relation cardinality matches the query plan. An implicit many-to-many can hide a large join table.
- Version-dependent: index access methods, partial indexes and operator classes differ by provider and preview status.

### Operability

- Keep generation deterministic: one schema, one output, one build step. Do not edit generated files.
- Record the generator/engine/adapter change with the schema change; it can alter runtime behavior without changing models.
- Hand DDL lock and rewrite risk to `prisma-migrations` before applying.
- Keep model comments for invariants Prisma cannot express so the next reviewer sees them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Broad `onDelete: Cascade` | Deleting a parent removes far more than intended | Map the delete graph, correct actions, back up before the fixing migration |
| Missing FK/filter index | Slow joins, deletes and tenant lists | Add the index; verify with the engine's plan |
| Implicit join needs payload | Cannot add role/timestamp without a model change | Introduce an explicit join model and migrate data |
| `@map` mismatch | Wrong column/table or case-sensitivity error | Introspect the catalog, fix the mapping, review generated SQL |
| Optional → required without backfill | Generation succeeds, migration fails on existing rows | Backfill, then add the constraint |
| Money as `Float`/`String` | Rounding or comparison bugs | Migrate to `Decimal` with an explicit precision/scale |
| Naive timestamp | Timezone drift across regions | Move to `timestamptz`/UTC and document the policy |
| `relationMode = "prisma"` orphans | Rows reference missing parents | Add indexes and application checks; clean orphans; consider real FKs |
| Expecting check/partial/trigger support | Constraint absent in the database | Add a reviewed raw SQL migration and a test |
| Rename treated as drop/create | Data loss or a failed migration | Write an explicit rename and verify with a copy |
| Stale generated client | Missing relation/field types | `prisma generate`, rebuild, remove duplicate copies |

Recovery: stop before applying a destructive change. Diff schema, migrations and catalog; reproduce on a disposable database; restore or fix forward. Never use `db push` to "repair" a shared environment.

## Verification and completion criteria

- `prisma format` and `prisma validate` pass on the committed schema.
- `prisma generate` succeeds and a representative query typechecks against the generated client.
- The live catalog has the expected columns, types, nullability, defaults, foreign keys and indexes.
- Create, update and delete behavior is tested for each changed relation, including the cascade path and nullability.
- Unsupported invariants (check, exclusion, trigger, expression index, generated column) have an explicit owner and raw SQL plan.
- Query-critical indexes are named and justified by a filter, join or sort; no speculative index is added silently.
- The migration handoff states lock/rewrite risk and rollback limits; nothing is claimed as applied until it is.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `prisma` | Version, architecture or child selection is unclear | Family context |
| `prisma-queries` | The modeled relations and indexes must serve real queries | Query shape and loading |
| `prisma-migrations` | The schema edit will become DDL on a real database | Migration safety and rollout |
| `prisma-operations` | Generator, engine or adapter changes | Runtime and deployment |
| `database` | Keys, normalization, constraints or index theory | Engine-neutral modeling |
| `postgresql` | PostgreSQL types, indexes, partial/expression indexes, locks | Engine depth |
| `typescript` | Generated nullability and strictness | Type-level correctness |
| `nestjs-persistence` | The model is consumed through NestJS providers and modules | Framework wiring, not schema design |
| `security`, `authentication-authorization` | Tenant columns and access policy | Authorization, which schema alone does not enforce |

A modeling task needs this capability, `database` and `typescript`; add `prisma-migrations` when the change will be applied, and `prisma-queries` when index or relation choices depend on a real read path.

## External recommendations

None specific to schema authoring. The parent family's optional `supabase-postgres` recommendation (`supabase/agent-skills`, selector `supabase-postgres-best-practices`, MIT) applies only when Supabase is the PostgreSQL platform and Postgres-specific types or performance are involved; it is disabled by default, never bundled, and does not override Prisma schema semantics. First-party fallback: this skill, `database` and `postgresql`.

## Sources

- Prisma, *Models* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/models
- Prisma, *Relations* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations
- Prisma, *Referential actions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/referential-actions
- Prisma, *Relation mode* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/relations/relation-mode
- Prisma, *Indexes* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/indexes
- Prisma, *Database mapping* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/database-mapping
- Prisma, *Generators* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators
- PostgreSQL 19, *Constraints* and *Indexes* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/ddl-constraints.html

## Reference map

| File | Load when |
|---|---|
| [Modeling](references/modeling.md) | Choosing fields, native types, IDs, relations, join models and referential actions |
| [Constraints and indexes](references/constraints-and-indexes.md) | Deciding what Prisma expresses, what needs raw SQL, and which indexes to add |
| [Mapping and relation mode](references/mapping-and-relation-mode.md) | Mapping an existing schema, naming, FK enforcement and orphan risk |
| [Sources and version register](references/sources.md) | Confirming a schema feature, provider behavior or version claim |
