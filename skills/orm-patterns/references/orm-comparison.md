# ORM comparison

How the same patterns surface in four common ORMs, at the versions checked on
2026-12-08. APIs change between major lines; treat this as a map of the shape,
then confirm details in the installed version's documentation.

| Concern | SQLAlchemy | TypeORM | Prisma | Drizzle |
|---|---|---|---|---|
| Style | Data mapper | Data mapper and active record | Typed query layer over a schema | SQL-first query builder |
| Object state | Full lifecycle, identity map, dirty tracking | Entity manager, identity map, lazy relations | Minimal; rows and typed results | Minimal; plain objects |
| Unit of work | `Session` flush/commit | `EntityManager` / repository | Per-call; explicit `$transaction`/`db.transaction` | Per-call; explicit `db.transaction` |
| Loading | `lazy='select'` by default; `joinedload`, `selectinload`, `subqueryload` | `relations` in find options, query builder joins, eager/lazy flags | `include`/`select`, relation callbacks | `with` in relational queries, explicit joins |
| Migrations | Alembic | TypeORM migrations, `synchronize` | Prisma Migrate, `db push` | Drizzle Kit (`generate`, `migrate`, `push`) |
| Version anchor | 2.1.10 (2.0.59 maintenance) | 1.1.4 | 7.10.1 stable; 8 RC | 0.45.x stable; 1.0 RC; drizzle-kit 0.31.11 |

## SQLAlchemy

- The `Session` is the unit of work and identity map. It is not thread-safe and
  not safe to share across asyncio tasks; use one per request/task.
- Relationships lazy-load by default (`lazy='select'`). Use `selectinload` for
  collections, `joinedload` for many-to-one with `Result.unique()`, and
  `raiseload` to catch accidental lazy access.
- `expire_on_commit=True` is the default, so objects reload after commit.
- In async code, lazy loading is not available in the same way; a missing eager
  load raises rather than silently doing IO. Plan loading up front.

## TypeORM

- Supports both data-mapper (`EntityManager`, repositories) and active-record
  styles. Pick one per codebase and keep it consistent.
- `synchronize: true` fits local development only; it diffs and alters the live
  schema without a reviewed migration. Production uses migrations.
- Relations can be eager, lazy (promise-based) or explicit. Lazy relations
  return promises and are a frequent source of N+1 and detached errors.
- Version caveat: the 0.3 to 1.x line changed APIs and defaults. Read the
  release notes for the installed line.

## Prisma

- The schema/contract is the source of truth. Generated client types follow it.
- There is no long-lived mutable entity graph in the classic sense; each call is
  a query. Transactions are explicit interactive or batch calls.
- Nested writes and `include` are convenient but can hide the number of
  statements. Log queries and inspect them.
- Version caveat: 7.x uses `@prisma/client` and `$transaction`; the 8 release
  candidate restructures packages and query APIs (`db.transaction`, per-database
  libraries). Do not mix 7 and 8 syntax. The docs now default to 8 with 7 at
  `/orm/v7`.

## Drizzle

- Closest to SQL: you write explicit selects, joins and filters, so query
  shape is usually visible.
- Relational queries (`db.query...with`) add convenience; they are a second API
  over the same SQL, not a unit of work.
- No identity map; plain objects come back. Transactions use the driver's
  `db.transaction`.
- Version caveat: 0.45 uses `relations()`; the 1.0 release candidate moved to
  `defineRelations()` and changed other APIs. Pin and read the matching docs.

## Cross-ORM rules that survive a swap

1. A session/context is per request or job, never global.
2. Loading is explicit at the boundary that knows the use case.
3. Transactions wrap one invariant and exclude network calls.
4. Concurrency control is explicit for read-modify-write.
5. Generated SQL and query counts are inspected, not assumed.
6. The database enforces what must always be true.
