---
id: orm-patterns
status: planned
kind: domain
category: data-persistence
family: orm-patterns
title: "Use ORMs without hiding database behavior"
updated: 2026-12-07
---

# `orm-patterns` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

This is the ORM-neutral domain: how object/relational mapping, unit of work, identity, loading strategy, transaction boundaries and schema evolution behave across Prisma, Drizzle, TypeORM and SQLAlchemy. It owns the reasoning that survives an ORM swap and the questions to ask before trusting generated SQL.

It is not a fifth ORM. It must not restate any single tool's API as universal. Its value is a comparison model: the same pattern has different defaults, failure modes and escape hatches in each framework, and a good answer names the concrete ORM and version before applying the pattern.

The children divide the work as follows:

- **Mapping:** entity identity, lifecycle, relationships, unit of work and concurrency (`orm-patterns-mapping`).
- **Querying:** N+1, eager versus lazy loading, batching, projections, transaction scope and generated SQL (`orm-patterns-querying`).
- **Migration:** tooling categories, generated DDL review, drift, compatibility and expand-contract (`orm-patterns-migration`).

## Activation boundary

- Positive: an architectural question about entity lifecycle, unit of work, eager/lazy loading, N+1, transaction scope or generated SQL that is not tied to one ORM.
- Positive: compare ORM approaches or decide whether the ORM is hiding a database problem.
- Positive: a team is choosing an ORM and needs criteria beyond syntax.
- Negative: the project uses one ORM and the task is its concrete API — load that family's child instead (`prisma-queries`, `typeorm-entities`, `sqlalchemy-models`, `drizzle-schema`).
- Negative: raw SQL/index/transaction questions with no ORM layer — `database`.
- Negative: framework-specific data fetching (Next.js server components, FastAPI dependencies) — the framework plus the relevant ORM child.

## Topics to author

- **Object/relational impedance:** tables versus objects, identity versus value, null semantics, inheritance and collections.
- **Entity lifecycle:** transient/new, persistent/managed, dirty, removed and detached states; which ORMs expose them and which hide them.
- **Unit of work and identity map:** change tracking, flush/commit, ordering of inserts/updates/deletes, and why a session/context boundary matters.
- **Loading strategy:** lazy, eager, explicit, batch (`selectin`/`include`/`relations`/`with`), join versus separate query, and the N+1 tradeoff.
- **Transaction boundaries:** per-request unit of work versus per-operation; where the boundary should sit relative to HTTP, background jobs and domain services.
- **Query transparency:** generated SQL, parameter binding, query counts, plans and the escape hatch to raw SQL.
- **Schema ownership:** code-first versus database-first, migrations as the source of change, and drift.
- **Concurrency:** optimistic versions, pessimistic locks, lost updates and retry.
- **Serialization boundaries:** entities are not API contracts; DTOs, field exposure and lazy-load triggers.
- **Performance:** over-fetching, cartesian joins, offset pagination, bulk operations, streaming and caching interaction.
- **Comparison matrix:** how the above appear in Prisma, Drizzle, TypeORM and SQLAlchemy, with version caveats.
- **Decision criteria:** team skill, SQL transparency, migration model, type safety, async support, ecosystem, operational fit.

## Likely workflow

1. **Name the concrete stack.** ORM, version, language, database and framework. Do not give pattern advice without them.
2. **Locate the symptom.** Is it mapping/lifecycle, query/loading, transaction scope, migration, or database/index behavior? Route to the child.
3. **Make behavior visible.** Capture generated SQL, query counts, transaction boundaries and object state before proposing a change.
4. **Choose the pattern.** Prefer explicit loading and explicit transaction scope; treat lazy loading as a convenience with a cost, not a default architecture.
5. **Check the ORM's defaults.** Eager/lazy defaults, cascade, `synchronize`/`db push`, `expire_on_commit`, relation load strategy and flush timing differ; verify the actual version.
6. **Verify at realistic scale.** Query count and plan at representative row counts, not just a passing test.
7. **Record the boundary.** State what the ORM owns, what the database owns, and what the application must enforce (authorization, tenant filters, invariants).

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `orm-patterns-mapping` | Entity identity/lifecycle, unit of work, relationships, cascade or concurrency mapping. | The mapping is fine and the issue is query shape or migration. |
| `orm-patterns-querying` | N+1, eager/lazy loading, batching, projections, transaction scope or generated SQL review. | The problem is schema evolution or entity state. |
| `orm-patterns-migration` | Migration tooling, generated DDL review, drift, compatibility or expand-contract. | The task is runtime behavior of an already-migrated schema. |

