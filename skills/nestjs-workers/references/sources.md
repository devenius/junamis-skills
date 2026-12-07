# Worker source register

## When to load this reference

Load when a claim about BullMQ, `@nestjs/bullmq`, `@nestjs/schedule`, microservice delivery or NestJS shutdown needs a version check, or when a review challenges a default and you need the official page and the date checked. This register covers documentation, not the project's installed packages.

## Version discovery

```bash
node -p "require('./node_modules/@nestjs/core/package.json').version"
node -p "require('./node_modules/@nestjs/bullmq/package.json').version" 2>/dev/null
node -p "require('./node_modules/@nestjs/bull/package.json').version" 2>/dev/null
node -p "require('./node_modules/bullmq/package.json').version" 2>/dev/null
node -p "require('./node_modules/bull/package.json').version" 2>/dev/null
node -p "require('./node_modules/@nestjs/schedule/package.json').version" 2>/dev/null
node -p "require('./node_modules/@nestjs/microservices/package.json').version" 2>/dev/null
node -p "require('./node_modules/ioredis/package.json').version" 2>/dev/null
```

Write the detected package and broker majors into the review. The NestJS documentation describes the current major and offers versioned pages; the project may be older. Broker defaults also change across majors, and a queue client version is not the broker version.

## Claim-to-source map

| Claim | Source | Checked |
|---|---|---|
| `@nestjs/bullmq` wraps BullMQ; `@nestjs/bull` wraps Bull, which is in maintenance mode | NestJS, *Queues* | 2026-12-07 |
| BullMQ and Bull persist jobs in Redis by default; current NestJS docs also document BullMQ pluggable backends such as PostgreSQL | NestJS, *Queues* | 2026-12-07 |
| `@Processor()` consumers extend `WorkerHost` and implement `process(job)`; BullMQ does not support `@Process('name')` | NestJS, *Queues* | 2026-12-07 |
| Job options include `attempts`, `backoff`, `jobId`, `removeOnComplete`, `removeOnFail`, `delay` and `priority` | NestJS, *Queues* | 2026-12-07 |
| BullMQ no longer accepts `repeat` in `Queue.add()`; use `Queue#upsertJobScheduler()` | NestJS, *Queues*; BullMQ, *Job schedulers* | 2026-12-07 |
| A BullMQ job with an existing `jobId` is not added | NestJS, *Queues* | 2026-12-07 |
| Without `attempts`, a failed BullMQ job is not retried; without `backoff`, it retries immediately | BullMQ, *Retrying failing jobs* | 2026-12-07 |
| Built-in BullMQ backoff is fixed or exponential; exponential delay is `2^(attempts-1) * delay`; jitter is 0–1 | BullMQ, *Retrying failing jobs* | 2026-12-07 |
| BullMQ rate limiting is global to the queue, not per process | BullMQ, *Rate limiting* | 2026-12-07 |
| BullMQ renews a job lock and marks a job stalled if renewal stops; a stalled job can be redelivered | BullMQ, *Stalled jobs* | 2026-12-07 |
| BullMQ `worker.close()` waits for active jobs; the TypeScript SDK has no built-in time-based abort | BullMQ, *Graceful shutdown* | 2026-12-07 |
| `QueueScheduler` is not needed from BullMQ 2.0 onward | BullMQ, *Graceful shutdown*; *Rate limiting* | 2026-12-07 |
| A job scheduler produces the next job only when the last one begins processing | BullMQ, *Job schedulers* | 2026-12-07 |
| `ScheduleModule.forRoot()` registers declarative jobs and should be imported once; extra imports register every job again | NestJS, *Task scheduling* | 2026-12-07 |
| Scheduled jobs start in `onApplicationBootstrap` | NestJS, *Task scheduling* | 2026-12-07 |
| The scheduler runs every job in every process; three instances run a nightly cron three times | NestJS, *Task scheduling* | 2026-12-07 |
| Current NestJS docs provide `@OnOneInstance()` and `@WithoutOverlapping()` from `@nestjs/locks` for multi-instance and overlap control | NestJS, *Task scheduling* | 2026-12-07 |
| `@Cron` options include `name`, `timeZone`, `utcOffset`, `waitForCompletion` and `disabled`; `waitForCompletion` skips ticks while a run is active | NestJS, *Task scheduling* | 2026-12-07 |
| `SchedulerRegistry` exposes named cron jobs, intervals and timeouts and their last/next dates | NestJS, *Task scheduling* | 2026-12-07 |
| `@nestjs/event-emitter` is in-process; it has no durability or cross-process delivery | NestJS, *Events* | 2026-12-07 |
| `ClientProxy.send()` returns a cold observable and has no default timeout; `emit()` returns a hot observable | NestJS, *Microservices* | 2026-12-07 |
| Multiple handlers for one event pattern run in parallel | NestJS, *Microservices* | 2026-12-07 |
| Microservice transports may support `gracefulShutdown` and `gracePeriod` (default 10000 ms) | NestJS, *Microservices* | 2026-12-07 |
| Shutdown hooks are disabled by default and must be enabled with `enableShutdownHooks()` | NestJS, *Lifecycle events* | 2026-12-07 |
| Shutdown order is `onModuleDestroy` → `beforeApplicationShutdown` → connections close → `onApplicationShutdown` | NestJS, *Lifecycle events* | 2026-12-07 |
| `app.close()` runs hooks but does not terminate the Node.js process if handles remain | NestJS, *Lifecycle events* | 2026-12-07 |
| Kubernetes sends `SIGTERM`, waits `terminationGracePeriodSeconds`, then sends `SIGKILL` | Kubernetes, *Pod lifecycle* | 2026-12-07 |
| OpenTelemetry defines messaging semantic conventions for producer and consumer spans | OpenTelemetry, *Semantic conventions for messaging* | 2026-12-07 |

