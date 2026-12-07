---
name: prisma-operations
description: "Use when Prisma must behave correctly at deployed concurrency and across releases: sizing the client pool across replicas, containers or serverless functions, fixing 'too many connections' or pool timeouts, adding PgBouncer or a managed pooler, managing client lifecycle and shutdown, upgrading Prisma or changing engine/driver adapters, or adding logs, metrics, tracing and error-code mapping around the ORM."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: prisma
  category: data-persistence
  kind: capability
---

# Prisma operations

## Purpose and activation

Own Prisma at runtime: one client and one bounded pool per process, a lifecycle that closes cleanly, a deployment shape whose total connections fit the database, deterministic generation and upgrade, and telemetry that explains saturation before it becomes an outage.

Activate when:

- requests queue on pool acquisition, or the database reports too many connections;
- the service deploys to serverless, containers, multiple replicas or an autoscaling group, or a pooler is added;
- the client is constructed per request, leaks across hot reload, or never disconnects;
- Prisma is upgraded, the engine or driver adapter changes, or the two packages drift apart;
- pool wait, query latency, connection count or Prisma error codes need instrumentation.

The task belongs here when the question is **how many connections exist, who owns the client, how it shuts down, and whether the deployed version will keep working**. Query shape belongs to `prisma-queries`; migrations belong to `prisma-migrations`.

## When not to use

| Concern | Use instead |
|---|---|
| N+1, missing index, slow query plan, transaction scope | `prisma-queries`; `database-performance` (planned) for engine query tuning |
| Migration content, drift, baselining or lock behavior | `prisma-migrations` |
| Model, relation or index design | `prisma-schema` |
| Generic container rollout, image build or orchestrator config | `devops-deployment` |
| Database `max_connections`, failover, replication topology | `database`, `postgresql-operations` |
| Framework DI wiring for the client | `nestjs-persistence` or the framework skill |
| Secret storage and rotation policy | `security` |

## Project discovery

Record evidence before changing pool settings.

| Area | Evidence to collect |
|---|---|
| Prisma | `prisma` and `@prisma/client` versions, generator provider, engine type, driver adapter and version. |
| Runtime | Long-lived, container with N replicas, or serverless with concurrency and cold starts; Node version. |
| Client creation | Where `new PrismaClient()` appears, whether it is module-level, whether a hot-reload guard exists. |
| Pool config | URL parameters on 6.x, adapter options on 7.x, defaults actually in effect, acquire/connect/idle timeouts. |
| Database | Engine and version, `max_connections`, reserved connections, other services, pooler limits. |
| Deploy | Replica count, autoscaling bounds, max concurrency per instance, migration/admin clients, shutdown grace period. |
| Observability | Log level, slow-query capture, metrics, tracing, error-code handling, connection dashboards. |

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm prisma -v
rg -n "new PrismaClient|PrismaPg|PrismaClient\(" src
rg -n "connection_limit|pool_timeout|connectionTimeoutMillis|maxLifetimeSeconds" . --glob '!node_modules'
```

```sql
SHOW max_connections;
SELECT count(*), state FROM pg_stat_activity GROUP BY state;
```

Version gates: Prisma 7 defaults relational clients to driver adapters, so pool settings come from the driver (`pg` defaults to `max: 10`, no connect timeout, 10-second idle timeout) rather than from `connection_limit` URL parameters. Prisma 6 and earlier used Prisma's own pool with `connection_limit` and `pool_timeout`. Prisma 8 is an RC line as of 2026-12-07; verify its upgrade guide before treating any default as stable.

## Workflow

1. **Map the topology.** Count processes, replicas, autoscaling maximum and serverless concurrency. Identify every client: application, workers, scripts, migrations, Studio, health checks.
2. **Do the pool math before touching configuration.** Estimate peak connections from the formula below, compare with the database limit, and leave headroom for administration and failover.
3. **Fix client ownership.** One module-level client per process; reuse it across requests; guard hot reload with `globalThis`; never construct a client inside a handler.
4. **Set timeouts from the request budget.** Bound acquire, connect, idle and statement time. A wait longer than the request deadline is a slow outage.
5. **Choose the pooling strategy.** Long-lived processes can use a modest local pool; high-concurrency serverless needs an external pooler or a managed proxy. Check transaction-mode limitations against the queries used.
6. **Make the build deterministic.** Pin `prisma` and `@prisma/client` to the same version, run `prisma generate` in the build, ship the generated client, and keep migrations in a separate job.
7. **Instrument before tuning.** Capture pool wait, active/idle connections, query latency, error codes and database-side connection counts.
8. **Verify under representative load.** Drive the deployed concurrency, confirm no pool timeouts or exhaustion, test graceful shutdown and a database reconnect.
9. **Plan the upgrade.** Read the upgrade guide, check Node/driver/adapter compatibility, upgrade both packages, regenerate, run migration checks and smoke tests, define rollback.

### Pool math

Peak connections are `Σ(instances × peak concurrent queries) + migration/admin clients + pooler reserve + headroom`. For a fixed pool, use `connection_limit` (6.x) or the adapter's `max` (7.x) instead of concurrent queries. For serverless, peak is `max_concurrent_instances × pool_size_per_instance`.

Example: 50 functions, each allowed 10 concurrent invocations, each with a 10-connection pool, against a 100-connection database, is 5,000 potential connections before any other client. The pool size is not the problem to tune first; the topology is.

| Deployment shape | Safe default | Watch |
|---|---|---|
| Single long-lived process | One client, pool sized to measured concurrency, headroom for admin | Pool wait, idle connections |
| N identical replicas | `N × pool < limit − reserve`; cap `N` or the pool | Autoscaling above the tested maximum |
| Serverless with external pooler | Small per-instance pool or a direct proxy; pooler owns server connections | Transaction-mode incompatibilities, pooler limit |
| Serverless without pooler | Expect connection storms; reduce concurrency or add a pooler | Cold-start bursts, `P2024` |

Never assume one application owns the database. Include migrations, analytics, backup tools, other services and the provider's own connections.

### Client lifecycle

```ts
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

