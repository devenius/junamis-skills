---
id: typeorm-entities
status: planned
kind: capability
category: data-persistence
family: typeorm
title: "Use TypeORM in Node and Nest applications: mappings, relations, constraints and loading"
updated: 2026-12-07
---

# `typeorm-entities` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own TypeORM entity mapping: decorators, column types and options, primary keys, timestamps and soft delete, version columns, indices and constraints, relations and join configuration, eager versus lazy loading, cascade/orphan behavior, embedded entities and inheritance. This capability decides how relational data becomes TypeScript objects and what relationship graph TypeORM will load by default.

The distinctive TypeORM hazard is that loading strategy is declared on the entity, not at the call site. `eager: true` and `lazy: true` change every query touching that entity, often invisibly. Mapping decisions therefore have system-wide query consequences and belong here, not only in query review.

## Activation boundary

- Positive: define or change an entity, column type, primary key, timestamp/soft-delete column or version column.
- Positive: configure one-to-one/one-to-many/many-to-many relations, join columns/tables, cascade, orphan removal or referential actions.
- Positive: choose eager, lazy or explicit relation loading, or debug a `Promise` relation outside its context.
- Positive: add indices, unique constraints, checks or embedded/inherited mappings.
- Negative: the mapping is settled and the issue is a specific query — that is `typeorm-queries`.
- Negative: applying the resulting DDL — that is `typeorm-migrations`.
- Negative: DTO/serialization design with no persistence mapping — backend/TypeScript guidance.

## Topics to author

- **Entities and tables:** `@Entity`, table/schema names, naming strategy, `@Index`/`@Unique` at class or column level, `@Check`.
- **Columns:** `@Column` types and options (`type`, `length`, `precision`, `scale`, `nullable`, `default`, `select`, `transformer`, `enum`, `array`, `json/jsonb`), `@PrimaryGeneratedColumn` (`increment`/`uuid`) and composite primary columns.
- **Timestamps and lifecycle columns:** `@CreateDateColumn`, `@UpdateDateColumn`, `@DeleteDateColumn` (soft delete), `@VersionColumn` for optimistic concurrency, and timezone handling.
- **Relations:** `@OneToOne`, `@OneToMany`, `@ManyToOne`, `@ManyToMany`; owning side, `@JoinColumn`, `@JoinTable`, `inverseSide`, self-relations and `@RelationId`.
- **Loading strategy:** `eager: true` versus explicit `relations` in queries; `lazy: true` returning `Promise`; why lazy loading fails outside an active context and how it interacts with serialization.
- **Cascade and deletion:** `cascade` options (`insert`/`update`/`remove`/`soft-remove`/`recover`), `onDelete`/`onUpdate` referential actions, `orphanedRowAction` and soft-delete semantics.
- **Embedded and inheritance:** embedded entities/columns, single-table inheritance (`@TableInheritance`/`@ChildEntity`), concrete-table inheritance and their query/schema tradeoffs.
- **Constraints and indexes:** FK indexes, composite/unique indexes, partial indexes where supported, and what TypeORM will and will not express.
- **Serialization boundary:** entity-to-JSON leakage, circular relations, `select: false` fields and the need for DTOs.
- **Migrations coupling:** how mapping changes translate into generated DDL, especially renames, type changes and nullability.
- **Dialect differences:** Postgres arrays/JSONB/`timestamptz`, MySQL unsigned/enum/datetime precision, SQLite type affinity and limited `ALTER`.

## Likely workflow

1. **Discover.** Record TypeORM version, driver/database, entity location, naming strategy and existing loading conventions (`eager`/`lazy` usage).
2. **Extract invariants.** Identity, required fields, uniqueness (including tenant scope), cardinality, deletion behavior and fields that must never be selected by default.
3. **Map types precisely.** Match database types, precision, timezone and nullability; use transformers only with a clear serialization contract.
4. **Declare relations and ownership.** Choose the owning side, join column/table, cascade and referential actions deliberately; avoid many-to-many when the join row has attributes.
5. **Choose loading deliberately.** Default to explicit `relations` at the query site; use `eager` only for small, universally needed relations; avoid lazy relations in request/serialization paths unless the context is guaranteed.
6. **Add constraints and indexes.** Cover foreign keys and known filters; note what requires a raw migration.
7. **Verify.** Start against a disposable database, inspect generated DDL via migration generation/schema log, and test create/update/delete, cascade, soft delete and serialization.
8. **Report.** State mapping choices, loading consequences, DDL generated and the security/serialization boundary.