## Failure modes and safety

- Treating the ORM as the architecture; domain invariants end up nowhere or in callbacks that do not always run.
- Lazy loading as a default: N+1, detached-object errors and IO during serialization.
- Eager loading everything: cartesian products, duplicate rows, huge payloads.
- A unit of work that spans a request but leaks into background tasks, or one that is per-call and breaks invariants.
- Transactions opened inside loops or repositories, so a multi-step operation is only partly atomic.
- Lost updates without version columns or locks.
- Entities serialized directly, leaking secrets or triggering lazy loads.
- Blind trust in autogenerated migrations or `synchronize`/`db push`.
- Missing indexes hidden by small test datasets.
- Mixing ORM and raw SQL with different transaction/session contexts.
- Cross-ORM advice that assumes one tool's default (for example assuming all ORMs lazy-load or all support interactive transactions).
- Treating `flush` as commit, or assuming a rollback restores in-memory state.
- No tenant/authorization filter because "the ORM handles it"; it does not.

## Evaluation cases

- Activation positive: "Should our service use one unit of work per request or per repository call?" — expects transaction/identity-map reasoning, framework boundaries and concrete ORM implications.
- Activation positive: "Compare Prisma, Drizzle, TypeORM and SQLAlchemy for a new TypeScript/Python team" — expects criteria-based comparison, migration/loading/type-safety tradeoffs and no universal winner.
- Activation negative: "Write the Prisma `include` for posts and authors" — `prisma-queries`.
- Activation negative: "Add an index and check the plan" with no ORM concern — `database`.
- Compatibility: a mixed stack (TypeORM + raw SQL, SQLAlchemy sync + async, Prisma + PgBouncer) — expects explicit boundaries and version/tool-specific caveats.
- Failure/security: an entity with a password hash is returned from every endpoint — expects a serialization/DTO finding and field-exposure remediation, not only an ORM setting.
- Rubric: names the concrete ORM/version, distinguishes pattern from API, makes query/transaction behavior visible, and states database versus ORM versus application ownership.

## Related first-party skills

- `database` — the canonical home for schema, indexes, plans, isolation, backup and provider behavior.
- `database-transactions` — transaction, isolation, deadlock and retry semantics.
- `database-migrations` — migration safety and expand-contract.
- `backend` — request/job lifecycle, validation, error mapping and unit-of-work placement.
- `prisma`, `drizzle`, `typeorm`, `sqlalchemy` — concrete families; load the one in use for implementation detail.
- `typescript`, `python` — language-level typing and async boundaries.
- `testing` — query-count, fixture and concurrency tests.
- `security` / `authentication-authorization` — field exposure, tenant filters and row-level authorization.
- `observability` — query latency, N+1 detection and pool metrics.

Do not load all four ORM families. The domain plus the one concrete family (and only the needed child) is the normal composition.

## External recommendations

None. Use the official documentation of the ORM in use and the database. Pattern literature such as Martin Fowler's *Patterns of Enterprise Application Architecture* catalog may be cited as background, not as a bundled skill.

## Reference topics

- `references/pattern-model.md` — identity, lifecycle, unit of work, loading and transaction boundaries.
- `references/orm-comparison.md` — how Prisma, Drizzle, TypeORM and SQLAlchemy express each pattern, with version caveats.
- `references/diagnostics.md` — query counts, generated SQL, object state and transaction tracing.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Martin Fowler, *Patterns of Enterprise Application Architecture* catalog, <https://martinfowler.com/eaaCatalog/> — Unit of Work, Identity Map, Lazy Load, Data Mapper, Active Record.
- Official ORM documentation for the project in use: Prisma, Drizzle, TypeORM and SQLAlchemy.
- The database provider's documentation — indexes, plans, isolation and locking.
- Use The Index, Luke, <https://use-the-index-luke.com/> — index and plan background.

Verify versions, dates and page paths at authoring time. Do not present a pattern as an ORM guarantee without checking that ORM's documentation.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no ORM-pattern skill. Preserve portable transaction, migration and performance reasoning from `database`; do not import framework-specific conventions.

## Open questions

- Whether the comparison matrix should be a reference table or a decision guide with worked stacks.
- How to keep cross-ORM guidance from becoming a lowest-common-denominator restatement.
