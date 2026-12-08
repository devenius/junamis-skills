---
name: typeorm-entities
description: "Use when defining or reviewing TypeORM entity mappings: decorators, column types and precision, primary and lifecycle columns, relations and cascade, embedded entities, inheritance, indices and constraints, listeners, or eager/lazy loading declarations. Maps domain invariants to explicit TypeORM metadata and verifies the generated DDL and serialization boundary."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typeorm
  category: data-persistence
  kind: capability
---

# TypeORM entities

## Purpose and activation

Own TypeORM entity mapping: how relational data becomes TypeScript objects and what relationship graph TypeORM loads by default. Loading strategy is declared on the entity, not at the call site, so a mapping decision has system-wide query consequences.

Activate when:

- defining or changing an entity, column type, primary key, timestamp/soft-delete or version column;
- configuring one-to-one, one-to-many, many-to-many or self relations, join columns/tables, cascade, orphan removal or referential actions;
- choosing eager, lazy or explicit relation loading, or debugging a `Promise` relation outside its context;
- adding indices, unique constraints, checks, embedded mappings or inheritance;
- reviewing whether an entity can be serialized safely.

## When not to use

| Concern | Use instead |
|---|---|
| A specific `find`/QueryBuilder query or N+1 fix | `typeorm-queries` |
| Generating or applying the DDL for a mapping change | `typeorm-migrations` |
| Normalization, key design, index theory, dialect semantics | `database`, `database-modeling` |
| DTO/input validation with no persistence mapping | `backend-validation`, `typescript-contracts` |
| Tenant authorization policy | `security`, `authentication-authorization` |
| DataSource/driver/version discovery | `typeorm` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `typeorm`, driver, database server, TypeScript; `reflect-metadata` imported. |
| Compiler | `experimentalDecorators`, `emitDecoratorMetadata`, `strict`, `strictPropertyInitialization`. |
| Conventions | Entity location, naming strategy, `entityPrefix`, schema option, existing `eager`/`lazy` usage. |
| Database | Provider and version, because column types, enums, arrays, partial indexes and `ALTER` support differ. |
| Constraints | Existing PK/FK/unique/check indexes and tenant-scoped uniqueness. |
| Serialization | Whether entities are returned from controllers or mapped to DTOs; which fields are `select: false`. |
| Schema owner | `synchronize` versus migrations, because mapping edits become DDL. |

```bash
node -p "require('typeorm/package.json').version"
rg -n "experimentalDecorators|emitDecoratorMetadata|strict" tsconfig*.json
rg -n "@Entity|@Column|@ManyToOne|@OneToMany|@ManyToMany|@Index|@Unique|eager:|lazy:|select: false" src --glob '*.ts'
```

Version anchors observed 2026-12-08: TypeORM **1.1.4** is current; **1.0.0** (2026-05-19) requires Node.js 20+, and a legacy 0.3 line remains. In 1.x, `select`/`relations` find options use object syntax, `nullable: false` owning relations load with INNER JOIN, and `@RelationCount`/`loadRelationCountAndMap` are removed in favor of `@VirtualColumn` or a subquery.

## Workflow

1. **Extract invariants.** Identity, required fields, uniqueness (including tenant scope), cardinality, deletion behavior, and fields that must never be selected by default.
2. **Map types precisely.** Match database types, precision, timezone and nullability. `nullable` defaults to `false` on columns but `true` on relations; decide each explicitly.
3. **Declare relations and ownership.** Choose the owning side, join column/table, cascade and referential action deliberately. Use an explicit join entity when the join row has attributes.
4. **Choose loading deliberately.** Default to explicit `relations` at the query site. Use `eager` only for a small, universally needed relation. Avoid `lazy` in request/serialization paths unless the context is guaranteed.
5. **Add constraints and indexes.** Cover foreign keys and known filters. TypeORM cannot express every database feature (partial indexes, expression indexes, some checks); plan a raw migration for those.
6. **Define the serialization boundary.** Map entities to DTOs. Treat `select: false` as defense in depth, not authorization.
7. **Verify DDL and behavior.** Start against a disposable database, inspect `schema:log`, and test create/update/delete, cascade, soft delete and serialization.

## Correctness, security and operations

### Correctness

- One entity class maps to one table; every entity needs a primary column.
- `save` is find-then-insert/update. It fires subscribers and cascades; `update`/`insert` do not behave the same.
- `@VersionColumn` enables optimistic concurrency only if every write goes through the versioned path.
- `@DeleteDateColumn` makes the default scope non-deleted; `withDeleted` queries must be intentional.
- `bigint` maps to `string`, `decimal`/`numeric` commonly come back as strings. Do not store money or IDs in `float`.
- Timestamps: choose `timestamptz` (or the dialect equivalent) and `utc: true` where the option applies (`date` columns only); avoid local-time conversion surprises.
- Embedded classes merge columns into the table via `@Column(() => Embeddable)`; nested embeds are allowed but flatten into the same table.
- Inheritance: single-table with `@TableInheritance`/`@ChildEntity`, or concrete tables. Weigh nullable columns against joins.

