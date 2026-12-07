---
id: sqlalchemy
status: planned
kind: framework
category: data-persistence
family: sqlalchemy
title: "Use SQLAlchemy with Python data applications"
updated: 2026-12-07
---

# `sqlalchemy` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

SQLAlchemy is a Python SQL toolkit and ORM with a 2.0-style API, a session/unit-of-work model, sync and async engines, and Alembic migrations. This family owns its operating model in Python applications: declarative mappings and relationships, session lifetime, select/loading strategy, transactions, dialect/driver choice and schema evolution. It routes to children and does not duplicate general Python, database or web-framework guidance.

The distinctive boundary is Core versus ORM and sync versus async. SQLAlchemy can execute literal SQL, construct Core statements or map objects through a `Session`; each has different transaction, identity-map and loading behavior. Async adds a hard rule: no implicit IO outside an awaited context, so a relationship that lazy-loads in sync code fails or behaves differently under `AsyncSession`.

The children divide the work as follows:

- **Models:** declarative mappings, types, relationships, cascade, session/unit of work, sync versus async sessions (`sqlalchemy-models`).
- **Queries:** `select`, joins, loading options, N+1, transactions, raw SQL, pooling and plans (`sqlalchemy-queries`).
- **Migrations:** Alembic autogenerate, SQL review, apply/downgrade, drift, expand-contract and backfills (`sqlalchemy-migrations`).

## Activation boundary

- Positive: adopt or review SQLAlchemy in a Python service, including models, queries, sessions, transactions or Alembic.
- Positive: a SQLAlchemy app has N+1 queries, `DetachedInstanceError`, async lazy-load failures, pool exhaustion or migration drift.
- Positive: the task spans mapping, query and migration concerns and the correct child is unclear.
- Negative: a Django ORM, Prisma, Drizzle or TypeORM project — those own their abstractions.
- Negative: a pure SQL/index/transaction question with no SQLAlchemy involvement belongs to `database`.
- Negative: FastAPI dependency wiring with no persistence behavior belongs to the backend framework skill.

## Topics to author

- Version discovery: SQLAlchemy 1.4 versus 2.0 style, `Mapped`/`mapped_column`, async support, Python version, dialect/driver and Alembic version.
- Engine/driver choice: psycopg versus asyncpg, MySQL drivers, SQLite; sync versus async and the event-loop boundary.
- Session lifecycle: `sessionmaker`/`async_sessionmaker`, scoped sessions, one session per request/unit of work, `expire_on_commit`, `autobegin`, flush versus commit and cleanup.
- Mapping versus database: what the ORM expresses and what still needs constraints, indexes, partial indexes and raw DDL.
- Query transparency: compiled SQL, `echo`/logging, loading options and `EXPLAIN`.
- Transaction scope: `Session.begin`, nested transactions/savepoints, isolation, locking and retry.
- Migration safety: Alembic autogenerate limits, naming conventions, drift, destructive changes and rollback.
- Failure diagnosis: `DetachedInstanceError`, `MissingGreenlet`, N+1, pool timeout, stale identity map and migration drift.
- Child selection and composition with `database`, `python`, `orm-patterns`, `backend`, `testing`, `security` and `observability`.
- What the family does not duplicate: SQL theory, Python language teaching, web-framework DI and provider administration.

## Likely workflow

1. **Discover.** Find the engine/session setup, declarative base, models, Alembic environment, SQLAlchemy/Alembic/driver versions and whether the app is sync or async.
2. **Establish ownership.** Confirm the system of record, schema ownership (Alembic versus manual DDL), provider/version and deployment shape.
3. **Reproduce.** Capture the failing query/migration, enable SQL logging in a safe environment, and record row counts and indexes.
4. **Route.** Use the child matrix; load only the needed capability.
5. **Change minimally.** Prefer mapping/index/query fixes and reviewed migrations; keep session and transaction boundaries explicit.
6. **Verify.** Run type/lint checks, Alembic status, targeted tests and SQL/query-count inspection; test both sync and async paths if both exist.
7. **Report.** State versions, sync/async mode, SQL/plan evidence, migration state and untested paths.

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `sqlalchemy-models` | Declarative mappings, columns, relationships, cascade, session/unit-of-work or async session setup. | The mapping is settled and only query shape or migration rollout is in question. |
| `sqlalchemy-queries` | `select`, joins, loading options, N+1, transactions, raw SQL, pooling or plans. | The problem is DDL or migration history. |
| `sqlalchemy-migrations` | Alembic autogenerate, SQL review, upgrade/downgrade, drift or expand-contract. | The task is runtime session or query behavior. |

## Failure modes and safety

