---
id: orm-patterns-mapping
status: planned
kind: capability
category: data-persistence
family: orm-patterns
title: "Use ORMs without hiding database behavior: entity lifecycle, unit of work and relationships"
updated: 2026-12-07
---

# `orm-patterns-mapping` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the ORM-neutral mapping model: entity versus table versus DTO, identity, object lifecycle, unit of work and identity map, change tracking, aggregate/relationship ownership, cascade, optimistic concurrency, soft delete and the mapping boundary to serialization. It explains the concepts and how to recognize them in a concrete ORM; it does not teach one ORM's decorators (use `typeorm-entities`, `sqlalchemy-models`, `prisma-schema` or `drizzle-schema` for API detail).

The distinctive question is: *where does state live, when does it become durable, and who owns the invariant?* Most "ORM bugs" are actually unclear answers to that question.

## Activation boundary

- Positive: decide the unit-of-work/session scope for a request, job or service.
- Positive: reason about detached entities, stale identity-map data, lost updates, cascade or orphan removal.
- Positive: design aggregate boundaries and relationship ownership before choosing decorators/relations.
- Positive: separate persistence entities from API DTOs.
- Negative: the concrete entity/relation API is the question — route to the ORM-specific child.
- Negative: N+1/loading performance — `orm-patterns-querying`.
- Negative: migration tooling or DDL — `orm-patterns-migration`.

## Topics to author

- **Identity:** database key versus object identity, natural versus surrogate keys, UUID/autoincrement tradeoffs and identity across requests.
- **Lifecycle states:** new/transient, managed/persistent, dirty, removed and detached; how Prisma/Drizzle/TypeORM/SQLAlchemy expose or hide them.
- **Unit of work:** one context per request/job, change tracking, flush ordering, commit/rollback, and what happens to in-memory state after rollback.
- **Identity map and staleness:** same-key object reuse, refresh/expire, long-lived contexts and cross-request leakage.
- **Relationships and aggregates:** owning side, aggregate roots, when a relationship is an aggregate boundary and when it is a separate consistency boundary.
- **Cascade and orphan removal:** database `ON DELETE` versus ORM cascade, double-delete risk, soft delete and referential actions.
- **Concurrency:** optimistic version columns, pessimistic locks, lost updates and conflict mapping.
- **Soft delete:** filtering semantics, uniqueness with deleted rows, cascade interactions and audit requirements.
- **Value objects and embedded types:** mapping composites, JSON columns and when normalization is required.
- **Inheritance and polymorphism:** single-table, concrete-table and joined strategies; query and schema costs.
- **Serialization boundary:** entities are not contracts; DTO/projection mapping, lazy-load triggers and field exposure.
- **Mapping to an existing schema:** database-first, naming mismatches and generated mappings that need review.

## Likely workflow

1. **Name the concrete ORM and version.** The pattern is shared; the defaults are not.
2. **Draw the aggregates and invariants.** Identify which objects change together and which must be consistent in one transaction.
3. **Choose the unit-of-work scope.** Request/job-scoped for most services; explicitly document any longer scope. No global/shared mutable context across threads or tasks.
4. **Map identity and relationships.** Decide keys, ownership, cascade and referential actions; prefer explicit join entities when the link carries data.
5. **Choose concurrency control.** Add a version column or lock for read-modify-write paths; define conflict behavior.
6. **Define serialization.** Map entities to DTOs/projections, exclude sensitive fields, and never rely on lazy loading during serialization.
7. **Verify.** Test create/update/delete, rollback, stale-read, detached access, concurrent update and soft-delete behavior against a disposable database.
8. **Report.** State the lifecycle contract and what the database enforces versus the ORM versus the application.

## Failure modes and safety