Construct once per process, reuse it across requests and modules, guard hot reload with `globalThis`, and give tests their own client or transaction. Handle `SIGTERM`/`SIGINT`, stop the server, await in-flight work, then `$disconnect()` inside the grace period. Do not disconnect after every request; it defeats pooling.

### Serverless and poolers

- Scale-to-zero adds connect and cold-start latency; keep a warm path only if measured.
- Per-instance clients multiply connections by concurrent instances; add an external pooler or managed proxy.
- Burst concurrency causes connection storms and `P2024`; cap concurrency, queue and back off.
- Transaction-mode poolers do not preserve session state; prepared statements and advisory locks may need care.
- Long queries can hit pooler timeouts; use a direct connection for migrations and long jobs.
- Read replicas lag; route reads explicitly and never assume read-your-writes.

PgBouncer in transaction mode does not preserve session state between transactions. Some drivers and adapters use prepared statements that need care; verify the current Prisma and adapter documentation for the installed major rather than copying an old `pgbouncer=true` URL recipe. Use the pooled URL for application traffic and a direct URL for migrations and session-dependent work.

## Correctness, security, performance and operability

### Correctness

- One process has one pool per database unless a measured reason exists for more. Duplicate clients hide connection growth.
- A failed connection does not mean the query did not commit. Retry only after checking the operation's idempotency.
- `prisma generate` must run against the committed schema in the build. A stale generated client produces type and runtime mismatches.
- `prisma` CLI and `@prisma/client` must be the same version; a mismatch fails loudly or, worse, subtly.
- Read replicas are eventually consistent; reads that must see the caller's write go to the primary.

### Security

- Keep the connection string in a secret store or environment variable, never in source, logs or error responses.
- Do not log full SQL with parameters at `query` level in production; parameters contain personal data and tokens.
- Use a least-privilege database role; migrations use a separate role with DDL rights.
- Map Prisma errors to stable application codes; do not return driver text, host names or SQL to clients.
- Rotate credentials with a plan that drains old connections; a pool keeps using its old credentials until recycled.

### Performance

- Pool wait above the request budget is an outage symptom. Measure it, do not only raise `max`.
- Long transactions hold a connection for their whole duration. Keep them short and out of request fan-out.
- A serverless function with a large pool multiplies connections even when most are idle.
- Idle timeout and connection lifetime must fit the pooler and database idle settings; mismatched values cause reconnect churn.
- Query cost is part of pool capacity: a slow query occupies a connection longer. Coordinate with `prisma-queries`.

### Operability

