# Pool modes and prepared statements

## When to load this reference

Load when choosing `pool_mode`, when an application breaks after moving behind PgBouncer, or when prepared-statement errors appear. The main skill states the decision; this file gives the detail needed to make it per workload.

## The three modes

`pool_mode` sets when a server connection is returned to the pool. It can be global, per database (`[databases]`), or per user (`[users]`).

| Mode | Server connection is released | Multiplexing | Supports |
|---|---|---|---|
| `session` (default) | When the client disconnects | Lowest | All PostgreSQL features |
| `transaction` | When the transaction ends | High | Stateless transaction workloads |
| `statement` | After each statement | Highest | Autocommit workloads; multi-statement transactions disallowed |

Choose per application, not per server, when different clients have different needs. A reporting tool that holds a cursor and an API that runs short transactions should not share one mode if it can be avoided.

## What transaction pooling breaks

PgBouncer's own feature map documents the following for transaction pooling. "Never" means the feature is not safe, not that it always errors.

| Feature | Session | Transaction |
|---|---|---|
| Startup parameters (tracked ones) | Yes | Yes |
| `SET` / `RESET` | Yes | Never |
| `LISTEN` | Yes | Never |
| `NOTIFY` | Yes | Yes |
| `WITHOUT HOLD` cursor | Yes | Yes |
| `WITH HOLD` cursor | Yes | Never |
| Protocol-level prepared plans | Yes | Yes, if `max_prepared_statements` is non-zero |
| `PREPARE` / `DEALLOCATE` (SQL level) | Yes | Never |
| `ON COMMIT DROP` temp tables | Yes | Yes |
| `PRESERVE` / `DELETE ROWS` temp tables | Yes | Never |
| Cached plan reset | Yes | Yes |
| `LOAD` statement | Yes | Never |
| Session-level advisory locks | Yes | Never |

Startup parameters are tracked for a known set (for example `client_encoding`, `DateStyle`, `TimeZone`, `application_name`); newer PostgreSQL versions add more, and `track_extra_parameters` extends the set. A parameter that is not tracked can leak between clients sharing a server connection.

`server_reset_query` (default `DISCARD ALL`) runs on release in session mode. It is not run in transaction mode by default, because session state is not supposed to exist; `server_reset_query_always` forces it and converts non-deterministic breakage into deterministic breakage.

## Statement pooling

Statement pooling is transaction pooling that rejects multi-statement transactions. It enforces autocommit behaviour and is aimed at narrow use cases such as PL/Proxy. Most application frameworks issue implicit transactions and will fail; do not select it without proving the client never wraps statements.

## Prepared statements

There are two different things called "prepared statements":

1. **Protocol-level named prepared statements** - the driver sends Parse/Bind/Execute with a statement name. PgBouncer can track and rewrite these.
2. **SQL-level `PREPARE` / `EXECUTE` / `DEALLOCATE`** - forwarded as ordinary SQL. PgBouncer does not track them, so they break in transaction mode.

For protocol-level statements, set `max_prepared_statements` to a non-zero value (default 200; 0 disables). PgBouncer maps each unique query string to an internal name and re-prepares it on whichever server connection serves the client. Higher values cost memory on both PgBouncer and PostgreSQL. `DEALLOCATE ALL` and `DISCARD ALL` clear the tracked statements.

### Driver-side choices

- Some drivers can disable server-side preparation (`prepare: false`, `statement_cache_size=0`, `prepareThreshold=0`, depending on the driver). This is often the simplest fix.
- ORM URL flags such as `pgbouncer=true` are version-specific. Do not carry a recipe from one ORM major to another; check the installed version's documentation.
- After a DDL change that alters result or argument types, a reused plan can raise `cached plan must not change result type`. Run `RECONNECT` in the admin console once the migration is done.

### Test method

1. Record the exact driver and pooler versions.
2. Run the application's full query set through the pooler in the intended mode.
3. Run it again after a `RECONNECT` and after a PgBouncer restart.
4. Check PgBouncer logs for prepared-statement errors and PostgreSQL logs for plan errors.

## Decision checklist

- Does the workload use any "Never" feature above? If yes, use session mode for it or change the application.
- Can the driver disable server-side preparing? If yes, consider that before increasing `max_prepared_statements`.
- How many unique prepared statements does the application generate? Keep `max_prepared_statements` above the common set.
- Is there a mix of workloads? Split them across databases or users with different modes.
- Have you measured the pool's queue under load, not just the average query time?

## Sources

See [sources](sources.md).
