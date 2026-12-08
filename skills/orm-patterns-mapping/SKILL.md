---
name: orm-patterns-mapping
description: "Use when deciding how objects map to tables and who owns their state: entity versus value object, embedded versus related entity, inheritance strategy, relationship ownership, cascade and orphan removal, enum and converter mapping, optimistic concurrency, soft delete or the DTO boundary. Applies across Prisma, Drizzle, TypeORM and SQLAlchemy, names the concrete ORM and version, and routes API-specific decorator or schema questions to that ORM's mapping child."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: orm-patterns
  category: data-persistence
  kind: capability
---

# ORM mapping patterns

## Purpose and activation

Own the ORM-neutral mapping model: what is an entity, what is a value, where
state lives, when it becomes durable and who owns each invariant. Most "ORM
bugs" are unclear answers to those questions rather than framework defects.

Activate when:

- deciding the unit-of-work or session scope for a request, job or service;
- reasoning about detached entities, stale identity-map data, lost updates,
  cascade or orphan removal;
- designing aggregate boundaries and relationship ownership before choosing
  decorators or relation syntax;
- choosing between embedded, related and denormalized representations;
- separating persistence entities from API DTOs;
- mapping an enum, JSON column or custom type with a converter.

Do not activate for a concrete ORM's decorator/schema API, for N+1 and loading
performance, or for migration DDL. Route those to the appropriate child.

## When not to use

| Concern | Use instead |
|---|---|
| TypeORM `@ManyToMany` / SQLAlchemy `relationship()` / Prisma relation syntax | `typeorm-entities`, `sqlalchemy-models`, `prisma-schema`, `drizzle-schema` |
| N+1, eager versus lazy loading, batch size | `orm-patterns-querying` |
| Migration generation, drift, expand/contract | `orm-patterns-migration` |
| Foreign keys, constraints, indexes, isolation | `database`, `database-transactions` |
| Request scope and dependency injection | `backend`, `backend-data-access` |
| Field-level authorization and tenant isolation | `security`, `authentication-authorization` |
| Cross-ORM overview and child selection | `orm-patterns` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| ORM and version | Manifest/lockfile version; stable or release candidate. |
| Language/runtime | TypeScript or Python; sync or async; thread or task model. |
| Session model | Where the session/client/EntityManager is created and closed. |
| Schema source | Code-first metadata, database-first reflection or a Prisma/Drizzle schema file. |
| Identity | Primary keys, natural keys, generated or client-assigned. |
| Relationships | Ownership, cardinality, join tables, cascade, referential actions. |
| Concurrency | Version column, locks, or none. |
| Soft delete | Column, filter mechanism, uniqueness handling. |
| Serialization | Entity-to-DTO mapping or direct entity exposure. |
| Acceptance | No cross-request state, no lost update, no duplicate delete, DTOs contain only allowed fields. |

```bash
rg -n 'synchronize|expire_on_commit|version|@VersionColumn|deletedAt|softDelete|onDelete|cascade' src 2>/dev/null
rg -n 'SessionLocal|sessionmaker|DataSource|new PrismaClient|drizzle\(' src 2>/dev/null
```

## Workflow

1. **Name the ORM and version.** The pattern is shared; defaults are not.
2. **Draw aggregates and invariants.** Identify objects that change together
   and must be consistent in one transaction. An aggregate is the unit of
   consistency, not necessarily the unit of storage.
3. **Choose the unit-of-work scope.** Request- or job-scoped for services;
   document any longer scope. Never share a mutable session across threads or
   asyncio tasks.
4. **Map identity and relationships.** Decide keys, owning side, join entity,
   cascade and database referential action. Prefer an explicit join entity when
   the link carries data.
5. **Choose concurrency control.** Add a version column or a lock for
   read-modify-write paths and define the conflict response.
6. **Define serialization.** Map entities to DTOs or projections, exclude
   sensitive fields, and never rely on lazy loading during serialization.
7. **Verify against a disposable database.** Exercise create, update, delete,
   rollback, stale read, detached access, concurrent update and soft delete.
8. **Report the contract.** State what the database, ORM and application each
   enforce.

### Decision points

- **Embedded or related?** Embed when the value has no identity of its own,
  is always loaded with the parent, and is never queried independently. Relate
  when it has identity, lifecycle, or independent access.
- **Cascade or database `ON DELETE`?** Pick one authority for each path. If the
  database cascades, configure the ORM to rely on it (`passive_deletes` in
  SQLAlchemy) rather than deleting twice.
- **Inheritance?** Single-table is simple but nullable and wide; joined is
  normalized but join-heavy; concrete-table duplicates columns but queries one
  table. Choose from query and schema needs, not from code reuse.
- **Soft delete?** Decide filtering (default scope or explicit), uniqueness
  (a deleted row still occupies a unique key unless the index is partial), and
  cascade behavior.

## Correctness, security and operations

### Correctness

- A session is an identity map. Two queries for the same row return the same
  object in SQLAlchemy and TypeORM; a long-lived session can therefore serve
  stale data. Refresh or expire deliberately.
