# Prisma observability and errors

## When to load this reference

Load when adding logging, metrics or tracing around Prisma, mapping Prisma errors to API responses, or diagnosing pool saturation, connection loss or slow queries from telemetry. Load [pool-math](pool-math.md) when the signal points to connection capacity.

## What to capture

| Layer | Signal | Why |
|---|---|---|
| Client | Query count, duration, error code | Baseline cost and failure mix |
| Pool | Active, idle, waiting, acquire time | Saturation before timeouts |
| Database | `pg_stat_activity`, locks, replication lag | Server-side truth |
| Application | Request latency, error rate, retries | User impact |
| Runtime | Event-loop delay, memory, restarts | Host-level interference |

Log identifiers, operation names, durations and error classes. Never log full SQL parameters, connection strings, tokens or row contents.

## Logging

Prisma supports log levels `query`, `info`, `warn` and `error`. Emit events rather than writing everything to stdout at query level.

```ts
const prisma = new PrismaClient({
  log: [
    { emit: "event", level: "error" },
    { emit: "event", level: "warn" },
  ],
});

prisma.$on("error", (event) => {
  logger.error({ target: event.target, message: event.message });
});

prisma.$on("warn", (event) => {
  logger.warn({ target: event.target, message: event.message });
});
```

| Environment | Suggested level | Note |
|---|---|---|
| Production | `warn`, `error` | Add slow-query capture separately |
| Staging | `warn`, `error`, sampled `query` | Useful for reproducing plans |
| Development | `query`, `warn`, `error` | Expect noise and parameter exposure |
| Incident | Temporary `query` with redaction | Time-boxed and access-controlled |

At `query` level, parameters may include personal data. If query logging is required, redact at the logger boundary and restrict access. Prisma does not know which columns are sensitive.

## Metrics

Options depend on the installed version and runtime:

- Prisma metrics, where the installed version exposes them, for connection pool and query counters.
- Driver or pool metrics from `pg`/the adapter.
- Database metrics from `pg_stat_activity`, `pg_stat_statements` and provider dashboards.
- Application counters for requests, failures, retries and latency.

Track at minimum:

```text
prisma_client_queries_total
prisma_pool_connections_open
prisma_pool_connections_busy
prisma_pool_connections_idle
prisma_pool_queries_waiting
prisma_pool_wait_duration
prisma_query_duration
prisma_errors_total{code}
```

Names differ by version and exporter. Use the installed integration's actual names; do not publish a dashboard against invented metric names. Where Prisma does not expose a value, derive it from the driver, pooler or database.

## Tracing

Prisma publishes an OpenTelemetry instrumentation package for supported versions. The shape is:

1. Register the Prisma instrumentation with the OpenTelemetry SDK before importing the client.
2. Propagate trace context through HTTP, queue and job boundaries.
3. Add database spans to the same trace as the request.
4. Record operation name, table/model and duration; do not record parameters.

```ts
// Pseudocode shape; confirm package and API for the installed version.
import { PrismaInstrumentation } from "@prisma/instrumentation";
import { NodeSDK } from "@opentelemetry/sdk-node";

const sdk = new NodeSDK({
  instrumentations: [new PrismaInstrumentation()],
});
sdk.start();
```

If the installed version does not support the package, instrument the request span and the driver, and correlate by trace ID in logs. Do not claim tracing exists because a dependency is present.

## Error codes

| Code | Meaning | Retryable | Typical response |
|---|---|---|---|
| `P1001` | Cannot reach the database | Sometimes, with backoff | 503; check network, DNS, database state |
| `P1002` | Database server timed out | Sometimes | 503; check load and timeouts |
| `P1008` | Operation timed out | Usually not automatically | 504; bound the query |
| `P1013` | Invalid database URL | No | Fail startup; fix configuration |
| `P1017` | Server closed the connection | Yes, with backoff | Reconnect; check pooler/idle settings |
| `P2024` | Timed out fetching a connection from the pool | Yes, with backoff | 503; reduce concurrency or pool pressure |
| `P2034` | Transaction conflict or deadlock | Yes, bounded retry | Retry the whole transaction with jitter |
| `P2002` | Unique constraint violation | No | 409 or domain conflict |
| `P2003` | Foreign key constraint violation | No | 409 or validation error |
| `P2025` | Required record not found | No | 404 or domain not-found |

Map codes to stable application error codes. Do not return the Prisma code, SQL text, table names or host names to clients; log them with a correlation ID.

Retry only recognized transient failures. Retry the whole unit of work, never a statement inside an aborted transaction. A connection error after an unknown commit is ambiguous: check the operation's idempotency before retrying.

## Alerting

Alert on symptoms that predict user impact, not on every error:

| Alert | Condition | First check |
|---|---|---|
| Pool saturation | Waiting clients or acquire time above budget | Concurrency, pool size, slow queries, leaks |
| Connection ceiling | Database connections near the effective limit | Replica count, other services, pooler |
| Connection errors | Rising `P1001`/`P1017` | Network, database health, pooler restart |
| Query latency | p95/p99 above the agreed budget | Slow query log, plan, locks |
| Transaction conflicts | Rising `P2034` | Hot rows, isolation, retry policy |
| Error budget | Error rate above the SLO | Error-code breakdown |

Thresholds come from the load test and the SLO, not from a template. A pool wait alert that fires at normal peak trains people to ignore it.

## Dashboards

A useful first dashboard has four rows:

1. **Traffic:** requests/sec, queries/sec, error rate by code.
2. **Latency:** p50/p95/p99 query and request duration.
3. **Pool:** open, busy, idle, waiting, acquire duration.
4. **Database:** connections by user/state, locks, replication lag, disk.

Correlate deploys, migrations and autoscaling events on the same timeline. Most Prisma incidents are visible as a step change at one of those events.

## Sources

- Prisma, *Logging* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/logging
- Prisma, *OpenTelemetry tracing* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/opentelemetry-tracing
- Prisma, *Error reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- PostgreSQL 19, *Monitoring Database Activity* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring.html
