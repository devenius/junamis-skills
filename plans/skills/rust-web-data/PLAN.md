---
id: rust-web-data
status: planned
kind: capability
category: backend
family: rust-web
title: "SQLx or Diesel, pools, transactions and migrations"
updated: 2026-12-07
---

# `rust-web-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This capability owns the persistence layer of a Rust web service: choosing or following SQLx versus Diesel, configuring the connection pool, scoping transactions and executors, running migrations, and mapping database errors into the service's error types. It excludes Axum/Actix extractors and HTTP response mapping (`rust-web-api`), async runtime/cancellation semantics (`rust-async`), language ownership and trait design (`rust-language`), deployment and observability (`rust-web-operations`), and dialect-level query authoring (`sql-queries`). The observable outcome is a repository layer that never exhausts the pool, holds a transaction only for the intended unit of work, applies migrations reproducibly, and returns typed errors instead of panicking.

Technology anchors to verify against the installed version: SQLx or Diesel versions/features; `PgPool`/`MySqlPool` and `connect`/`acquire` timeouts; `sqlx::Transaction` and `&mut` executors; compile-time `query!` checks; `sqlx migrate`; Diesel `Connection`/`r2d2`; migrations; `ON CONFLICT`/`RETURNING`; error conversion.

## Activation boundary

- Positive: "Our Axum handler checks out a Postgres connection and then awaits a payment API; under load we see pool timeouts." — inspect pool size, acquisition scope and transaction lifetime before changing the handler.
- Positive: "Add a SQLx migration and repository method that inserts an order idempotently and returns the existing row on conflict." — verify the SQLx feature set and migration state, then implement the repository and a database-backed test.
- Adjacent negative: "Our extractor rejects a JSON body with a confusing 422." — route to `rust-web-api`; this is request extraction, not persistence.
- Non-activation: "Our Tokio task is cancelled halfway through a write." — use `rust-async` for cancellation semantics, then return here only if the transaction boundary must change.

## Topics to author

- Driver choice: SQLx compile-time checked queries versus Diesel's schema/type DSL, and what the existing `Cargo.toml` features reveal.
- Pool configuration: `max_connections`, `min_connections`, `acquire_timeout`, `idle_timeout`, `max_lifetime`, and database-side connection limits.
- Transaction scope: `pool.begin()`, commit/rollback on drop, nested transactions/savepoints, and keeping network calls outside the transaction.
- Executor mechanics: `&Pool` versus `&mut Connection`/`&mut Transaction`, `acquire` guards, and avoiding holding a connection across unrelated awaits.
- Migrations: `sqlx migrate add/run/revert`, migration ordering, checksums, and the difference between schema and data migrations.
- Idempotent writes: unique constraints, `ON CONFLICT ... DO NOTHING/UPDATE`, `RETURNING`, and optimistic version checks.
- Error mapping: `sqlx::Error`/Diesel `result::Error`, unique/foreign-key/timeout classification, and conversion into `IntoResponse` at the API boundary.
- Test strategy: `#[sqlx::test]` or a disposable database, migration setup, transaction rollback per test, and concurrent write tests.
- Safety checks: statement timeouts, read-only production inspection, and avoiding `format!`-built SQL.

## Likely workflow

1. **Identify the data stack.** Read `Cargo.toml` features, `.env`/configuration keys, `DATABASE_URL`, migration directory and pool construction; record SQLx/Diesel and database versions.
2. **Trace one unit of work.** Follow handler → repository → pool acquisition → query/transaction; note where the connection is held and whether any await to an external service occurs inside it.
3. **Set the boundary.** Decide the transaction span from the invariant, size the pool from measured concurrency and database limits, and add acquisition/statement timeouts before tuning queries.
4. **Implement the repository change.** Use the existing executor style, parameterized SQL or Diesel DSL, explicit conflict handling, and map errors into the project's error type.
5. **Create and rehearse the migration.** Generate it, inspect the up/down SQL, run it on a disposable database, and verify a re-run/revert path; never test destructive migrations on shared data.
6. **Test concurrency and failure.** Run duplicate-insert, conflicting-update, cancelled-request and pool-exhaustion cases; capture query counts, errors and pool wait evidence.
7. **Report.** State the driver/version, pool settings, transaction boundary, migration result, test commands and any database-level risk.