- Global or shared session/EntityManager across requests, threads or async tasks; cross-tenant and stale-state leakage.
- Session/context too short, so serialization or later domain logic hits detached objects.
- Session/context too long, so the identity map serves stale data and transactions stay open.
- `flush` treated as commit, or commit assumed to reset in-memory state consistently.
- Lost updates without version/lock protection.
- ORM cascade and database `ON DELETE` both active, deleting twice or bypassing expected hooks.
- Cascade remove configured on an aggregate that is too broad.
- Soft-deleted rows still satisfying unique constraints or reappearing in queries.
- Entities returned directly, leaking password hashes, internal flags or relationships.
- Lazy loading during serialization, causing N+1 or errors after context close.
- Many-to-many with an implicit join table that later needs attributes; a painful migration.
- Inheritance strategy chosen for code reuse rather than query/schema needs.
- Treating an ORM hook/callback as a guaranteed invariant; bulk operations may bypass it.
- Mapping generated from an existing database without reviewing naming, types and nullability.
- Assuming every ORM has the same lifecycle; Prisma and Drizzle expose far less object state than SQLAlchemy/TypeORM.

## Evaluation cases

- Activation positive: "Where should the unit of work start and end in a FastAPI/SQLAlchemy service?" — expects request-scoped session reasoning, commit/rollback/cleanup, serialization boundary and async caveats.
- Activation positive: "Two admins edit the same record and one overwrites the other" — expects optimistic concurrency, version columns, conflict handling and a test.
- Activation negative: "Write the TypeORM `@ManyToMany` decorators" — `typeorm-entities`.
- Activation negative: "This list endpoint does N+1" — `orm-patterns-querying`.
- Compatibility: a stack with multiple contexts (HTTP request + background worker + raw SQL job) — expects explicit boundaries rather than one global session.
- Failure/security: a shared SQLAlchemy session in a threaded server returns another user's object from the identity map — expects a concurrency/isolation finding and a per-request context design.
- Rubric: defines lifecycle and transaction scope, identity and concurrency, cascade/soft-delete consequences, and the serialization/authorization boundary with ORM-specific caveats.

## Related first-party skills

- `orm-patterns` — domain model and child routing.
- `orm-patterns-querying` — loading and N+1 consequences of mapping choices.
- `orm-patterns-migration` — turning mapping decisions into DDL.
- `database` — keys, constraints, referential actions, indexes and isolation.
- `database-transactions` — unit-of-work/transaction semantics and retries.
- `backend` — request/job lifecycle and where the context belongs.
- The concrete ORM family (`prisma`, `drizzle`, `typeorm`, `sqlalchemy`) and its mapping child for API detail.
- `typescript`/`python` — object state, async/threading boundaries and typing.
- `security` / `authentication-authorization` — field exposure and tenant isolation.

Do not load all four ORM families. Load the one in use; the domain child stays technology-neutral but concrete.

## External recommendations

None. Use the concrete ORM's official documentation for lifecycle/session behavior and pattern literature for the general model. No external skill is bundled.

## Reference topics

- `references/lifecycle.md` — states, identity map, flush/commit/rollback and context scope across ORMs.
- `references/relationships-and-cascade.md` — ownership, aggregates, referential actions and soft delete.
- `references/concurrency.md` — optimistic/pessimistic control, lost updates and conflict handling.
- `references/serialization.md` — DTO boundaries, field exposure and lazy-load avoidance.
- `references/sources.md` — official ORM pages, versions and verification dates.

## Sources and discovery targets

- Martin Fowler, *Patterns of Enterprise Application Architecture* — Unit of Work, Identity Map, Data Mapper, Active Record, Lazy Load.
- Official ORM documentation for the project: SQLAlchemy sessions/ORM, TypeORM entities/DataSource, Prisma Client, Drizzle schema/queries.
- The database provider's documentation — referential actions, isolation and locking.

Verify versions, dates and page paths at authoring time. Do not claim one ORM's lifecycle model is universal.

## Legacy knowledge to preserve

None specific; no ORM-pattern content existed in v1.2.0. Preserve portable transaction and data-integrity reasoning from `database`/`database-transactions`; do not copy framework conventions.

## Open questions

- How much of each ORM's lifecycle to tabulate without duplicating the ORM children.
- Whether soft delete should be its own future capability.
