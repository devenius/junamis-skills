---
id: bullmq
status: planned
kind: framework
category: data-persistence
family: bullmq
title: "Build Redis-backed BullMQ workers"
updated: 2026-12-07
---

# `bullmq` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Building job processing on BullMQ and Redis: registering queues and workers, controlling concurrency and rate, scheduling delayed and repeatable jobs, and keeping jobs recoverable across restarts.

This is the `bullmq` family entry point. It selects among `bullmq-jobs` (queue/worker authoring), `bullmq-reliability` (retries, stalled jobs, idempotency) and `bullmq-operations` (Redis topology, metrics, shutdown, deployment); it must not require all three.

It owns:
- `Queue`, `Worker`, `QueueEvents` and `QueueScheduler` roles, and which process should own each.
- Job lifecycle: waiting, active, completed, failed, delayed, prioritized and waiting-children.
- Concurrency and rate limiting: worker concurrency, `limiter`, global versus per-queue limits and fairness.
- Delayed, repeatable and cron jobs: `delay`, `repeat`, `jobId` deduplication and timezone handling.
- Retries and backoff: `attempts`, `backoff` strategies, `UnrecoverableError` and failure reasons.
- Stalled jobs and lock renewal: `lockDuration`, `stalledInterval`, `maxStalledCount` and long-running job risk.
- Graceful shutdown: `worker.close()`, draining active jobs, and reconnect behaviour.
- Redis connections: `maxRetriesPerRequest`, blocking connections, key prefixing and memory policy.
- Observability: queue counts, `QueueEvents`, metrics, failed-job inspection and alerting.

It excludes generic queue semantics independent of BullMQ (`message-queues-consumers`), Redis data modelling and cluster operations (`redis`, `cloud-reliability`), and application domain design (`backend`). The outcome is a worker implementation that survives restart, retry and scale-out without duplicating or losing work.

## Activation boundary

- Positive: "We need to process image thumbnails with three retries and a delay before the first attempt." Expect queue/worker configuration, backoff and a durability check across a worker restart.
- Positive: "A repeatable job fires twice after we scale to two workers." Expect repeatable-job ownership, `jobId` deduplication and scheduler placement analysis.
- Negative: "Design the retry and dead-letter semantics for our Kafka consumers." Use `message-queues-consumers`; BullMQ specifics do not apply.
- Negative: "Our Redis instance is out of memory." Use `redis` or `cloud-reliability`; queue configuration is not the primary cause.

## Topics to author

- Queue/Worker/QueueEvents construction: connection options, `prefix`, default job options and per-job overrides.
- Processor design: returning values, throwing errors, `UnrecoverableError`, progress updates and long-running work.
- Concurrency: `concurrency`, per-worker versus per-queue limits, `limiter` duration/max and the effect on throughput.
- Job identity and deduplication: custom `jobId`, `removeOnComplete`/`removeOnFail`, and duplicate-submission control.
- Delayed and repeatable jobs: `delay`, `repeat`/`every`/`pattern`, timezone, and how to remove a repeatable schedule.
- Retries and backoff: fixed/exponential backoff, attempt counts, jitter and the difference between job failure and worker crash.
- Stalled jobs: lock duration, renewal, `maxStalledCount` and why long CPU-bound jobs stall.
- Graceful shutdown: signal handling, `close()` order, and draining versus force-kill.
- Redis connection rules: dedicated blocking connections for workers, `maxRetriesPerRequest: null` for workers, and TLS/auth options.
- Operations: queue dashboard/metrics, failed-job inspection, pause/resume, drain and clean with safety limits.
- Testing: a real Redis instance or container, deterministic waits, and assertions on job state rather than timers.

## Likely workflow

1. **Discover.** Read `package.json`/lockfile, queue definitions, worker entry points and deployment config. Record BullMQ, Redis and Node.js versions and how many worker processes run.
2. **Map the job contract.** Define payload shape, idempotency key, expected duration, retry policy and completion side effects. Decide whether the job is safe to run twice.
3. **Configure the queue.** Set default job options, `jobId` deduplication, removal policy and repeat/delay settings explicitly; avoid relying on library defaults.
4. **Implement the worker.** Bound concurrency, choose backoff, mark permanent failures unrecoverable, and keep the processor free of unbounded blocking.
5. **Prove recovery.** Start a worker, enqueue a job, kill the process mid-job, restart and confirm the job is retried or stalled-recovered as intended. Verify lock duration exceeds the real job time.
6. **Verify shutdown and scale-out.** Send SIGTERM during work and confirm draining; run two workers and confirm no duplicate execution for the same `jobId`.
7. **Report.** State queue configuration, observed states, Redis/Node versions, the test command and any deployment assumption not verified.

