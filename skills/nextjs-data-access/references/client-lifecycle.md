# Client lifecycle and connection management

## When to load this reference

Load when deciding where a database client is constructed, how long it lives, how large its pool may be, or why production runs out of connections. Load it before changing a singleton, adding a pooler, moving a route to another runtime, or copying a "create one client per request" pattern from a tutorial.

## 1. Name the runtime before naming the pattern

The same code runs in materially different lifetimes. Establish which one applies to each route, action and handler.

| Runtime shape | Process lifetime | Client scope | Main risk |
|---|---|---|---|
| Long-lived Node server or container | Hours to days | One module-level client per process | Unbounded pool, leaked clients during HMR |
| Serverless function | One invocation, possibly reused | One client per instance, reused while warm | Instance fan-out multiplied by pool size |
| Edge runtime | Short-lived, restricted APIs | No TCP sockets; HTTP-based driver only | A Node driver silently cannot connect |
| Build or prerender | No request | No live connection should be opened at import time | Queries run during build and fail or freeze output |
| Test worker | Suite or file | One client per worker, disposed | Shared state and cross-test interference |

If the route does not state its runtime, inspect the route segment config, the deployment manifest and the host's documentation. Do not assume the development server's lifetime matches production.

## 2. Long-lived Node process: one client per process

For a server that stays up, construct the client once at module scope. In development, reuse it across hot reloads so every edit does not create another pool:

```ts
import 'server-only'
import { PrismaClient } from '@prisma/client'

const globalForDb = globalThis as unknown as { db?: PrismaClient }

export const db =
  globalForDb.db ??
  new PrismaClient({
    log: ['warn', 'error'],
  })

if (process.env.NODE_ENV !== 'production') globalForDb.db = db
```

The pattern generalizes: a `pg.Pool`, a Drizzle client or a Mongo client can occupy the same slot. The important parts are the server-only import, one construction path, and a development-only global. Never put the connection string in the module; read it from the environment in the deployment platform.

Do not call `db.$connect()` at import time in a way that runs during `next build`. A build machine may have no database route, and a failed build is a poor health check. Connect lazily on first query, or use an explicit startup check in the server entry point.

## 3. Serverless: size for instance fan-out

A serverless platform may create many instances under load. Each instance has its own module scope and therefore its own pool. The database sees:

```text
peak connections ≈ concurrent instances × pool size per instance
                   + migrations + admin sessions + background workers
```

Keep that total below the database's connection limit with headroom for failover and operations. The numbers are environment-specific; measure the provider's concurrency and the database's limit rather than copying a tutorial value.

Safe defaults:

- Use a small per-instance pool, often one to a few connections, and let concurrency queue rather than opening a connection per request.
- Prefer an external pooler when the provider offers one and the driver supports it. A pooler multiplexes many clients onto fewer server connections; it does not remove the need for timeouts.
- Set a short connection timeout so a saturated database fails fast instead of holding the request open.
- Avoid long transactions and long-lived cursors; they pin a server connection for their whole duration.
- Do not create a client inside the request handler. That turns every request into a new pool and defeats reuse during warm invocations.

A driver that uses HTTP for queries avoids TCP pool exhaustion but changes latency, transaction support and feature coverage. Verify those trade-offs before choosing it.

## 4. Edge runtime: check the driver first

Edge runtimes do not provide arbitrary TCP sockets. A PostgreSQL, MySQL or MongoDB driver that opens a TCP connection cannot run there, regardless of bundling success. Options:

1. Move the route to the Node.js runtime.
2. Call an HTTP data API or a serverless driver that explicitly supports the edge runtime.
3. Move the query behind a Route Handler or Server Function that runs on Node.js.

Record the choice in the route or module; a future refactor should not silently move a TCP query back to the edge. In Next.js 16, `proxy` runs on the Node.js runtime only, but Route Handlers and pages can still choose their runtime, so verify per route.

## 5. Pool configuration is a budget, not a knob

| Setting | What it controls | Practical rule |
|---|---|---|
| Maximum pool size | Concurrent server connections from this process | Fit the instance-count formula; leave database headroom |
| Minimum idle | Connections kept warm | Keep small on serverless; larger only for steady traffic |
| Connection timeout | Wait for a new connection | Fail fast; surface a retryable dependency error |
| Idle timeout | How long an unused connection stays open | Shorter than the pooler or database idle cutoff |
| Statement/query timeout | Long-running work | Set per workload; do not let one query hold a request forever |
| Maximum lifetime | Recycling connections | Rotate below infrastructure connection age limits |

A pool that is too small produces queueing and latency; a pool that is too large produces database rejection under fan-out. Neither is universally correct. Measure both queue wait and server-side connection count.

## 6. Graceful shutdown and health

- On a long-lived server, close the pool on `SIGTERM` after in-flight requests drain, within the platform's grace period.
- Do not close a shared client from a request handler or a component.
- Expose a health check that distinguishes "process is up" from "database is reachable"; do not make every request pay for a deep check.
- Log pool wait time, active connections, idle connections and connection errors. A rising wait time is an early signal that the pool or database limit is wrong.
- In development, a global client survives HMR but not a full restart. That is expected; do not "fix" it by disabling the global cache.

## 7. Anti-patterns and their symptoms

| Anti-pattern | Symptom | Correction |
|---|---|---|
| `new PrismaClient()` in every module | Connection count grows with imports | One module exports the client; everything imports it |
| Client created inside a handler | New pool per request; exhaustion at modest load | Module-scoped client, or platform-provided client |
| Huge pool on serverless | Database refuses connections during a spike | Small pool plus external pooler |
| TCP driver on edge | Build may pass, runtime fails to connect | Node runtime or HTTP driver |
| Query at import time | Build hangs or fails without a database | Lazy connect on first request |
| No timeout | Requests pile up behind a dead connection | Connect, statement and idle timeouts |
| Pool closed per request | Intermittent "client is closed" errors | Close only at process shutdown |

## 8. Verification checklist

- The runtime for each affected route is named with evidence.
- Exactly one construction path exists for the client.
- Development HMR does not multiply pools.
- Peak connection math is written down with instance count and pool size.
- Timeouts are configured and produce a mapped dependency error.
- A load-shaped concurrency test observes pool wait and database connection count.
- Build and prerender do not require a live database.
- Shutdown behaviour is tested or explicitly documented as host-owned.

## Sources

- Next.js, *Self-hosting* (last updated 2026-12-03), accessed 2026-12-07: https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *connection* (last updated 2026-12-01), accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/connection
- Next.js, *Route Handlers* (last updated 2026-12-03), accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/route-handlers
- Prisma, *Connection pool* (ORM documentation), accessed 2026-12-07: https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool
- node-postgres, *Pooling*, accessed 2026-12-07: https://node-postgres.com/features/pooling
- PgBouncer, *Features*, accessed 2026-12-07: https://www.pgbouncer.org/features.html
- Vercel, *Functions* documentation, accessed 2026-12-07: https://vercel.com/docs/functions