### Security

- Never return entities directly; password hashes, tokens and internal relations leak. Use DTOs.
- `select: false` does not protect a field from `addSelect`, relations or `save` return values.
- Global unique constraints do not enforce tenant-scoped uniqueness; use composite unique indexes including the tenant key.
- Cascade remove and `onDelete: CASCADE` can delete more than intended. Decide at both the ORM and database layers.
- Entity listeners/subscribers run in-process; they are not a security boundary and can be bypassed by raw SQL.
- Transformers run on every read and write; an encryption transformer is not a substitute for column-level key management or authorization.

### Dialect precision

| Concern | Postgres | MySQL/MariaDB | SQLite |
|---|---|---|---|
| Arrays / JSONB | `array`, `jsonb` | JSON, limited arrays | `simple-json`, JSON functions |
| Enum | Native enum type | Native `enum` | `simple-enum` becomes string + CHECK |
| Time | `timestamptz` | `datetime(6)` + timezone discipline | stored as text/numeric |
| `ALTER` | Broad DDL | Broad, implicit commits | Limited; table rebuilds |
| Partial/expression index | Possible via raw migration | Limited | Possible via raw migration |

Defer exact engine behavior to `postgresql`, `mysql` or `sqlite`.

### Operations

- Mapping edits without a migration, or `synchronize` in a shared environment, cause drift and data loss.
- Large tables make index creation, type changes and adding NOT NULL columns lock-heavy; plan through `typeorm-migrations`.
- Keep entity files free of runtime configuration and secrets.
- Treat `eager`/`lazy` as API decisions: changing them affects every consumer of the entity, so review them like a public interface change.
- Record the database type behind each TypeScript property; a type that looks right in TS can map to an unexpected column type.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Every query is slow after adding a relation | `eager: true` on a large/recursive relation | Remove eager, load explicitly, project fields |
| `Promise` or `undefined` where a relation was expected | `lazy: true` accessed outside its context | Load with `relations`/join inside the context, serialize a DTO |
| Related rows deleted unexpectedly | `cascade: true` plus loaded relations, or `onDelete: CASCADE` | Narrow cascade to explicit operations, review FK action |
| Deleted rows reappear | `withDeleted` used inconsistently, or soft delete not filtered | Standardize repository access; verify default scope |
| Password hash in API response | Entity serialized directly | DTO boundary; `select: false`; test the response |
| Runtime type error at startup | Missing `reflect-metadata` or decorator metadata | Import once at entry point; fix tsconfig |
| Migration is drop+add after a rename | Generated diff cannot infer intent | Rewrite as a data-preserving rename |
| Unique violation under concurrency | Race between check and insert | Catch the driver error and re-read; rely on the DB constraint |

Report `blocked` when the TypeORM version, dialect or schema owner cannot be established; do not guess decorator behavior across majors.

## Verification and completion criteria

```bash
pnpm exec tsc --noEmit
pnpm exec typeorm schema:log -d src/data-source.ts
pnpm test -- --grep "entity|repository|serialization"
```

Completion requires: `schema:log` shows only the intended DDL; CRUD, cascade, soft delete and serialization tests pass; each relation's loading strategy and each index are justified; and the generated DDL was reviewed rather than assumed.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-queries` — how relations are loaded and which indexes serve them.
- `typeorm-migrations` — turning mapping edits into reviewed DDL.
- `database` and `database-modeling` — keys, constraints, normalization and dialect semantics.
- `typescript` and `typescript-contracts` — decorators, strictness, entity typing and DTO boundaries.
- `orm-patterns-mapping` — identity, lifecycle and relationship ownership independent of TypeORM.
- `backend-validation`, `security`, `authentication-authorization` — output contracts, field exposure and tenant isolation.
- `postgresql`, `mysql`, `sqlite` — engine-specific type and DDL behavior.

Do not load all siblings. A mapping task needs this skill, `database` and `typescript`; add `typeorm-migrations` when the change will be applied.

## External recommendations

None. No TypeORM entry exists in `catalog/external-skills.yaml`; use the official TypeORM entity/relation documentation and the database provider's type documentation. Never copy or bundle external skill content.

## Sources

Primary sources checked 2026-12-08: TypeORM 1.x entity, relation, embedded-entity and index documentation at <https://typeorm.io/docs/>, the 1.0 upgrade guide, and the releases/changelog. Versions and exact URLs are in `references/sources.md`.

## Reference map

- `references/columns-and-keys.md` — decorator and column-type matrix, identity, precision, timezone and lifecycle columns; load when designing a table.
- `references/relations-and-cascade.md` — owning side, join tables, cascade, orphan removal and referential actions; load for relationship work.
- `references/loading-strategy.md` — eager/lazy/explicit loading, context lifetime and serialization consequences; load for relation-loading or leakage questions.
- `references/dialect-and-inheritance.md` — Postgres/MySQL/SQLite type differences, embedded entities and inheritance mapping; load when the database or model shape matters.
- `references/sources.md` — official pages, versions and the check date.