- Log level `warn` or `error` in production, with slow-query capture as a separate signal. `query` is for diagnosis, not steady state.
- Emit pool wait, active/idle connections, query duration, error-code counts and reconnect events.
- Trace across the ORM boundary with OpenTelemetry where the installed version supports the Prisma instrumentation package; otherwise instrument the driver and the request span.
- Alert on pool saturation, connection count near the database limit, rising `P2024`/`P1001` and replication lag.
- Version-dependent advice: engine type, adapter availability, metrics and tracing integration, and pool defaults differ across 6, 7 and 8. Record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client per request | Connections climb with traffic; database refuses new ones | Move to a module singleton; redeploy; verify count |
| Hot-reload leak | Development database hits connection limit after edits | `globalThis` guard; restart the dev server |
| Pool per replica not multiplied | Works in staging, exhausts production | Recompute peak with replica and concurrency counts |
| Serverless storm | `P2024`, connect timeouts during bursts | Add a pooler, cap concurrency, reduce pool, back off |
| Pooler transaction mode | Prepared-statement or session-state errors | Use compatible adapter settings or a direct/session connection |
| Missing `generate` | Client does not match schema, or module not found | Generate in build, ship artifact, pin versions |
| Version mismatch | Startup failure or undefined behavior | Upgrade `prisma` and `@prisma/client` together |
| No shutdown | Connections linger until the database times them out | Handle signals, stop work, `$disconnect()` |
| Blind retry on timeout | Duplicate writes and worse saturation | Check idempotency; retry with jitter and a bound |
| Migrations at boot | Race across replicas | One migration job, separate from app start |

Recovery: stop the leak or the retry loop, capture connection counts and error codes, determine whether writes committed, then fix ownership or topology. Do not raise the database limit as the first response, and do not load-test production without approval.

## Verification and completion criteria

- Discovery records the deployment shape, Prisma/engine/adapter versions and every client construction site.
- Peak connection math is written down and fits under the database limit with reserve.
- A load test at representative concurrency shows bounded pool wait and no `P2024`/`P1001` storm.
- Shutdown drains in-flight work and releases connections within the grace period.
- Build reproduces the generated client from the committed schema with pinned versions.
- Error mapping returns stable application codes without SQL or host names.
- Dashboards show pool wait, active connections, query latency and error-code rate.
- Upgrade path is tested on a copy, with migration checks and a rollback plan.
- Anything not exercised against the real platform is reported as `unverified`.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `prisma` | Version, engine or child routing is unclear | Family entry |
| `prisma-queries` | Query cost or transaction duration consumes the pool | Query shape |
| `prisma-migrations` | The deploy job or migration ordering is the issue | Schema change safety |
| `prisma-schema` | Generator, adapter or engine config changes the client | Schema and generation |
| `database` | Connection limits, pooling or replication are engine questions | Engine behavior |
| `postgresql-operations` | Server connections, failover or replication lag dominate | Postgres operations |
| `backend` | Graceful shutdown, health checks and retry policy | Process lifecycle |
| `devops-deployment` | Build artifacts, rollout and rollback | Deployment mechanics |
| `observability` (planned) | Metrics, tracing and alert design | Telemetry |
| `security` | Secret storage, log redaction or credential rotation | Security review |

## External recommendations

None. This capability has no external recommendation. The parent `prisma` family has an optional `supabase-postgres` entry, applicable only when Supabase is the selected Postgres platform and pooling or platform limits are involved. It is disabled by default, never bundled, and is not a recommendation for this skill. Provider documentation takes precedence for connection limits and pooler behavior.

## Sources

- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Connection management* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma, *Configure Prisma Client with PgBouncer* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- Prisma, *Deploy to Vercel* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-vercel
- Prisma, *Deploy to AWS Lambda* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-aws-lambda
- Prisma, *Logging* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/logging
- Prisma, *OpenTelemetry tracing* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/opentelemetry-tracing
- Prisma, *Error reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma releases, accessed 2026-12-07: https://github.com/prisma/prisma/releases

Version note: `latest` on npm was `8.0.0-rc.40` and `prev` was `7.10.1` on 2026-12-07. Prisma 8 is an RC; do not present its defaults as stable.

## Reference map

| File | Load when |
|---|---|
| [Pool math](references/pool-math.md) | Sizing a pool across replicas, serverless concurrency, poolers and database limits |
| [Lifecycle and serverless](references/lifecycle-and-serverless.md) | Fixing client ownership, hot reload, shutdown, cold starts and connection storms |
| [Versions and engines](references/versions-and-engines.md) | Upgrading Prisma, changing engine or driver adapter, and checking compatibility |
| [Observability](references/observability.md) | Adding logs, metrics, tracing, error-code mapping and alerts |
| [Sources](references/sources.md) | Confirming a default, limit or version claim against official documentation |
