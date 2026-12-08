---
name: laravel-data
description: "Use when a Laravel application's persistence layer needs work: shaping Eloquent models and relationships, adding query scopes, removing N+1 queries, writing safe migrations, placing transactions and locks, defining casts, or building factories and seeders. Discovers the installed Laravel, PHP and database versions first, keeps raw SQL behind a bound boundary, and verifies changes against a real database."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: capability
---

# Laravel data

## Purpose and activation

Own the path between a Laravel use case and its database: models, relationships, query scopes, migrations, transactions, casts, factories and seeders. The outcome is a small, explicit data change with correct query shape, a reversible schema step, one transaction owner, and evidence from a real database.

Activate when:

- a page or job issues the same query in a loop (N+1), or a list endpoint loads far more rows than it renders;
- a model, relationship, accessor or cast is being added, split or misbehaving;
- a migration must change a table that already holds production data;
- a multi-row write needs a transaction, a row lock or a unique constraint to be safe under retry;
- seeders or factories are needed for tests, and they must not drift from the schema;
- a raw SQL fragment exists and its place, bindings or escaping must be reviewed.

The task belongs here when the question is **how data is modeled, queried, migrated and committed**. It does not belong here when the question is routing or the container, authorization policy, background delivery, or generic database-engine theory.

Version anchor, verified 2026-12-08: Laravel 13.x is the current major (released 2026-03-17); it requires PHP 8.3 and supports PHP 8.3–8.5. PHP 8.2–8.6 were supported branches on php.net at that date. These are orientation points, not the project's versions; always read the installed set from `composer.lock` and the runtime.

## When not to use

| Concern | Use instead |
|---|---|
| Routes, controllers, middleware, service container, providers | `laravel-architecture` |
| Policies, gates, FormRequest authorization, mass-assignment policy | `laravel-security` |
| Jobs, events, mail, scheduling and queue retries | `laravel-background` |
| Blade, Inertia, asset builds or deployment | `laravel-frontend-deploy` |
| Broad Laravel structure or a first review of an unfamiliar app | `laravel` (family entry) |
| Isolation-level theory, lock modes, deadlock retry across engines | `database-transactions` |
| Schema design, normalization, keys and index selection in the abstract | `database`, `database-modeling`, `database-performance` |
| Shipping a live schema or data change with a rollout plan | `database-migrations` |
| PHP language, Composer or type-system mechanics | `php` (planned) |
| A live data incident or restore | `reliability` first, then return here |

## Project discovery

Record evidence; "a typical Laravel app" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Framework and runtime | `php artisan --version`, `php -v`, Laravel and PHP versions from `composer.lock`, PHP extensions (`pdo_*`, `mbstring`, `intl`) |
| Database | Connection driver and engine version from `config/database.php`, `.env` keys and the running server; read/write and replica settings |
| Models | `app/Models`, base model, `$fillable`/`$guarded`, `$casts`, `$with`, global scopes, observers, accessors |
| Relationships | Relation methods, eager-loading conventions, pivot tables, polymorphic types, missing inverse relations |
| Queries | Representative controller/job/action: what it loads, filters, orders and paginates; any `DB::raw`, `whereRaw`, `selectRaw` |
| Migrations | `database/migrations` ordering, applied state (`migrate:status`), engine-specific DDL, indexes, foreign keys, soft deletes |
| Transactions | Where `DB::transaction`, `lockForUpdate`, `sharedLock` or `beginTransaction` is used; which job/request owns them |
| Factories and seeders | `database/factories`, `database/seeders`, states, how tests create data, whether seeders are idempotent |
| Test harness | Database used by tests (`RefreshDatabase`, `DatabaseTransactions`), parallel testing, whether a disposable engine is available |
| Acceptance | The observable check: a failing test, a query-count assertion, a migration up/down on a copy, a lock-contention test |

