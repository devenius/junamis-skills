# Prisma pool math

## When to load this reference

Load when sizing a Prisma pool, explaining connection exhaustion, choosing between a local pool and an external pooler, or checking whether a deployment shape can fit the database. Load [lifecycle-and-serverless](lifecycle-and-serverless.md) for client ownership and cold starts, and [observability](observability.md) for the metrics that confirm the estimate.

## The equation

```text
peak_db_connections =
    Σ (instances_of_class × connections_per_instance)
  + migration and admin clients
  + other services sharing the database
  + pooler reserve (if a pooler sits in front)
  + failover/headroom margin
```

`connections_per_instance` is `connection_limit` on Prisma 6.x or the adapter's `max` on Prisma 7.x. On serverless, `instances_of_class` is the maximum concurrent function instances, not the average.

Budget against the *effective* limit, not the nominal one:

```sql
SHOW max_connections;
SHOW superuser_reserved_connections;
SELECT count(*) AS current FROM pg_stat_activity;
SELECT usename, count(*) FROM pg_stat_activity GROUP BY usename;
```

A managed provider may impose a lower connection limit than `max_connections`, and a pooler may cap clients independently. Use the smallest applicable limit.

## Defaults by version

Prisma 6 used its own pool with URL parameters. Prisma 7 relational clients default to driver adapters, so the driver owns the pool.

| Behavior | Prisma 6 URL parameter | Prisma 6 default | Prisma 7 `pg` adapter field | Prisma 7 default |
|---|---|---|---|---|
| Pool size | `connection_limit` | physical CPUs × 2 + 1 | `max` | 10 |
| Acquire timeout | `pool_timeout` | 10s | `connectionTimeoutMillis` | 0 (none) |
| Connect timeout | `connect_timeout` | 5s | `connectionTimeoutMillis` | 0 (none) |
| Idle timeout | `max_idle_connection_lifetime` | 300s | `idleTimeoutMillis` | 10s |
| Connection lifetime | `max_connection_lifetime` | 0 (none) | `maxLifetimeSeconds` | 0 (none) |

The Prisma 7 pg adapter merges acquire and connect timeout into `connectionTimeoutMillis`. A default of 0 means a request can wait indefinitely for a connection, which is rarely what a request budget wants. Set it explicitly.

```ts
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 300_000,
  maxLifetimeSeconds: 0,
});
```

Only set fields supported by the installed adapter version. The MariaDB, SQL Server, SQLite and other adapters use different names; read their documentation rather than translating this table mechanically.

## Worked examples

### Ten containers, one database

- 10 containers × 10 connections = 100
- migrations/admin: 2
- analytics or another service: 10
- reserve/headroom: 20

Peak 132. If the database allows 100, the pool must shrink or a pooler must sit in front. Raising every container to 20 makes it 232, which is worse, not better.

### Serverless without a pooler

- 40 maximum concurrent function instances
- 10 connections per instance
- database limit 100

Peak 400. The correct moves are: cap concurrency, reduce the per-instance pool to a small number, and add an external pooler so the function instances share a bounded server-side pool. Tuning the database to 400 is usually the wrong response and may not be permitted.

### Serverless with a transaction-mode pooler

- 40 function instances × 2 client connections = 80 client connections to the pooler
- pooler `default_pool_size` 20 to the database
- database limit 100

The database sees 20 plus admin. The application sees 80, so the per-instance client timeout must cover pooler queuing, not just database connect time. Measure end-to-end wait.

### Mixed workloads

Include cron jobs, queue workers, read replicas, backup agents, BI tools and migration jobs. A worker with a 10-connection pool is another 10 even if it runs for five minutes a day; during that window it competes with web traffic.

## Timeout budget

| Timeout | Purpose | Set from |
|---|---|---|
| Acquire / connect | Wait for a free or new connection | Request deadline minus expected query time |
| Idle | Return unused connections | Database and pooler idle settings |
| Connection lifetime | Recycle connections behind a changing DNS or credential | Provider guidance; avoid churn |
| Statement / query | Bound one query | Slowest acceptable query, not the average |
| Transaction | Bound a whole transaction | Use-case deadline |
| Shutdown grace | Drain in-flight work | Orchestrator termination grace |

An acquire timeout longer than the request deadline turns pool exhaustion into a slow outage: every request waits, then fails late while holding server capacity. A very short acquire timeout turns a burst into errors. Choose from measured latency and load-test the result.

## Pooler math

| Pooler mode | Client connections | Server connections | Caveat |
|---|---|---|---|
| Session | One server connection per client session | Up to client count | Least compatible risk, least sharing |
| Transaction | Shared per transaction | Bounded by pool size | No session state between transactions |
| Statement | Shared per statement | Bounded | Most restrictive; multi-statement transactions may not work |

For PgBouncer, the database sees `pool_size` per pool (plus reserve), not the number of application clients. Set `max_client_conn` high enough for the application and `default_pool_size` from the database budget. Confirm the installed Prisma adapter's prepared-statement behavior in transaction mode; older `pgbouncer=true` URL recipes do not automatically apply to Prisma 7 adapters.

## Verification

1. Compute the equation and write down every term.
2. Load-test at the maximum deployed concurrency, not a comfortable average.
3. Record peak `pg_stat_activity` connections, pool wait time and `P2024`/`P1001` counts.
4. Confirm headroom remains during a rolling deploy, when old and new instances overlap.
5. Test the pooler's failure or restart path if a pooler is in use.
6. Recheck after any change to replica count, autoscaling bounds, pool size, pooler size or database plan.

## Common mistakes

| Mistake | Result | Fix |
|---|---|---|
| Sizing one instance only | Production exhaustion at N replicas | Multiply by maximum instances |
| Using average concurrency | Under-provisioned at peak | Use maximum concurrent instances |
| Raising `max` to fix waits | More database load, still waiting | Measure whether the bottleneck is pool, database or query |
| Ignoring migration/admin clients | Headroom disappears during deploy | Add them to the budget |
| Assuming the pooler removes all limits | Pooler queue grows unbounded | Bound client concurrency and pooler size |
| Default acquire timeout of 0 | Requests hang instead of failing | Set a bounded acquire timeout |

## Sources

- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Connection management* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma, *Configure Prisma Client with PgBouncer* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- PostgreSQL 19, *Connections and Authentication* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-connection.html
