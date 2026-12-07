# Deployment, pooling and client lifecycle

## When to load this reference

Load when a Prisma service exhausts connections, runs on serverless or edge, uses PgBouncer/Supavisor, needs a graceful shutdown, or is sizing a pool across replicas, workers and migration jobs.

## 1. One client, one lifecycle

`PrismaClient` opens a pool lazily on the first query. In a long-lived process, construct it once at module scope and reuse it for the process lifetime.

```ts
// src/db/client.ts
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 10),
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  maxLifetimeSeconds: 1_800,
});

export const prisma = new PrismaClient({ adapter });
```

| Runtime | Safe default | Avoid |
|---|---|---|
| Long-lived API/worker | One module-scoped client per process | New client per request, per module or per hot reload |
| Serverless function | Small per-instance pool plus an external pooler or provider pooler | Assuming one warm instance |
| Edge/workerd | Driver/adapter supported by that runtime; HTTP-based data access where required | A TCP driver that needs a long-lived socket |
| CLI/migration job | Short-lived client, explicit disconnect | Leaving the process without draining |
| Tests | Per-suite client; isolated schema or transaction strategy | Shared database with unordered tests |

Framework hot reload can create a second client on every reload. Cache the instance on `globalThis` only in development, and document why.

## 2. Pool math

```
(replicas × adapter max)
+ worker replicas × worker max
+ migration/admin clients
+ pooler reserve
< database max_connections
```

Example: 40 API replicas × 10 = 400, 8 workers × 5 = 40, one migration connection, and a 40-connection reserve require a server limit above 481. If the server allows 200, the design is already over budget before traffic arrives.

Do not derive the pool size from the number of Node.js requests. The database is the scarce resource; the adapter's `max` is per process, not global.

## 3. v7 driver-adapter defaults

Prisma documents these defaults for the `pg` adapter in v7. They are a starting observation, not a recommendation.

| Behavior | v6 URL parameter | v6 default | v7 adapter field | v7 default |
|---|---|---|---|---|
| Pool size | `connection_limit` | CPU-derived | `max` | 10 |
| Acquire timeout | `pool_timeout` | 10 s | `connectionTimeoutMillis` | 0 (no timeout) |
| Connect timeout | `connect_timeout` | 5 s | `connectionTimeoutMillis` | 0 (no timeout) |
| Idle timeout | `max_idle_connection_lifetime` | 300 s | `idleTimeoutMillis` | 10 s |
| Connection lifetime | `max_connection_lifetime` | 0 | `maxLifetimeSeconds` | 0 |

An acquire timeout of zero means a request can wait indefinitely while the pool is saturated. Set an acquire/connect timeout shorter than the request deadline and a statement/lock timeout through the database or driver. Exact field names differ for the MariaDB and SQL Server adapters; verify the installed adapter package.

## 4. Serverless and edge

- Each function instance may own a pool. Concurrency × pool size can exceed the database limit even when each instance is small.
- Prefer a provider pooler or an external pooler in transaction mode, and keep the per-instance pool small.
- Cold starts add connection establishment to the first request; do not hide it with a long acquire timeout.
- Do not call `$disconnect()` in a request path for a reused client. Disconnect only when the process or function truly owns a temporary client.
- For edge/workerd, confirm the adapter and generator `runtime` support the platform; a Node TCP driver may not work there.

## 5. PgBouncer and Supavisor

Prisma Client uses prepared statements, so pooler mode matters.

- Use transaction mode for PgBouncer. Session state set with `SET`, temporary tables, advisory locks and session-level features may not survive between transactions.
- For PgBouncer below 1.21.0, the `?pgbouncer=true` flag changes Prisma behavior; Prisma recommends not setting it on 1.21.0 or later. Verify the installed pooler version.
- `max_prepared_statements` must be greater than zero for PgBouncer to support Prisma's prepared statements.
- Prisma Migrate needs a single direct connection. In v7, point `prisma.config.ts` `datasource.url` at the direct URL and give the runtime adapter the pooled URL.
- Supabase Supavisor behaves similarly; its pooled connection string may also use `pgbouncer=true`. Follow the provider's current instructions.

If prepared-statement or session-state errors appear only through the pooler, reproduce through the real topology before changing application SQL.

## 6. Transactions and connections

An interactive transaction holds one connection for its whole duration. `maxWait` bounds acquisition; `timeout` bounds execution. Both are Prisma-level options and do not replace database `statement_timeout` or `lock_timeout`.

```ts
await prisma.$transaction(async (tx) => {
  // keep this short: no HTTP calls, email, file uploads or user think-time
}, { maxWait: 2_000, timeout: 5_000 });
```

A long transaction reduces effective pool size for everyone else. Batch large imports in bounded transactions and checkpoint progress.

## 7. Shutdown and migration ordering

- Stop accepting new work, await in-flight requests, then call `$disconnect()` where the process owns the client.
- Confirm the platform's termination grace period is longer than the drain.
- Run `prisma migrate deploy` as a controlled job before new code receives traffic; do not let every replica run migrations at startup.
- Keep old and new application versions compatible with the schema during a rolling deploy; use expand/contract for breaking changes.

## 8. Observe the right signals

| Signal | Why it matters |
|---|---|
| Pool active/idle/waiting and acquire wait | Distinguishes slow SQL from connection starvation |
| Query duration and count per request | Catches N+1 and payload regressions |
| P2024 / P2037 / P1001 / P1002 rates | Pool timeout, too many connections, unreachable or timed-out server |
| Transaction duration and idle-in-transaction | Long transactions hold locks and connections |
| Database sessions per application role | Compares actual usage with the budget |
| Migration status and drift | Prevents a deploy from running against an unexpected schema |

Do not log connection strings or bind parameters. Log a redacted fingerprint, duration, model and error code.

## Sources

- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Connection management* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma, *Configure Prisma Client with PgBouncer* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- Prisma, *Config API* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma, *Error reference* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- PgBouncer, *Features* (accessed 2026-12-07): https://www.pgbouncer.org/features.html
- node-postgres, *Pool* (accessed 2026-12-07): https://node-postgres.com/apis/pool
