# Driver and pool

Load this when choosing or following a Rust database driver, or when the connection pool is the
suspect.

## Driver comparison

| Driver | Style | Async | Compile-time checks | Migrations | Best when |
|---|---|---|---|---|---|
| SQLx | SQL-first, explicit queries | Yes (Tokio) | `query!`/`query_as!` with `DATABASE_URL` or offline `.sqlx` | `sqlx migrate` | You want plain SQL, async, and checked rows |
| Diesel | Typed DSL + schema | No (sync); `diesel_async` adds async | Type-level, via `schema.rs` | `diesel migration` | You want a typed query builder and synchronous clarity |
| SeaORM | Entity/ActiveModel ORM | Yes (on SQLx) | Runtime | SeaORM migrator | You want an async ORM over entities |

Versions current on 2026-12-08: SQLx 0.9.1, Diesel 2.4.1 (rust-version 1.88, edition 2024),
SeaORM 2.0.4. Decide from the existing `Cargo.toml` and team style, not from a benchmark.

## SQLx pool

Construct with `PgPoolOptions` (or `MySqlPoolOptions`/`SqlitePoolOptions`):

- `max_connections`: bounded by the server's `max_connections` minus other clients, and by what
  the service can actually use concurrently.
- `min_connections`: warm connections kept open.
- `acquire_timeout`: fail a request that cannot get a connection instead of waiting forever.
- `idle_timeout`, `max_lifetime`: recycle stale connections; align with server and proxy limits.

A pool is a `Clone` handle to shared connections; clone it into `AppState`, never create a new pool
per request.

## Diesel pool

Diesel's `Connection` is not `Send` for all backends and is synchronous. Use `r2d2` (feature
`r2d2`) for a pool, get a connection for the unit of work, and run the whole thing in
`spawn_blocking`. `diesel_async` offers async connection types if the project already uses it.

## Detection commands

```bash
cargo tree -i sqlx
cargo tree -i diesel
rg -n "PoolOptions|max_connections|min_connections|acquire_timeout|idle_timeout|max_lifetime" src/
rg -n "\.get\(\)|\.acquire\(\)|\.begin\(\)|spawn_blocking" src/
```

Record the server limit too. A pool of 50 against a server `max_connections` of 100 shared with
five replicas is 250 requested connections and guaranteed failures.

## Choosing features

Enable only what is used: the runtime, one or more database backends, `macros` for compile-time
queries, `migrate` for migrations, and a TLS feature when the server requires it. Extra backend
features add build time and dependencies.
