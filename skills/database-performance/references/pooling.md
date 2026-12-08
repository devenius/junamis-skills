# Pooling

## When to load this reference

Load when the application opens too many connections, waits on pool acquisition, errors with "too many connections", or uses an external pooler. Load it before changing pool size, pooler mode or prepared-statement behavior.

## The arithmetic

Connections are a finite database resource:

```text
total connections = sum(application instance pool sizes)
                  + migration and admin sessions
                  + replication and monitoring
                  + external pooler backend connections
```

Compare that total with the database's configured maximum and the host's memory. A pool of 20 across 40 instances is 800 connections before any pooler. Read the actual values; do not assume framework defaults.

More connections do not add CPU. Past the point where the database can run work concurrently, they add context switching, memory per backend and lock contention. Queueing moves from the pool to the database, where it is harder to see.

## Sizing approach

1. Measure the database's sustainable concurrent work: CPU cores, I/O, and the engine's own limits.
2. Measure per-query latency and think time; use the concurrency needed to saturate capacity, not thread count.
3. Set the pool to that concurrency per database, then divide across instances if each has its own pool.
4. Reserve headroom for migrations, admin, replication and failover.
5. Set acquisition timeout so saturation fails fast, and monitor the wait.
6. Re-measure under load; a formula is a starting point, not evidence.

For an external pooler, size its backend pool to the database, and its client limit to application demand. The application pool in front of a pooler is often small or disabled; verify the topology rather than stacking pools by habit.

## Pooler modes

| Mode | Behavior | Watch for |
|---|---|---|
| Session pooling | A client keeps a server connection for the session | Highest server connection count; simple semantics. |
| Transaction pooling | A server connection is assigned per transaction | Session state does not persist between transactions. |
| Statement pooling | Assignment per statement | Almost no session state; most restrictive. |

Under transaction pooling, these can break or leak across clients unless supported deliberately:

- `SET` and session variables;
- temporary tables;
- session-scoped advisory locks;
- named prepared statements;
- `LISTEN`/`NOTIFY`;
- cursors that outlive a transaction;
- session-level time zone, role or search path.

Use `SET LOCAL` inside a transaction for settings that must apply to one unit of work. Reset or avoid session state; do not rely on a connection being "yours" between transactions.

## Prepared statements

- Protocol-level prepared statements may be re-pointed or rejected when the server connection changes. Confirm pooler support and configuration on the exact versions.
- A generic plan can be slower for skewed parameters; test the statement through the pooler, not only in a direct session.
- Statement caching limits are a memory trade-off; unbounded caches grow with query variety.

## Saturation symptoms

| Symptom | Likely cause | Check |
|---|---|---|
| Acquisition timeout | Pool exhausted by slow queries or leaks | Active versus idle connections, query duration, wait time. |
| "Too many connections" | Sum of pools exceeds database limit | Instance count times pool size, plus pooler backends. |
| Latency rises with concurrency | Database contention, not pool shortage | Wait events, CPU, locks, I/O. |
| Connections idle in transaction | Transaction held across network or user think-time | `idle in transaction` sessions, code boundary. |
| Connections churn | Short-lived connections or aggressive max lifetime | Connection creation rate, TLS handshake cost. |
| Memory growth | Too many backends or large per-session buffers | Connections times per-session memory. |

## Monitoring

Track:

- active, idle and waiting clients per pool;
- acquisition wait time at percentiles;
- database connections by state and application;
- `idle in transaction` duration and count;
- connection creation rate and errors;
- pooler queue depth and backend utilization.

Alert on sustained acquisition wait and on approaching the connection limit, not only on hard errors.

## Safety

- Changing pool size is a configuration change with blast radius; the user applies it.
- Do not raise the database connection limit to compensate for a leak or a slow query.
- Restarting a pooler or database drops sessions; require approval and a maintenance window.
- Treat connection strings and pool credentials as secrets.
- A pooler does not fix a bad transaction boundary; pair this with `database-transactions`.

## Checklist

- [ ] Database maximum, per-instance pool sizes and instance count are known.
- [ ] Pooler mode and session-state requirements are documented.
- [ ] Prepared statements and `SET` usage were tested through the pooler.
- [ ] Acquisition timeout and leak detection are enabled.
- [ ] Saturation is measured, not inferred from thread count.
- [ ] Headroom exists for migrations, failover and admin work.
- [ ] Any configuration change is returned to the owner, not applied silently.

## Sources

- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
- PgBouncer, *Configuration*, accessed 2026-12-08: https://www.pgbouncer.org/config.html
- PostgreSQL 19, *Connections and Authentication*, accessed 2026-12-08: https://www.postgresql.org/docs/current/runtime-config-connection.html
