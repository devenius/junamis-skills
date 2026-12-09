# Sizing, monitoring and failure modes

## When to load this reference

Load when calculating how many connections PgBouncer may open, when the pool is saturated or timing out, or when diagnosing an incident that involves the pooler.

## Sizing from the backend outward

PostgreSQL is the scarce resource. Each backend connection costs memory and process/thread resources, and `work_mem` can be allocated per operation per connection. Size the pooler so that it never exceeds what PostgreSQL can serve.

1. **Backend budget.** Start from PostgreSQL `max_connections`, subtract `superuser_reserved_connections`, replication, monitoring, migrations and other direct clients. What remains is the budget for PgBouncer server connections.
2. **Per pool.** `default_pool_size` (default 20) is the maximum server connections per user/database pair. Per-database `pool_size` and per-user `pool_size` override it. Add `reserve_pool_size` (default 0) on top of the normal pool.
3. **Total server connections.** Roughly `sum(pool_size + reserve_pool_size)` over all pools, bounded by `max_db_connections` and `max_user_connections` when set (0 means unlimited).
4. **Client concurrency.** `max_client_conn` (default 100) limits client connections. Most clients can wait; the pool size, not the client count, protects PostgreSQL.
5. **File descriptors.** The documented worst case is `max_client_conn + (max_pool_size * total_databases * total_users)`, or `max_client_conn + (max_pool_size * total_databases)` when a forced user collapses pools. Raise the OS limit accordingly; the worst case is rarely reached but must not crash the process.

Use Little's law rather than instance count: required concurrency is about peak queries per second multiplied by their average duration. Twenty app replicas with a pool of ten each will open far more connections than the database needs if the queries are short.

## Defaults worth knowing

| Setting | Default | Meaning |
|---|---|---|
| `pool_mode` | `session` | Change to `transaction` deliberately |
| `max_client_conn` | 100 | Client limit |
| `default_pool_size` | 20 | Server connections per user/database pool |
| `min_pool_size` | 0 | Pre-warm connections |
| `reserve_pool_size` | 0 | Burst capacity |
| `reserve_pool_timeout` | 5 s | When the reserve pool is used |
| `max_prepared_statements` | 200 | 0 disables tracking |
| `query_wait_timeout` | 120 s | Client disconnected if it waits this long |
| `query_timeout` | 0 (off) | Server-side query cancel |
| `server_idle_timeout` | 600 s | Close idle server connections |
| `server_lifetime` | 3600 s | Recycle old server connections |
| `server_connect_timeout` | 15 s | Backend login limit |
| `server_login_retry` | 15 s | Delay before retrying a failed backend |
| `client_login_timeout` | 60 s | Client must finish login |
| `idle_transaction_timeout` | 0 (off) | Kill "idle in transaction" clients |
| `transaction_timeout` | 0 (off) | Kill long transactions |

Do not repeat these as if they were the installed values; `SHOW CONFIG` is authoritative and defaults change between releases.

## Timeouts as guardrails

- `query_wait_timeout` should be shorter than the client's own timeout so the client sees a clear pooler error rather than a generic hang.
- `query_timeout` should sit just above PostgreSQL `statement_timeout`; it exists to catch network problems, not to replace server-side limits.
- `idle_transaction_timeout` and `transaction_timeout` protect the pool from a client that holds a connection open. Enable them when the application is known to leak transactions.
- `client_idle_timeout` should exceed the client's connection lifetime; use it for network half-open cases.

## Monitoring

```text
SHOW POOLS;   -- cl_active, cl_waiting, sv_active, sv_idle, maxwait, pool_mode
SHOW STATS;   -- totals and averages per database
SHOW SERVERS; -- per server connection state
SHOW CLIENTS; -- per client state, including wait time
```

Watch `cl_waiting` and `maxwait` (time the oldest waiting client has waited), not just averages. Cross-check with PostgreSQL's `pg_stat_activity` count and the backend budget. Alert when server connections approach the budget, when waiting clients persist, or when the pooler restarts.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| `cl_waiting` grows, queries time out | Pool too small, or PostgreSQL slow/locked | Inspect `pg_stat_activity`, locks and server load; grow the pool only within the backend budget |
| `too many connections` from PostgreSQL | Pool total exceeds the budget, or other clients consume it | Lower pool sizes or raise `max_connections` after a memory review |
| Clients see `query_wait_timeout` | Saturation or a stuck backend | Find the long-running query; do not simply raise the timeout |
| Prepared-statement errors | Driver/pooler mismatch | See [pool modes](pool-modes.md) |
| Session state leaks between requests | Transaction pooling with session features | Move the workload to session mode |
| Backend connections pile up idle | `server_idle_timeout` too high or pools too fragmented | Tune lifetimes; reduce the number of pools |
| Sudden reconnect storm after reload | TLS/config change | Expect it; stagger instances and watch the backend |
| Crash or infinite loop from an unauthenticated client | Known pre-1.26.1 DoS issues | Upgrade to a fixed release |

## Security history and upgrades

The PgBouncer 1.26.1 release notes (2026-10-14) fix CVE-2026-107350 (SCRAM authentication bypass allowing one SCRAM user's password to log in as another, including admins), CVE-2026-107349 (unauthenticated infinite-loop DoS from an empty option name) and CVE-2026-107348 (unauthenticated DoS from an integer overflow in packet-buffer growth when `max_packet_size` is raised).

The 1.26.0 release notes (2026-09-23) fixed CVE-2026-19888, CVE-2026-6668 and CVE-2026-6669, added `pool_idle_timeout`, tracked `search_path` and `default_transaction_read_only` by default, and removed the deprecated online restart (`-R`).

Upgrade procedure:

1. Read the changelog for the target version and the versions in between.
2. Back up the configuration and note `SHOW CONFIG`.
3. Prefer `PAUSE` then a controlled restart or a rolling replacement of instances; online restart is gone in 1.26.
4. Verify `SHOW VERSION`, `SHOW CONFIG` and a client round-trip.
5. Watch for reconnect storms and prepared-statement errors.

## Sources

See [sources](sources.md).