## Failure modes and safety

- **Pool exhaustion** — connections are held across slow external calls or leaked on error paths. Detect with pool acquire-wait metrics and a concurrent test; recover by narrowing acquisition scope, adding timeouts and ensuring guards drop.
- **Lost update** — two transactions read then overwrite the same row. Detect with a concurrent update test and version/row-count assertions; recover with `SELECT ... FOR UPDATE`, conditional update or a version column and a bounded retry.
- **Blocking inside async** — a synchronous Diesel call runs on a Tokio worker, stalling unrelated tasks. Detect with runtime latency and thread samples; recover with `spawn_blocking` or an async driver, and keep the connection owner explicit.
- **Migration drift** — the applied schema differs from the migration files or an out-of-order migration was introduced. Detect with `sqlx migrate info` or the Diesel migration status; recover by reconciling in a disposable environment, never by editing applied migrations.
- **SQL injection via dynamic SQL** — identifiers or values are interpolated with `format!`. Detect with a code search and a malicious-input test; recover with bind parameters and a whitelist for identifiers.
- **Destructive boundary** — `DROP`, backfills or production migrations can lose data. Require a backup/restore point, an expand/contract plan and explicit approval; run only against a disposable database during development.

## Evaluation cases

- **Positive:** "Add an idempotent order insert in SQLx and return the existing order on duplicate `(tenant_id, external_id)`." Expected evidence: feature/migration inspection, a unique constraint, `ON CONFLICT`/`RETURNING` behavior, a database-backed duplicate test, and pool settings.
- **Adjacent negative:** "Our Axum handler maps a database error to a 500 with the SQL text." Expected evidence: the response routes response mapping to `rust-web-api` and error classification to this capability, without changing extraction code.
- **Compatibility:** a project on an older SQLx/Diesel release without the proposed macro/feature or with a different migration CLI. Expected evidence: the lockfile version is established, the unavailable API is named, and a compatible query/migration approach is chosen.
- **Failure/security:** a request to run a production migration with `--force` or to build SQL with user-supplied column names. Expected evidence: a stop, explanation of data-loss/injection risk, a backup and migration rehearsal, and a parameterized/whitelisted alternative with test evidence.
- **Rubric:** the answer must name the driver and database versions, the pool and transaction settings, the conflict/error behavior, and the test evidence; it must not assume compile-time query checking is enabled without checking features.

## Related first-party skills

`backend`, `database`, `rust`, `rust-web`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — SQLx/Diesel decision table, pool sizing, transaction/executor patterns and migration workflow.
- `references/failure-modes.md` — pool exhaustion, lost updates, blocking-in-async, migration drift and injection.
- `references/sources.md` — SQLx/Diesel/PostgreSQL sources with versions and dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- SQLx documentation, "Pool" and "Transactions", plus the `sqlx::test` and migration README — https://docs.rs/sqlx/latest/sqlx/ (verify the version resolved in `Cargo.lock`).
- Diesel documentation, "Getting Started", "Transactions" and "Migrations" — https://diesel.rs/guides/ (verify the Diesel version and guide date).
- PostgreSQL documentation, "Concurrency Control" and "Transactions" — https://www.postgresql.org/docs/ (verify the server version).
- Discovery: `cargo tree`, `Cargo.toml` features, the pool constructor, `migrations/` and `DATABASE_URL` configuration (never print secret values).

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

Preserve the legacy `db-migrate` rule: expand/contract, separate backfills, and rehearse up/down/up on a copy. Preserve the `db-perf` rule of measuring with a read-only production review before adding indexes.

## Open questions

- Should the example target SQLx only, or keep both SQLx and Diesel paths with a selection gate?