If the engine, driver or migration state cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **Map one real data path.** Trace request or job → action → model/query → SQL → rows returned. Record the row counts and the query count.
2. **Fix the model boundary.** Keep Eloquent models in the app namespace, name relationships by meaning, define inverse relations, and keep query logic in scopes or dedicated query objects rather than controllers.
3. **Shape the query.** Select only needed columns, eager-load what is rendered, constrain eager loads, order deterministically and paginate with a bounded page size.
4. **Design the schema change.** Add the migration with the engine in mind; follow expand/contract for anything already deployed (see below).
5. **Place the transaction.** One use case owns one transaction; acquire the narrowest lock that protects the invariant; keep it short.
6. **Define casts and value objects.** Cast dates, enums, money and JSON deliberately; keep business invariants out of accessors that silently mutate.
7. **Build factories and seeders.** Factories express valid states; seeders are idempotent and environment-aware; never seed production with fake users.
8. **Verify against a real database.** Run migrations up/down on a copy, the targeted tests, a query-count assertion and the failure path. Report what ran and what did not.

### Query shape

| Symptom | Likely cause | First fix |
|---|---|---|
| One query per row | Lazy relation in a loop | `with()` on the parent query; constrain with a closure |
| Huge payload | Loading all columns and relations | `select()` a projection, `withOnly()`, paginate |
| Duplicate parents | `has`/`whereHas` or a join multiplies rows | `withCount`, `distinct`, or a subquery |
| Slow list | Missing index for filter + sort | Add a composite index matching the predicate order |
| Memory blow-up | `get()` over a large table | `chunkById`, `lazyById`, `cursor` for read-only streaming |
| Hidden N+1 | Accessor touches another model | Move to an eager-loaded value or a computed column |

Enable strict-mode checks in local and test environments where the installed version supports them (`Model::preventLazyLoading`, `preventSilentlyDiscardingAttributes`, `preventAccessingMissingAttributes`) so an N+1 or a dropped attribute fails loudly instead of in production.

### Migration safety

| Change | Safe pattern |
|---|---|
| Add a non-null column | Add nullable or with a default, backfill in batches, then tighten |
| Rename a column | Add the new column, dual-write, backfill, switch reads, drop the old one |
| Drop a column | Deploy code that no longer reads it first, then drop |
| Add an index | Check engine support for online/DDL behavior; measure on a production-sized copy |
| Change a type | New column plus backfill is safer than in-place alteration on large tables |
| Add a foreign key | Clean orphans first, or the migration fails on real data |

A migration that has run anywhere is immutable: fix forward with a new migration. Never edit an applied migration to "make it work". Wrap multi-statement migrations in a transaction only where the engine supports transactional DDL, and test `down()` on a disposable database before shipping.

## Correctness, security and performance

- **One transaction owner.** A request or job opens the transaction; repositories and model methods accept the ambient connection rather than opening their own.
- **Lock what the invariant needs.** `lockForUpdate` before a read-modify-write, a unique constraint as the real guard, and a retry on deadlock or serialization failure. A lock held across an HTTP call is an outage waiting to happen.
- **Mass assignment stays explicit.** Use `$fillable` for user-settable fields and `$request->validated()`, never `$request->all()`. Privilege fields (`is_admin`, `tenant_id`, `status`) are server-owned. Policy belongs to `laravel-security`.
- **Tenant and owner predicates live in the query.** Scope by tenant at the data layer as defense in depth, and still authorize at the resource.
- **Casts are contracts.** An enum cast, `datetime`, `decimal` or `encrypted` cast changes comparison and serialization; test round-trips, especially decimals and time zones.
- **Raw SQL is a boundary.** Every `whereRaw`/`selectRaw`/`DB::raw` uses bindings, allow-listed identifiers and a comment explaining why the builder is insufficient. Never interpolate request input.
- **Indexes follow access patterns.** Add the index for the exact filter + sort + join used, then re-measure. Unused indexes cost writes and storage.
- **Seeding is not deployment.** Guard destructive seeders by environment; prefer idempotent `updateOrCreate`/`firstOrCreate` and never seed credentials into a real environment.
- **Version-dependent advice.** Eloquent APIs, cast syntax, migration features and supported engines change between Laravel majors. Name the installed version and verify the method before presenting it as available.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| N+1 query | Query log or count rises with row count | Eager-load, constrain, add a query-count test |
| Unbounded query | Memory or latency grows with table size | Project columns, paginate, `chunkById` |
| Missing index | Slow list endpoint, full scan in the plan | Add a matching composite index and re-measure |
| Mass-assignment leak | A request key appears as a persisted column | Restrict `$fillable`, use validated data, add a regression test |
| Unsafe migration | Long lock, failed backfill, broken `down()` | Expand/contract, batched backfill, rehearse on a copy |
| Partial write | Parent saved, child failed | One transaction with an explicit boundary and a failure test |
| Lost update | Two requests overwrite each other | Row lock or optimistic version column plus a retry |
| Deadlock storm | Intermittent deadlock errors under load | Consistent lock order, shorter transactions, bounded retry |
| Seeder drift | Seeded rows violate a new constraint | Derive seeders from factories and the current schema; run them in CI |
| Silent cast failure | Attribute stored or returned as the wrong type | Assert the cast round-trip; check the column type matches |