## Version-sensitive statements

- **BullMQ defaults and APIs.** Stalled handling, scheduler methods, rate limiting and shutdown behavior change across majors. `QueueScheduler` is only relevant to old versions.
- **NestJS schedule helpers.** `@OnOneInstance` and `@WithoutOverlapping` appear in current docs and are not present in older majors. Do not use them without checking the installed package.
- **NestJS lifecycle.** Hook order is documented, but transport-specific close behavior differs. Verify the adapter or transporter.
- **Microservice options.** `gracefulShutdown`, `gracePeriod`, buffer limits and timeouts are transport- and version-specific.
- **Broker guarantees.** Redis-backed BullMQ is not the same as Kafka or RabbitMQ persistence. Read the chosen broker's documentation for its actual guarantee.
- **Go/Rust/Python SDK behavior.** Shutdown timeouts differ by SDK; the TypeScript statement does not apply to all clients.

## Rejected or unverified claims

| Claim | Status | Reason |
|---|---|---|
| "BullMQ gives exactly-once delivery" | False | At-least-once with dedupe; retries, stalls and crashes can duplicate |
| "A job ID makes the handler idempotent" | False | It suppresses an add while the job exists; the side effect still needs a key |
| "`@nestjs/event-emitter` survives a restart" | False | In-process only |
| "`@Cron` runs once across the cluster" | False | It runs in every process unless a single-owner rule is added |
| "`waitForCompletion` prevents overlap across pods" | False | It coordinates within one process only |
| "`worker.close()` always returns within a fixed timeout" | False for TypeScript | The SDK waits for active jobs; the application must impose a deadline |
| "A dead-letter queue exists automatically in BullMQ" | Misleading | Failed jobs are retained in the failed set; a separate DLQ is a pattern you build |
| "Microservice `send()` fails fast by default" | False | It has no default timeout; use the RxJS `timeout` operator |

## Source dates

All pages were read on 2026-12-07. Documentation can change without a visible version marker, so record the installed package version beside any default that a review depends on.

## Sources

- NestJS documentation, *Queues*: https://docs.nestjs.com/application/queues (checked 2026-12-07)
- NestJS documentation, *Task scheduling*: https://docs.nestjs.com/application/task-scheduling (checked 2026-12-07)
- NestJS documentation, *Events*: https://docs.nestjs.com/application/events (checked 2026-12-07)
- NestJS documentation, *Microservices*: https://docs.nestjs.com/microservices/basics (checked 2026-12-07)
- NestJS documentation, *Lifecycle events*: https://docs.nestjs.com/fundamentals/lifecycle-events (checked 2026-12-07)
- BullMQ documentation, *Retrying failing jobs*: https://docs.bullmq.io/guide/retrying-failing-jobs (checked 2026-12-07)
- BullMQ documentation, *Graceful shutdown*: https://docs.bullmq.io/guide/workers/graceful-shutdown (checked 2026-12-07)
- BullMQ documentation, *Stalled jobs*: https://docs.bullmq.io/guide/workers/stalled-jobs (checked 2026-12-07)
- BullMQ documentation, *Rate limiting*: https://docs.bullmq.io/guide/rate-limiting (checked 2026-12-07)
- BullMQ documentation, *Job schedulers*: https://docs.bullmq.io/guide/job-schedulers/ (checked 2026-12-07)
- BullMQ documentation, *Pausing queues*: https://docs.bullmq.io/guide/workers/pausing-queues (checked 2026-12-07)
- Kubernetes documentation, *Pod Lifecycle*: https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ (checked 2026-12-07)
- OpenTelemetry documentation, *Semantic conventions for messaging*: https://opentelemetry.io/docs/specs/semconv/messaging/ (checked 2026-12-07)
