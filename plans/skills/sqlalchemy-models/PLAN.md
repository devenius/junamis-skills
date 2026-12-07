---
id: sqlalchemy-models
status: planned
kind: capability
category: data-persistence
family: sqlalchemy
title: "Use SQLAlchemy with Python data applications: mappings, relationships, sessions and unit of work"
updated: 2026-12-07
---

# `sqlalchemy-models` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own SQLAlchemy declarative mapping and the session/unit-of-work model: `DeclarativeBase`, `Mapped`/`mapped_column`, types, keys, relationships and cascade, constraint naming, session configuration, identity map, flush/commit/expire, and sync versus async sessions. This capability decides how Python objects map to tables and how long they live inside a session.

The distinctive responsibility is the **session lifetime contract**. Object state (new, persistent, dirty, deleted, detached) and relationship access depend on it. Most SQLAlchemy production failures are not mapping syntax errors; they are sessions that are too long, too short, shared across requests, or used lazily after they close.

## Activation boundary

- Positive: define or change declarative models, columns, keys, relationships, cascade, mixins or constraint naming.
- Positive: set up `sessionmaker`/`async_sessionmaker`, request-scoped sessions, `expire_on_commit`, or test fixtures.
- Positive: debug `DetachedInstanceError`, stale identity-map data, unexpected flushes or relationship state.
- Positive: choose eager/explicit loading at the mapping level (`lazy=`) versus at the query site.
- Negative: the mapping is settled and a specific query is slow — `sqlalchemy-queries`.
- Negative: Alembic generation/apply — `sqlalchemy-migrations`.
- Negative: Pydantic schema and response serialization design with no session behavior — backend/validation guidance.

## Topics to author

- **Declarative mapping:** `DeclarativeBase`, `Mapped[T]`, `mapped_column`, `__tablename__`, `__table_args__`, schema qualification and mixins.
- **Types:** `String`/`Text`, `Integer`/`BigInteger`, `Numeric`, `Boolean`, `DateTime(timezone=True)`, `Date`, `JSON`/`JSONB`, `UUID`, `Enum`, `LargeBinary`, `TypeDecorator`, and dialect-specific types.
- **Keys and constraints:** primary keys, composite keys, `ForeignKey`, `UniqueConstraint`, `CheckConstraint`, `Index`, partial/expression indexes, and constraint naming conventions for Alembic.
- **Relationships:** `relationship`, `back_populates`, `foreign_keys`, secondary tables, `uselist`, `lazy` strategies (`select`, `selectin`, `joined`, `subquery`, `raise`, `noload`, `dynamic`), `cascade`, `passive_deletes`, `single_parent` and self-referential relationships.
- **Lifecycle and unit of work:** session identity map, `add`/`add_all`, `flush`, `commit`, `rollback`, `expire_on_commit`, `autoflush`, `autobegin`, `begin_nested`, `merge`, `refresh` and object states.
- **Session scope:** request/task-scoped session, `scoped_session` caveats, one session per unit of work, cleanup on exception, and test transaction rollback.
- **Sync versus async:** `Session` versus `AsyncSession`, `async_sessionmaker`, `await session.execute`, no implicit IO, `greenlet_spawn` implications and the rule that lazy loading cannot happen outside an awaited context.
- **Concurrency:** optimistic locking with a version column, pessimistic `with_for_update`, isolation, and why a session is not thread/task-safe.
- **Serialization boundary:** ORM objects versus Pydantic/DTOs, field exposure, circular relationships and triggering lazy loads during serialization.
- **Soft delete/audit columns:** mapping conventions, default filters and index consequences.
- **Migrations coupling:** naming conventions, server defaults and type choices that autogenerate can/cannot detect.

## Likely workflow

1. **Discover.** Record SQLAlchemy/Alembic/driver versions, sync or async, engine/session setup, declarative base, naming convention and existing `lazy`/cascade choices.
2. **Extract invariants.** Identity, required fields, uniqueness (including tenant scope), cardinality, deletion behavior, concurrency and fields that must not be serialized.
3. **Map types precisely.** Match precision, timezone, nullability and JSON/enum semantics; use `TypeDecorator` only with a clear contract.
4. **Declare relationships and ownership.** Choose `back_populates`, FK direction, cascade and `passive_deletes` deliberately; avoid implicit many-to-many when the join row carries data.
5. **Define session scope.** One session per request/unit of work, explicit commit/rollback, `expire_on_commit` chosen for the serialization strategy, and cleanup on every path.
6. **Choose loading at the right layer.** Default lazy behavior is a trap in async and serialization; set `lazy="raise"` or explicit query options where accidental IO is unacceptable.
7. **Verify.** Create/update/delete, cascade, soft delete, rollback, detached access and async loading against a disposable database; inspect DDL/Alembic diff.
8. **Report.** State the session contract, mapping choices, loading consequences, DDL implications and serialization boundary.