Recovery: stop the failing path, protect the database (reduce concurrency, disable the job), preserve the query log and migration state, then fix the boundary. Never "fix" a data bug by widening a column or catching the exception. If the engine version or migration state is unknown, report `blocked` and name the missing fact.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
php artisan --version
php artisan migrate:status
php artisan migrate --pretend        # inspect generated SQL, do not execute on production
php artisan test --filter=Invoice    # the targeted test suite
php artisan tinker                  # optional: inspect a query with ->toSql() and bindings
```

Add task-specific evidence:

- a query-count assertion for a list endpoint before and after eager loading;
- the migration `up` and `down` run on a disposable copy, with timing on a production-sized sample;
- a two-connection test showing the lock prevents a lost update, and a retry test for a deadlock;
- a factory/seed run against a fresh schema that leaves the database valid;
- an `EXPLAIN` of the slow query before and after an index change, in the same environment.

Complete when the model and relationship shape is recorded, one data path is traced, the migration is reversible on a copy, one transaction owns each multi-write use case, raw SQL uses bindings, and a real-database test exercises the changed path. Never claim an unrun check passed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

| Skill | Load when | Boundary |
|---|---|---|
| `laravel` | The task is broad or the app is unfamiliar | Family entry point |
| `laravel-architecture` | Routing, controllers, providers or container binding is involved | Application structure |
| `laravel-security` | Ownership, policies, validation or mass-assignment policy is the question | Authorization and input boundary |
| `laravel-background` | A job, event or scheduler consumes or produces the data | Delivery semantics |
| `laravel-frontend-deploy` | The data change ships with a Blade/Inertia change or a deploy | Delivery and release |
| `database` | Engine, schema or persistence approach is still open | Family entry point |
| `database-migrations` | A live schema or data change must ship | Rollout and rollback procedure |
| `database-transactions` | Isolation, lock modes or deadlock policy dominate | Transaction theory |
| `database-performance` | A measured slow query needs plan analysis | Index and plan depth |
| `backend-data-access` | Repository/unit-of-work boundaries and connection lifecycle matter | Cross-framework seam |
| `testing` | The test harness or fixtures are missing | Test strategy |
| `php` (planned) | Language, Composer or type-system behavior is the question | Record the gap |

## External recommendations

None. No entry in the external recommendation catalog applies to Laravel data work; this skill uses official Laravel, PHP and database documentation plus first-party guidance. Nothing is installed, copied or bundled.

## Sources

- Laravel 13.x documentation, *Eloquent*, *Database*, *Migrations*, *Queries*, *Factories* and *Seeding* (docs selector 13.x) — https://laravel.com/docs/eloquent, https://laravel.com/docs/migrations, https://laravel.com/docs/queries — accessed 2026-12-08.
- Laravel, *Release Notes* (13.x support policy and PHP 8.3–8.5 range) — https://laravel.com/docs/releases — accessed 2026-12-08.
- PHP, *Supported Versions* (8.2–8.6 branches on 2026-12-08) — https://www.php.net/supported-versions.php — accessed 2026-12-08.
- The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Eloquent and relationships](references/eloquent-and-relationships.md) | Modeling, relationship types, scopes, casts, accessors and serialization |
| [Migrations and schema](references/migrations-and-schema.md) | Writing a migration, expand/contract, indexes, foreign keys and rollback |
| [Transactions and locking](references/transactions-and-locking.md) | Placing a transaction, choosing a lock, handling deadlocks and idempotency |
| [Query performance](references/query-performance.md) | Diagnosing N+1, unbounded loads, missing indexes and large-table iteration |
| [Sources](references/sources.md) | Confirming a version, default or URL behind a claim |