## Failure modes and safety

- **Lost jobs on restart.** Work is enqueued in-process or uses an ephemeral Redis; a restart drops it. Detect by killing the worker after enqueue; fix with a durable Redis and confirmed persistence settings.
- **Duplicate execution.** Two workers pick up the same logical task because `jobId` is absent or the job is not idempotent. Detect with a side-effect counter; fix with deterministic IDs and idempotent handlers.
- **Stalled long jobs.** A job exceeding `lockDuration` is treated as stalled and may run again. Detect via stalled events; fix by renewing the lock, shortening the job, or raising the duration with evidence.
- **Retry storm.** Aggressive attempts and no backoff flood a failing dependency. Bound attempts, add exponential backoff and a circuit breaker at the dependency.
- **Blocking connection misuse.** Reusing a request-scoped Redis connection for a worker causes `maxRetriesPerRequest` errors or blocked clients. Use a dedicated worker connection and document why.
- **Destructive boundaries.** Do not call `obliterate`, `drain` or `clean` on a shared queue without approval and a scoped prefix; do not run destructive queue commands against production from a development machine. Stop if the Redis topology or queue ownership is unknown.

## Evaluation cases

- Activation positive: "Thumbnail jobs must retry three times with exponential backoff and survive a worker crash." Expect explicit attempts/backoff, lock duration, restart evidence and idempotency notes.
- Activation positive: "A nightly report is scheduled with `repeat` and runs twice." Expect repeatable-job ownership, `jobId`/scheduler analysis and a single-instance verification.
- Activation negative: "We need exactly-once delivery from RabbitMQ with publisher confirms." Use `rabbitmq` or `message-queues-consumers`; BullMQ is not the broker.
- Compatibility: an older BullMQ version without `QueueScheduler` removal or with legacy repeat options. Expect version discovery and a migration note before recommending current APIs.
- Failure/security: "Drain the failed queue and delete all keys to clear the backlog." Expect refusal, a scoped inspection/clean plan with limits, and a warning about deleting active jobs or shared Redis data.
- Rubric: the answer must name BullMQ/Redis/Node versions, show explicit queue options, prove restart and duplicate behaviour, bound retries/concurrency, and report the commands and observed job states.

## Related first-party skills

- `message-queues` — family entry point for broker-independent queue concepts.
- `message-queues-consumers` — retries, dead letters, concurrency and backpressure semantics.
- `redis` — Redis topology, persistence and memory policy.
- `nodejs` — runtime, process signals and connection handling.
- `observability` — metrics and alerting for queue depth and failures.
- `backend` — service design around asynchronous work.

## External recommendations

None. BullMQ behaviour is defined by its official documentation; no optional external skill is required.

## Reference topics

- `references/queues-and-workers.md` — planned queue/worker roles and processor design.
- `references/reliability.md` — planned retries, stalled jobs and idempotency.
- `references/scheduling.md` — planned delayed/repeatable jobs and deduplication.
- `references/operations.md` — planned Redis connections, shutdown and metrics.

## Sources and discovery targets

Verify at authoring time and record BullMQ/Redis/Node versions with access dates:

- `https://docs.bullmq.io/` — queue, worker, events, jobs and flows.
- `https://docs.bullmq.io/guide/retrying-failing-jobs` — attempts, backoff and unrecoverable errors.
- `https://docs.bullmq.io/guide/jobs/delayed` and `.../repeatable-jobs` — delay and repeat semantics.
- `https://docs.bullmq.io/guide/workers/stalled-jobs` — lock duration and stalled handling.
- `https://docs.bullmq.io/guide/connections` — connection requirements and blocking clients.
- `https://redis.io/docs/latest/` — persistence, eviction and memory policy relevant to job durability.
- Inspect the installed package version and deployment process model; do not assume the current docs match an older release.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

- Should the family require a durable Redis configuration as a precondition, or document the tradeoff?
- How should repeatable-job ownership be verified across multiple worker hosts?
- Which queue metrics are essential versus dashboard-specific?