- `flush` is not `commit`; a failed flush leaves the session unusable until
  rollback.
- ORM cascade and database `ON DELETE` can both fire. Choose one owner and
  test deletion.
- Bulk updates and raw SQL bypass ORM hooks and change tracking. Re-read after
  them.
- Version-dependent: Prisma and Drizzle expose much less mutable entity state
  than SQLAlchemy and TypeORM, so detached-object advice does not transfer.

### Security

- Never return entities directly. Map to DTOs and allow-list fields.
- Apply tenant filters at the query, not only on the parent object. A lazy
  relationship can load another tenant's rows after authorization was checked.
- Treat password hashes, tokens and internal flags as excluded by default.

### Performance

- Mapping choices drive query shape: eager defaults, collection type,
  inheritance joins and embedded columns all affect IO.
- Prefer projections for read paths; hydrate entities only when behavior is needed.
- Index foreign keys and soft-delete filters used by common queries.

### Operability

- The session lifecycle must match the deployment model: request-scoped in a
  server, job-scoped in a worker, never process-global in a threaded server.
- Log transaction boundaries and slow flush times.
- A schema change from a mapping decision belongs to `orm-patterns-migration`.

## Failure modes and recovery

- **Global or shared session.** Cross-tenant and stale-state leakage. Create
  one per request/task and close it in a finally block.
- **Context too short.** Serialization or later domain logic hits detached
  objects. Move serialization inside the boundary or load a DTO.
- **Context too long.** The identity map serves stale data and transactions
  stay open. Bound it and expire explicitly.
- **Lost update.** Two read-modify-write paths overwrite each other. Add a
  version column or lock and map the conflict to a retry or 409.
- **Double delete.** ORM cascade plus database cascade. Pick one authority.
- **Soft-deleted rows resurrect or block unique inserts.** Use a consistent
  filter and a partial unique index.
- **Entity serialized with secrets.** Introduce DTOs and a field allow-list.
- **Implicit many-to-many later needs columns.** Migrate to an association
  entity early if attributes are plausible.

Recovery: reproduce on a disposable database, capture object state and SQL,
then fix the mapping or boundary. If no database is available, state the
limitation and give the test to run.

## Verification and completion criteria

Complete when:

- the ORM and version are named and the session scope is explicit;
- aggregate boundaries and invariants are written down;
- cascade authority (ORM or database) is decided per relationship;
- concurrency behavior is tested for the read-modify-write path;
- serialization returns DTOs with an allow-list;
- rollback, detached access and soft delete are exercised or marked unverified.

```bash
# Examples; adapt to the project's test runner.
pytest -q tests/test_uow.py          # Python
pnpm test -- uow                    # TypeScript
wc -l skills/orm-patterns-mapping/SKILL.md
```

## Related first-party skills

- `orm-patterns`: the domain model and child routing.
- `orm-patterns-querying`: loading and N+1 consequences of mapping choices.
- `orm-patterns-migration`: turning mapping decisions into DDL.
- `database`: keys, constraints, referential actions, indexes and isolation.
- `database-transactions`: unit-of-work/transaction semantics and retries.
- `backend`, `backend-data-access`: request/job lifecycle and context placement.
- `prisma`, `drizzle`, `typeorm`, `sqlalchemy`: the concrete ORM in use; load its mapping child for API detail.
- `typescript`, `python`: object state, async/threading boundaries and typing.
- `security`, `authentication-authorization`: field exposure and tenant isolation.

## External recommendations

None. Use the concrete ORM's official documentation for lifecycle and session
behavior, and the database's documentation for referential actions.

## Sources

- Fowler, *Patterns of Enterprise Application Architecture* catalog, Unit of
  Work and Identity Map, accessed 2026-12-08: https://martinfowler.com/eaaCatalog/
- SQLAlchemy 2.1.10 Session Basics (2026-12-04), accessed 2026-12-08:
  https://docs.sqlalchemy.org/en/21/orm/session_basics.html
- SQLAlchemy 2.1.10 Relationships API, cascade and `passive_deletes`,
  accessed 2026-12-08: https://docs.sqlalchemy.org/en/21/orm/relationship_api.html
- TypeORM 1.1.4 documentation, accessed 2026-12-08: https://typeorm.io/
- Prisma ORM release status (7.10.1 stable; 8 RC), accessed 2026-12-08:
  https://www.prisma.io/docs/orm/release-status
- Drizzle ORM relations documentation, accessed 2026-12-08:
  https://orm.drizzle.team/docs/relations

## Reference map

- [Lifecycle](references/lifecycle.md): load when deciding session scope, identity-map behavior, flush/commit/rollback or detached state.
- [Relationships and cascade](references/relationships-and-cascade.md): load when choosing ownership, aggregate boundaries, referential actions or soft delete.
- [Concurrency](references/concurrency.md): load for optimistic versions, pessimistic locks, lost updates and conflict handling.
- [Serialization](references/serialization.md): load when defining DTO boundaries, field exposure or lazy-load avoidance.
- [Sources](references/sources.md): load when checking a version claim or recording evidence.
