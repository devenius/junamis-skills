---
name: rust-web-data
description: "Use when working on the persistence layer of a Rust web service: choosing or following SQLx, Diesel or SeaORM, configuring the connection pool, scoping async transactions, running migrations, and mapping database errors into typed service errors. Independently selectable from the rust-web family; does not own HTTP extraction, runtime operations or the Rust language."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust-web
  category: backend
  kind: capability
---

# Rust web data

Persistence is the part of a Rust web service that most often hides a resource bug under a type
error. A pool that is too small queues requests; a transaction held across a call to a payment API
holds a connection for the whole round trip; a `format!`-built query turns a validation gap into
injection. This skill treats the repository layer as a resource-owning boundary: it must never
exhaust the pool, must hold a transaction only for the intended unit of work, must apply
migrations reproducibly, and must return typed errors rather than panicking or leaking SQL.

## Purpose and activation

The outcome is a repository change that names the driver and database versions, the pool
settings, the transaction boundary, the conflict/error behaviour, and the test evidence.

Activate when:

- a handler checks out a connection and then awaits something slow, and the pool times out;
- adding or changing a query, repository method, transaction, or idempotent write;
- creating, reviewing or reverting a migration;
- mapping a database error to an API error or deciding where that mapping belongs;
- a project uses SQLx, Diesel or SeaORM and the version or feature set changes the approach.

## When not to use

- **Extractor, response or error-to-HTTP mapping:** use `rust-web-api`; this skill classifies the
  database error, the API layer renders it.
- **Pool-independent runtime, shutdown or tracing:** use `rust-web-operations`.
- **Cancellation semantics of a task that is mid-write:** use `rust-async` first, then return here
  if the transaction boundary must change.
- **Schema design, indexes, query plans or dialect tuning:** use `database`, `database-modeling`,
  `database-performance`, `postgresql-*` or `sql-queries`.
- **Migration policy across a team or many services:** use `database-migrations`.
- **A live data incident:** use `reliability-incident-response` before changing anything.

## Project discovery

Record evidence; never print secret values.

| Area | Evidence to collect |
|---|---|
| Driver | `Cargo.toml`/`Cargo.lock`: `sqlx` (0.9.1 current on 2026-12-08), `diesel` (2.4.1 current, rust-version 1.88), `sea-orm` (2.0.4 current), or another. |
| Features | SQLx features (`runtime-tokio`, `postgres`/`mysql`/`sqlite`, `macros`, `migrate`, `tls-*`); Diesel features (`postgres`, `r2d2`, `chrono`, ...). |
| Database | Which server and version; the project's own docs or deployment config. Never assume the server matches the driver's newest support. |
| Pool | Where it is constructed, `max_connections`, `min_connections`, `acquire_timeout`, `idle_timeout`, `max_lifetime`, and the server's connection limit. |
| Configuration | `DATABASE_URL` or separate host/user/password keys, loaded how, validated when. Presence only, never the value. |
| Migrations | Directory, tool (`sqlx migrate`, `diesel migration`, SeaORM migrator), applied-state table, and how CI runs them. |
| Query style | SQLx `query!`/`query_as!` (compile-time) vs `query`/`query_as` (runtime), Diesel DSL, SeaORM entities. |
| Executors | `&Pool` vs `&mut PgConnection` vs `&mut Transaction`; whether a connection guard is held across awaits. |
| Errors | The database error type reaching the service layer, how it is converted, and whether SQL text can leak. |
| Tests | `#[sqlx::test]`, a disposable database, per-test transaction rollback, concurrent-write tests, fixtures. |

```bash
cargo tree -i sqlx
cargo tree -i diesel
cargo tree -i sea-orm
rg -n "PgPool|MySqlPool|SqlitePool|PoolOptions|max_connections|acquire_timeout|Pool<" src/
rg -n "begin\(|\.commit\(|\.rollback\(|transaction" src/
ls migrations 2>/dev/null
rg -n "query!|query_as!|diesel::|sql_query|format!" src/
```

## Workflow

1. **Identify the data stack.** Read features, configuration keys, the migration directory and the pool constructor. Record driver and database versions.
2. **Trace one unit of work.** Follow handler -> repository -> pool acquisition -> query/transaction. Note where the connection is held and whether any external await occurs inside it.
3. **Set the boundary.** Decide the transaction span from the invariant, size the pool from measured concurrency and the server limit, and add acquisition and statement timeouts before tuning queries.
4. **Implement the repository change.** Use the existing executor style, parameterised SQL or the Diesel DSL, explicit conflict handling, and map errors into the project's error type.
5. **Create and rehearse the migration.** Generate it, inspect up/down SQL, run it on a disposable database, and verify a re-run or revert path. Never test a destructive migration on shared data.
6. **Test concurrency and failure.** Run duplicate-insert, conflicting-update, cancelled-request and pool-exhaustion cases; capture query counts, errors and pool-wait evidence.
7. **Report.** State driver/version, pool settings, transaction boundary, migration result, test commands and database-level risk.

## Correctness, security and operations

**Pool.** Size `max_connections` from concurrent request needs and the server's `max_connections`
minus other clients. `min_connections` keeps warm connections; `acquire_timeout` fails fast
instead of queueing forever; `idle_timeout` and `max_lifetime` recycle stale connections. A pool
larger than the server allows turns one problem into connection refusals for everyone.