## Failure modes and safety

- A module-level/global `Session` shared across threads, tasks or requests; identity-map leakage and race conditions.
- Session closed before response serialization, causing `DetachedInstanceError` or missing attributes.
- Lazy relationships under `AsyncSession` raising `MissingGreenlet`; implicit IO is not allowed.
- `expire_on_commit=True` plus serialization after commit, causing extra queries or detached errors.
- Cascade delete removing an aggregate the domain did not intend; `passive_deletes` mismatch leaving orphans.
- Missing `back_populates`/FK direction, producing ambiguous joins or duplicate relationship state.
- No constraint naming convention, so Alembic cannot reliably alter/drop constraints across databases.
- Money stored as `Float`, or timezone-naive `DateTime` used for instants.
- Mutable JSON/dict columns modified in place without `MutableDict`/reassignment, so changes are not detected.
- `autoflush` causing unexpected writes or constraint errors mid-query.
- Catching an exception without rollback, leaving the session in a failed state.
- Sync engine used inside an async request, blocking the event loop.
- ORM entities returned directly, leaking password hashes or triggering lazy loads.
- `lazy="dynamic"` assumed to be async-friendly or efficient in all contexts.
- Treating `flush` as durable commit or assuming `begin_nested` is independent on every driver.
- Missing tenant filters; the ORM does not enforce authorization.

## Evaluation cases

- Activation positive: "Model customers, orders and order items in SQLAlchemy 2.0 with async sessions" — expects `Mapped`/`mapped_column`, relationships/back_populates, cascade, FK indexes, `async_sessionmaker` and an explicit loading strategy.
- Activation positive: "We get `DetachedInstanceError` when returning an order with items" — expects session-lifetime analysis, eager/explicit loading, DTO serialization and a cleanup contract.
- Activation negative: "This `select` with lazy relationships is slow" — `sqlalchemy-queries` if the mapping need not change.
- Activation negative: "Autogenerate the Alembic revision" — `sqlalchemy-migrations`.
- Compatibility: SQLAlchemy 1.4-style `Query`/`declarative_base`, a sync-only driver, or SQLite tests versus Postgres production — expects version/dialect/async discovery and compatible mappings.
- Failure/security: a `password_hash` mapped column is serialized by default — expects a field-exposure finding, DTO/`load_only` fix and a check for lazy-load leakage.
- Rubric: maps invariants to concrete SQLAlchemy 2.0 constructs, defines session scope and loading, covers cascade/naming/indexes, and verifies DDL and serialization.

## Related first-party skills

- `sqlalchemy` — family context, versions, sync/async and child routing.
- `sqlalchemy-queries` — how relationships are loaded and which indexes serve them.
- `sqlalchemy-migrations` — turning mapping edits into reviewed Alembic revisions.
- `database` — normalization, keys, constraints, index design and dialect semantics.
- `python` — typing, async/await, context managers and dataclasses.
- `orm-patterns-mapping` — identity, lifecycle and relationship ownership independent of SQLAlchemy.
- `backend-validation` — Pydantic/DTO serialization and input validation.
- `security` / `authentication-authorization` — field exposure and tenant isolation.

Do not load all siblings. A mapping task needs this capability, `database` and `python`; add `sqlalchemy-migrations` when the change will be applied.

## External recommendations

None. Use official SQLAlchemy ORM mapping/session documentation and the database provider's type documentation.

## Reference topics

- `references/mapping.md` — 2.0 declarative constructs, types, constraints and naming conventions.
- `references/relationships-and-cascade.md` — direction, back_populates, secondary tables, cascade and passive deletes.
- `references/session-and-unit-of-work.md` — identity map, lifecycle, commit/flush/expire, scope and async rules.
- `references/serialization-and-soft-delete.md` — DTO boundaries, field exposure and soft-delete conventions.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- SQLAlchemy ORM mapping documentation, <https://docs.sqlalchemy.org/en/20/orm/> — declarative mapping, relationships, cascade, sessions and async ORM.
- SQLAlchemy core/type documentation — column types, constraints, indexes and dialects.
- SQLAlchemy releases, <https://github.com/sqlalchemy/sqlalchemy/releases> — version behavior and deprecations.
- Alembic documentation for naming conventions — <https://alembic.sqlalchemy.org/en/latest/>.

Verify version, release date and exact page path at authoring time. Do not invent APIs or version claims.

## Legacy knowledge to preserve

None specific; no SQLAlchemy content existed in v1.2.0. Preserve general mapping and lifecycle reasoning from `orm-patterns-mapping`/`database`; do not copy provider setup.

## Open questions

- How prescriptive to be about `expire_on_commit` versus leaving it to the serialization pattern.
- Whether `lazy="dynamic"` guidance belongs here or only in `sqlalchemy-queries`.