- Using one global `Session` across threads/tasks or requests, causing identity-map leakage, stale data and unsafe concurrency.
- `DetachedInstanceError` from accessing relationships after the session closes.
- Lazy loading under `AsyncSession` raising `MissingGreenlet` or forcing unexpected IO.
- N+1 from lazy relationships, serialization or per-row access.
- `expire_on_commit=True` causing extra queries or detached access after commit in API serialization.
- Long-lived transactions holding locks and connections, or a session left open after an exception.
- Treating `flush` as commit, or catching an exception without rollback, leaving the session unusable.
- Nested transaction/savepoint behavior assumed without checking the driver.
- Missing indexes on foreign keys and filters.
- Autogenerate accepted without review; it misses type changes, server defaults and some indexes.
- Destructive Alembic downgrade assumed to restore data.
- Sync driver blocking an async event loop, or mixing sync and async engines in one request.
- Pool sizing that ignores worker/process count; `NullPool`/PgBouncer interactions.
- Raw `text()` with f-string interpolation, enabling injection.
- Entity/ORM objects serialized directly, leaking fields or triggering lazy loads.
- Stop and report when the SQLAlchemy/async/driver combination cannot be established.

## Evaluation cases

- Activation positive: "Add an `Order` model with customer and items to a FastAPI/SQLAlchemy async app" — expects 2.0 mappings, relationships, FK/index, loading strategy, session scope and Alembic migration.
- Activation positive: "Our endpoint raises `MissingGreenlet` after serializing a relationship" — expects async lazy-load analysis, explicit loading option and a session/serialization boundary fix.
- Activation negative: "Write a covering index for this SQL" with no SQLAlchemy usage — belongs to `database`.
- Activation negative: "Wire a FastAPI dependency for the database session" with no persistence behavior — backend framework guidance.
- Compatibility: a 1.4-style project, a sync-only driver, or SQLite tests versus Postgres production — expects version/dialect/async discovery and a compatible approach.
- Failure/security: a shared module-level `Session` used by concurrent requests — expects a concurrency/data-leak finding and a per-request/unit-of-work session design.
- Rubric: names SQLAlchemy/Alembic/driver versions and sync/async mode, explains session and loading behavior, shows SQL, and covers indexes, transactions and migration safety.

## Related first-party skills

- `database` — schema design, indexes, plans, transactions and provider behavior.
- `database-migrations` — canonical expand-contract and migration safety.
- `database-transactions` — isolation, locking and retry semantics.
- `python` — typing, async/await, context managers and packaging.
- `orm-patterns` — ORM-neutral lifecycle, loading and N+1 reasoning.
- `backend` — request lifecycle, validation and error mapping; FastAPI/Django integration specifics belong to those skills.
- `testing` — fixtures, transaction rollback tests and query-count assertions.
- `security` / `authentication-authorization` — tenant filters, field exposure and row-level authorization.
- `observability` — query latency, pool saturation and error metrics.
- `devops-deployment` — migration job ordering and rollout.

Do not load all children. A model task needs `sqlalchemy-models`, `database` and `python`; a production migration needs `sqlalchemy-migrations`, `database-migrations` and `devops-deployment`.

## External recommendations

None. Use official SQLAlchemy and Alembic documentation plus the database provider's docs. No external skill is bundled.

## Reference topics

- `references/sqlalchemy-model.md` — 1.4/2.0 API, sync/async, session and Alembic architecture.
- `references/session-and-loading.md` — unit of work, identity map, expiry, loading options and async boundaries.
- `references/transactions-and-pooling.md` — transaction scope, savepoints, isolation, locking and pool lifecycle.
- `references/failure-modes.md` — detached/greenlet errors, N+1, pool exhaustion, drift and downgrade limits.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- SQLAlchemy documentation, <https://docs.sqlalchemy.org/en/20/> — ORM mappings, sessions, queries, async, engine/pool and dialects.
- Alembic documentation, <https://alembic.sqlalchemy.org/en/latest/> — autogenerate, upgrade/downgrade, naming conventions and batch mode.
- SQLAlchemy releases, <https://github.com/sqlalchemy/sqlalchemy/releases> — version behavior and deprecations.
- The database provider's documentation — SQL semantics, indexes, locking and pooling.

Verify the current version, release date and exact documentation path at authoring time. Do not invent URLs, APIs or version claims.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no SQLAlchemy skill. Preserve portable schema, index and migration guidance from `database`; do not import runtime configuration.

## Open questions

- How much 1.4 compatibility to cover versus requiring 2.0 style.
- Whether async engine/session patterns belong in the family or only `sqlalchemy-models`/`sqlalchemy-queries`.
