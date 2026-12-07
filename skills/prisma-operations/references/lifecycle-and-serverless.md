# Prisma client lifecycle and serverless

## When to load this reference

Load when the client is created in more than one place, leaks across hot reload, fails to close on shutdown, or runs in a serverless/edge runtime where every instance may create its own pool. Load [pool-math](pool-math.md) to size the result and [observability](observability.md) to prove it.

## Ownership rules

| Rule | Why |
|---|---|
| One client per process per database | Each client owns a pool |
| Construct at module scope, export the instance | Request handlers reuse it |
| Never construct in a request, resolver or component | Traffic multiplies pools |
| Guard development hot reload | Module reloads create new clients and leak old pools |
| Close on shutdown after work stops | Releases connections before process exit |
| Give tests isolated clients or transactions | Shared state hides failures and leaks connections |

A repository or DI container may own the instance instead of a module, but the cardinality rule does not change: one per process.

## Singleton pattern

```ts
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  max: Number(process.env.PRISMA_POOL_MAX ?? 10),
  connectionTimeoutMillis: 5_000,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: [{ emit: "event", level: "error" }],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

Notes:

- The `globalThis` assignment belongs in non-production only. In production a module-level singleton is enough; writing to `globalThis` is harmless but hides accidental duplicate modules.
- The generated client path depends on the generator `output`. Prisma 7's default is a custom output directory, not necessarily `@prisma/client`.
- Do not call `$connect()` in every request. The first query connects lazily; an explicit `$connect()` at startup is useful to fail fast.
- Do not set `log: ["query"]` in production; see [observability](observability.md).

## Shutdown

```ts
async function shutdown(signal: string) {
  server.close();               // stop accepting new work
  await Promise.allSettled(inFlight);
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
```

| Step | Reason |
|---|---|
| Stop the listener first | No new queries enter while draining |
| Await in-flight handlers with a bound | A hung query must not block exit forever |
| Disconnect after work completes | Closing first aborts active queries |
| Exit within the platform grace period | The orchestrator kills stragglers |
| Log the shutdown outcome | Distinguish clean drain from forced kill |

A process that exits without disconnecting leaves TCP connections until the database or pooler times them out. Repeated deploys can exhaust connection slots even when steady-state usage is fine.

## Hot reload and tests

Development servers that reload modules can create a new `PrismaClient` on every edit. Without a `globalThis` guard, the old client remains reachable through timers or closures and its pool stays open.

For tests:

- one client for the suite, closed in `afterAll`; or
- a transaction per test rolled back at the end; or
- a disposable database per worker with its own client.

Do not share a client across parallel test workers that mutate the same rows without isolation. Do not mock Prisma for constraint, transaction or SQL behavior; use a real engine.

## Serverless lifecycle

| Runtime trait | Effect on Prisma | Design response |
|---|---|---|
| Scale-to-zero | Cold start includes module load, client construction and connect | Accept latency, keep a warm instance, or use a proxy |
| One instance per concurrent invocation | Each instance can hold a pool | Small per-instance pool plus external pooler |
| Freeze between invocations | Connections may be dropped by the network while frozen | Handle reconnect and `P1017`/`P1001` |
| Burst scaling | Many instances connect at once | Cap concurrency; queue at the edge |
| No shared memory | In-memory caches and locks do not coordinate | Use the database or a shared cache |
| Bounded execution time | Long queries are killed | Bound statements; move long work to a job |

A serverless function that creates a 10-connection pool but runs one query at a time still holds up to 10 server connections per instance. The pool size should reflect concurrent queries per instance, not the platform's concurrency limit.

## External pooling options

| Option | What it solves | What it does not |
|---|---|---|
| PgBouncer or managed pooler in transaction mode | Bounds server connections across many clients | Does not preserve session state; prepared statements need care |
| Managed proxy or data proxy | Adds a network hop and its own limits | Does not fix bad query shape or long transactions |
| Provider connection pooler | Removes the need to run PgBouncer | Plan limits still apply; direct URL needed for migrations |
| Reducing function concurrency | Lowers peak connections directly | Trades throughput and latency |

Verify transaction-mode compatibility against the installed Prisma adapter. Features that assume a session, such as session-level `SET`, advisory locks held across statements, `LISTEN`/`NOTIFY` and some prepared-statement caches, may fail or behave differently. Migrations and long jobs should use a direct connection.

## Connection storms

Symptoms: latency spike at scale-out, `P2024` pool timeout, `P1001` cannot reach database, database `too many clients`, or a wave of reconnect errors after a deploy.

Response order:

1. Stop new scale-out or reduce concurrency.
2. Confirm whether the database or a pooler is the limiting layer.
3. Check for per-request clients and leaked clients after hot reload.
4. Compare current connections with the budget from [pool-math](pool-math.md).
5. Add or resize a pooler before raising the database limit.
6. Add jittered backoff for connection errors; never retry immediately in a tight loop.

## Health checks and readiness

- A shallow health check reports process liveness only; do not run a query on every probe.
- A readiness check may run a trivial `SELECT 1` with a short timeout, but cache the result briefly and fail closed if the database is unreachable.
- Do not let readiness probes themselves create a connection storm during a database incident. Bound concurrency and probe frequency.
- Distinguish "database unavailable" from "pool saturated"; both can fail readiness, but the remediation differs.

## Deployment checklist

- Client construction appears once per process.
- Hot-reload guard exists in development.
- Shutdown handles `SIGTERM` and `SIGINT` within the platform grace period.
- Migrations run in a separate job, not at application boot.
- Pool size, timeouts and pooler settings come from environment or config, not hard-coded per environment.
- Cold start and reconnect are tested on the real platform.
- Test isolation closes its clients.
- The generated client is produced in the build and pinned to the CLI version.

## Sources

- Prisma, *Connection management* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Deploy to Vercel* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-vercel
- Prisma, *Deploy to AWS Lambda* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-aws-lambda
- Prisma, *Configure Prisma Client with PgBouncer* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