## Failure modes and safety

- `eager: true` on large or recursive relations, inflating every query and payload.
- `lazy: true` relations accessed after the entity is detached, producing errors or unexpected queries.
- `cascade: true` on a relation that deletes an aggregate the domain did not intend.
- `onDelete: CASCADE` at the database combined with TypeORM cascade, causing double or surprising deletion behavior.
- Soft delete configured but queries not filtering `withDeleted` consistently, so deleted rows reappear.
- `select: false` assumed to protect a field, then explicitly selected or leaked through a relation.
- Money/IDs stored as `float`/`number` instead of precise decimal/bigint mappings.
- Timestamp without timezone or with local-time conversion, causing off-by-hours comparisons.
- Implicit many-to-many join tables that later need metadata; migration becomes a data-preserving redesign.
- Global unique constraints where tenant-scoped uniqueness is required.
- Entity classes returned directly from controllers, leaking password hashes and internal relations/circular graphs.
- Mapping changed without a migration, or `synchronize` used to apply it in a shared environment.
- Decorator metadata missing (`reflect-metadata`, `emitDecoratorMetadata`, tsconfig) causing runtime type errors.
- Assuming TypeORM creates check constraints, partial indexes or triggers that it does not.

## Evaluation cases

- Activation positive: "Model users, teams, memberships with roles and posts with tags in TypeORM" — expects explicit membership entity, composite uniqueness, owning-side relations, cascade choices and FK indexes.
- Activation positive: "Our API serializes a user and suddenly loads every post and comment" — expects eager/lazy analysis, relation graph review, DTO boundary and a loading fix.
- Activation negative: "This `find` with `relations` is slow" — `typeorm-queries` unless the mapping itself is wrong.
- Activation negative: "Generate and apply the migration for the new entity" — `typeorm-migrations`.
- Compatibility: TypeORM 0.2-era decorators/config or a SQLite/MySQL dialect with different type support — expects version/dialect discovery and compatible mappings.
- Failure/security: a `passwordHash` column is returned by default and entities are serialized directly — expects a field-exposure finding, `select: false`/DTO fix and a check for relation leakage.
- Rubric: maps invariants to concrete decorators, justifies loading strategy and cascade, covers indexes/types, flags unsupported constraints and verifies DDL and serialization.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-queries` — how relations are loaded and which indexes serve them.
- `typeorm-migrations` — turning mapping edits into reviewed DDL.
- `database` — normalization, keys, constraints, index design and dialect semantics.
- `typescript` — decorators, strictness, entity typing and DTO boundaries.
- `orm-patterns-mapping` — identity, lifecycle and relationship ownership independent of TypeORM.
- `backend-validation` — input/output contracts and serialization.
- `security` / `authentication-authorization` — field exposure and tenant isolation.

Do not load all siblings. A mapping task needs this capability, `database` and `typescript`; add `typeorm-migrations` when the change will be applied.

## External recommendations

None. Use official TypeORM entity/relation documentation and the database provider's type documentation.

## Reference topics

- `references/columns-and-keys.md` — decorator/type matrix, precision, timezone and identity choices.
- `references/relations-and-cascade.md` — owning side, join tables, cascade, orphan removal and referential actions.
- `references/loading-strategy.md` — eager/lazy/explicit loading, context lifetime and serialization consequences.
- `references/dialect-and-inheritance.md` — dialect type differences, embedded entities and inheritance mapping.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- TypeORM entity and relation documentation, <https://typeorm.io/> — columns, decorators, relations, cascade, eager/lazy loading, embedded entities and inheritance.
- TypeORM releases, <https://github.com/typeorm/typeorm/releases> — decorator/option changes.
- The database provider's documentation — types, constraints, indexes and DDL.
- NestJS TypeORM integration docs for entity registration.

Verify version, release date and exact page path at authoring time. Do not invent decorators or version claims.

## Legacy knowledge to preserve

None specific; no TypeORM content existed in v1.2.0. Preserve general mapping guidance from `orm-patterns-mapping`/`database`; do not copy provider setup.

## Open questions

- Whether to recommend lazy relations at all, or only document their hazards.
- How much inheritance-mapping detail is practical without a runnable example.