**Transactions.** `pool.begin()` returns a `Transaction`. Dropping it rolls back; commit explicitly. Keep network calls and unrelated awaits outside it. Nested work uses savepoints deliberately, not accidentally. Use the transaction as the executor (`&mut *tx`) for every statement in the unit.

**Executors.** `&Pool` checks out a connection per statement; a `&mut Connection` or `&mut Transaction` holds one. Holding a pool guard across a slow await is the classic exhaustion bug. Scope the guard to the statements that need it.

**Migrations.** Forward-only in production is usually right, with expand/contract for destructive changes. Inspect checksums: editing an applied migration causes drift. Separate schema from data/backfill migrations, and rehearse up/down/up on a copy.

**Idempotency.** Prefer a unique constraint plus `ON CONFLICT ... DO NOTHING/UPDATE ... RETURNING`, or an optimistic version column with a bounded retry. Do not implement "check then insert" without a constraint; it races.

**Errors.** Classify `sqlx::Error::Database` by SQLSTATE (for example unique violation 23505, foreign key 23503) or Diesel's `DatabaseErrorKind`, plus `RowNotFound` and `PoolTimedOut`. Map to domain errors; never send the SQL or the server message to a client.

**Security.** Bind parameters for values; whitelist identifiers (column/table names cannot be bound). Never log `DATABASE_URL`, credentials or row contents. Use a least-privilege database role per service.

**Blocking.** Diesel is synchronous. In an async service, run it on `spawn_blocking` with an explicit connection owner, or use `diesel_async`. Do not block a Tokio worker.

Version-dependent advice: SQLx 0.9 followed 0.8 with breaking changes (0.9.0 on 2026-05-21; 0.9.1 on 2026-11-18). Diesel 2.4 requires Rust 1.88 and uses edition 2024. Confirm the installed version and its changelog.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Pool exhaustion | Acquire-wait metrics; concurrent test times out | Narrow acquisition scope, add timeouts, ensure guards drop |
| Lost update | Two transactions read then overwrite; row count wrong | `SELECT ... FOR UPDATE`, conditional update, or version column with retry |
| Blocking in async | Latency spikes on unrelated tasks | `spawn_blocking` or async driver; explicit owner |
| Migration drift | `sqlx migrate info` or Diesel status differs from files | Reconcile on a disposable database; never edit applied migrations |
| SQL injection | `format!` builds SQL with input | Bind values; whitelist identifiers; malicious-input test |
| Destructive migration | `DROP`, backfill or production run | Backup, expand/contract, explicit approval, disposable rehearsal |
| Leaked detail | Server message or SQL in a response/log | Map to a public error; log a correlation id |
| Connection leak | Pool stays at max with idle traffic | Find the guard held across await or not dropped on error |

When the database, driver version or a safe environment is unavailable, stop and report it with the exact command attempted.

## Verification and completion criteria

```bash
cargo check --workspace --all-targets
cargo test --workspace data::
cargo clippy --workspace --all-targets -- -D warnings
sqlx migrate info          # read-only; reports applied vs pending
diesel migration list      # read-only
```

Complete when:

- driver, database and migration state are recorded;
- pool settings and their reasoning are stated;
- the transaction boundary and executor are explicit;
- an idempotent write has a constraint and a duplicate test;
- a migration was rehearsed on a disposable database (or the gap is reported);
- errors are typed and no SQL or server text reaches the client;
- no unrun check is claimed as passed.

## Related first-party skills

- `rust-web` — family entry; stack discovery.
- `rust-web-api` — renders database errors as HTTP responses.
- `rust-web-operations` — runtime, timeouts and observability around the pool.
- `rust-async` — cancellation and task lifetime around a write.
- `database`, `database-transactions`, `database-migrations`, `database-performance`,
  `database-modeling`; `postgresql`, `postgresql-concurrency`, `postgresql-queries`; `sql-queries`.
- `security-secrets` for credential handling; `testing-integration`, `testing-test-data`.

## External recommendations

None. No verified Rust web or database entry applies from `catalog/external-skills.yaml` as of
2026-12-08. Use the official SQLx, Diesel, SeaORM and database documentation.

## Sources

- SQLx 0.9.1 crate docs (pool, transactions, `sqlx::test`, migrations). Accessed 2026-12-08. https://docs.rs/sqlx/latest/sqlx/
- SQLx upgrade notes 0.8 -> 0.9. Accessed 2026-12-08. https://sqlx.dev/upgrading/
- Diesel 2.4.1 guides (getting started, transactions, migrations). Accessed 2026-12-08. https://diesel.rs/guides/
- SeaORM 2.0.4 docs. Accessed 2026-12-08. https://docs.rs/sea-orm/latest/sea_orm/
- PostgreSQL documentation (concurrency control, transactions). Accessed 2026-12-08. https://www.postgresql.org/docs/
- crates.io metadata for the versions above. Accessed 2026-12-08. https://crates.io/crates/sqlx

Version caveat: these are versions current on 2026-12-08, not the project's. Resolve them from
`Cargo.lock`, and the database server version from its own configuration.

## Reference map

| File | Load when |
|---|---|
| [Driver and pool](references/driver-and-pools.md) | Choosing SQLx, Diesel or SeaORM, or sizing and configuring the pool |
| [Transactions and migrations](references/transactions-and-migrations.md) | Scoping a transaction, choosing an executor, or creating and rehearsing a migration |
| [Failure modes](references/failure-modes.md) | Diagnosing exhaustion, lost updates, blocking, drift or injection |
| [Sources](references/sources.md) | Checking which version or page supports a claim |
