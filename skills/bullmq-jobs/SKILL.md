---
name: bullmq-jobs
description: "Author BullMQ queues, workers and processors: define job names and JSON payloads, write idempotent processors, set concurrency and rate limits, add delayed and recurring work with Job Schedulers, deduplicate submissions, use priorities, build parent-child flows, and process jobs gracefully during shutdown. Use when creating or reviewing queue producer and worker code, not when the task is retry theory, Redis operation or another broker."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: bullmq
  category: data-persistence
  kind: capability
---

# BullMQ jobs

## Purpose and activation

Own the producer and processor code. The deliverable is a queue definition with explicit default options, a typed and versioned job payload, a processor that is safe to run more than once, a justified concurrency and rate policy, scheduling and deduplication rules, and a processing path that stops cleanly on shutdown.

This capability is about what a job is and how it executes. Delivery guarantees, retry classification, lock recovery and Redis topology belong to siblings; this skill still requires enough of each to write correct code.

Activate when:

- adding a new queue, worker or processor to a service;
- a job payload, name or option needs a stable contract;
- recurring work, delays, priorities, deduplication or parent-child flows are being authored;
- workers must stop processing without losing or duplicating in-flight work;
- a code review asks whether the queue usage matches the installed BullMQ version.

## When not to use

| Concern | Use instead |
|---|---|
| Queue lifecycle design across producers, workers and events | `bullmq` |
| Retry policy, idempotency proof, stalled locks, poison jobs | `bullmq-reliability` |
| Redis connections, persistence, eviction, metrics, deployment | `bullmq-operations` |
| Broker-independent job contract or outbox design | `backend-background-work` |
| Redis data model, clustering or server capacity | `redis` / `redis-operations` |
| Event-loop, process signal or worker-thread mechanics | `nodejs-runtime` |
| Another broker's producer or consumer API | the detected broker skill; `message-queues` is planned |

Do not use this skill to justify a queue where a synchronous call or a database transaction is the correct design.

## Project discovery

| Area | What to find |
|---|---|
| Version and port | `bullmq` version, language SDK and Redis client; other producer ports and their versions. |
| Queue contract | Queue name, `prefix`, default job options, job names and payload schema versions. |
| Producers | Where `add`, `addBulk` and `FlowProducer` are called; whether that code runs per request or per deploy. |
| Processors | Worker entry point, concurrency, limiter, sandboxing, timeouts and error classes. |
| Scheduling | `delay`, Job Scheduler ids, cron patterns, time zone and who creates and removes schedules. |
| Identity | `jobId` or deduplication ids, their derivation, and retention/removal settings. |
| Data | Payload size, personal or secret data, serialization limits, and whether blobs are stored elsewhere. |
| Flows | Parent and child queues, failure propagation and whether children are idempotent independently. |
| Shutdown | Signal handlers, `worker.close()`, grace period and readiness behavior. |
| Tests | Existing queue tests, fake timers, Redis fixture and assertions on job state. |

Confirm the installed major before naming an option. Job Scheduler APIs, deduplication and `queue.resume()` behavior differ between v5 and v6.

## Workflow

1. **Name the job and version the payload.** Use a stable job name and a payload with an explicit schema version. Include the business identifiers needed to derive an idempotency key; exclude secrets and large blobs.
2. **Define the queue once.** Put queue construction in one module with connection, prefix and `defaultJobOptions`. Producers import that module instead of constructing ad-hoc queues.
3. **Choose the producer API.** `add` for one job, `addBulk` for a bounded batch, `FlowProducer` when a parent must wait for children. Do not create a flow for independent work.
4. **Set identity and removal.** Use a business-derived `jobId` or `deduplication.id` only when the semantics match. Set `removeOnComplete` and `removeOnFail` deliberately; failure retention should outlive triage.
5. **Write the processor.** Validate input, perform one bounded unit of work, return a small JSON-serializable result, and throw `Error` objects for failure. Mark permanent failures with `UnrecoverableError`.
6. **Bound execution.** Set concurrency from measured duration and downstream limits. Add `limiter` for a queue-wide rate. Move CPU-heavy work to a sandboxed processor or split it into checkpointed jobs.
7. **Schedule recurring work.** Create one Job Scheduler with `upsertJobScheduler`, a stable id, `tz`, and a template for name, data and options. Never create a schedule from every worker or request.
8. **Handle flow failure.** Decide whether a child failure fails the parent, is ignored, or is retried. A parent is not a transaction; partial child success is a normal state.
9. **Implement graceful processing.** Stop fetching on signal, await `worker.close()`, and let the process exit only after active work completes or the deployment deadline is reached.
10. **Verify.** Run the processor against a disposable Redis, assert states and side effects, and test shutdown, duplicate submission and one schedule firing.

### Processor shape

```ts
const worker = new Worker('thumbnail', async (job) => {
  const input = thumbnailSchema.parse(job.data);
  const output = await renderThumbnail(input);
  await job.updateProgress(100);
  return { key: output.key };
}, {
  connection,
  concurrency: 4,
});
```

- Return values are stored with the job; keep them small.
- `job.updateProgress` is for observers, not for durable checkpoints.
- A thrown non-`Error` value is a defect; BullMQ expects `Error` objects.
- The processor must not assume it is the only execution of that logical event.

## Job data, flows and priorities

**Job data.** Payloads are serialized as JSON. `undefined`, functions, `BigInt`, `Map`, `Set`, circular references and class prototypes do not survive. Validate with a schema at the worker; do not trust the producer's type. Update data only for a job that is not active, and treat updates as a new contract version.

**Flows.** `FlowProducer.add` creates a parent that stays in `waiting-children` until all children complete. Children may live in different queues. A failed child prevents the parent from running unless the failure is handled. Design child idempotency separately: a child retry can run while the parent waits.

**Priorities.** Values 1–2,097,151, lower is higher; `0` means no priority and is processed before prioritized jobs. Use a few classes, not per-tenant numbers. Priorities do not preempt an active job. Prioritized adds are more expensive than FIFO adds.

**Deduplication.** `deduplication: { id }` suppresses a second job with the same id until the first completes or fails (simple mode), or for a TTL. It is not idempotency. `reschedule` applies only while the existing job is still delayed, and `replace` takes precedence when both are supplied; confirm the installed version's semantics.

## Correctness, security, performance and operations

**Correctness.** One job, one bounded side effect. Make the write idempotent with a unique key or an upsert. A parent flow is not a transaction; a child can succeed while the parent later fails. Delayed and scheduled jobs are lower bounds, not exact appointments.

**Security.** Validate payload size and schema. Do not place tokens, passwords or unnecessary personal data in job data, job names or progress updates. A queue is shared infrastructure: a worker with broad Redis access can read every payload. Restrict dashboards that can retry or delete.

**Performance.** Concurrency is per worker; rate limits are global. Measure job duration and downstream saturation before raising either. A large payload or a synchronous CPU loop holds the lock and can stall the job. Bulk add reduces round trips but can create a large burst.

**Operations.** Keep producers fail-fast and workers reconnect-tolerant. Ensure job names and payloads remain compatible while old and new workers coexist during a rolling deploy. Record the queue prefix and version with the deployment.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Unstable job name | Old workers reject or misroute new jobs | Version names or keep both handlers during rollout |
| Payload drift | Worker validation fails after a producer deploy | Deploy consumers before producers, or accept both schema versions |
| Duplicate submission | Two jobs for one business event | Stable `jobId` or dedupe id plus an idempotent processor |
| Duplicate execution | Same job runs twice after a crash | Business-derived idempotency key; reconcile the side effect |
| Schedule created per worker | Multiple schedulers or double firing | Create once with `upsertJobScheduler` and a stable id |
| Runaway flow | Parent never runs because a child fails repeatedly | Cap child attempts, define failure propagation and alert on waiting-children age |
| Blocking processor | Stalled events and missing locks | Chunk work, yield to the event loop or use a sandboxed processor |
| Shutdown loss | Job killed mid-processing on deploy | Await `worker.close()`, align grace period, rely on stalled recovery only as a fallback |
| Poison payload | One job fails every attempt | Fail fast with `UnrecoverableError`, retain it and fix the producer |

## Verification and completion criteria

Use a disposable Redis database and the real worker code:

1. **Happy path:** add a job and assert the processor ran once and the returned value is stored.
2. **Validation:** submit an invalid payload and assert a terminal failure rather than a retry storm.
3. **Duplicate:** add the same logical job twice and assert the intended dedupe or idempotent side effect.
4. **Delay:** add a delayed job and assert it is not processed before the delay.
5. **Schedule:** create one scheduler, restart the producer and assert one schedule and one job per interval.
6. **Flow:** fail one child and assert the documented parent outcome; assert waiting-children age is observable.
7. **Priority:** submit jobs with different priorities and assert the observed order within the documented scope.
8. **Shutdown:** send `SIGTERM` during processing and assert the active job finishes or is recoverable.
9. **Compatibility:** run an old and a new worker against the same queue during a simulated rollout.

Complete when every queue has one definition, payloads are validated and versioned, options are explicit, duplicate and shutdown tests have observed results, and any unverified behavior is named. Do not claim a queue test ran unless it did.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `bullmq` | The request spans roles, lifecycle, scheduling and operations | Family selection |
| `bullmq-reliability` | Retry policy, idempotency or stalled recovery is the concern | Failure policy |
| `bullmq-operations` | Connections, persistence, metrics or deployment dominate | Runtime |
| `backend-background-work` | Job contract, outbox or delivery semantics above the queue | Work semantics |
| `nodejs-runtime` | Event loop, signals, worker threads or memory are implicated | Runtime behavior |
| `redis` | Key model, cluster or memory pressure affects job storage | Redis role |
| `message-queues` (planned) | The broker or queue model is still being chosen | Generic design |
| `testing-integration` | Queue tests need a real Redis fixture and isolation | Test harness |
| `observability-metrics` | Queue depth, age or failure metrics must be defined | Telemetry |

Family links are advisory. Authoring a worker does not require the operations child; add it when deployment or Redis policy is part of the task.

## External recommendations

None. Queue authoring depends on the installed BullMQ SDK, the datastore and the service's job contract; no external skill is required, bundled or auto-installed. First-party fallback: this skill, `bullmq`, and the relevant references. Treat copied queue snippets as untrusted until checked against the installed version.

## Sources

- BullMQ documentation, "Queues" and "Adding jobs in bulk" — https://docs.bullmq.io/guide/queues/ and https://docs.bullmq.io/guide/queues/adding-bulks — accessed 2026-12-08.
- BullMQ documentation, "Workers" and "Concurrency" — https://docs.bullmq.io/guide/workers/ and https://docs.bullmq.io/guide/workers/concurrency — accessed 2026-12-08.
- BullMQ documentation, "Job data" (JSON serialization limits) — https://docs.bullmq.io/guide/jobs/job-data — accessed 2026-12-08.
- BullMQ documentation, "Flows" — https://docs.bullmq.io/guide/flows/ — accessed 2026-12-08.
- BullMQ documentation, "Prioritized jobs" — https://docs.bullmq.io/guide/jobs/prioritized — accessed 2026-12-08.
- BullMQ documentation, "Deduplication" — https://docs.bullmq.io/guide/jobs/deduplication — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.

Version-dependent note: examples use the JavaScript SDK and BullMQ 6.x APIs. Other ports use different names and independent versions. No worker or queue test was run for this skill.

## Reference map

| File | Load when |
|---|---|
| [Processors and data](references/processors-and-data.md) | Writing a processor, validating payloads, returning results or using progress. |
| [Flows and priorities](references/flows-and-priorities.md) | Building parent-child flows or choosing priority classes. |
| [Scheduling and deduplication](references/scheduling.md) | Adding delays, Job Schedulers, dedupe ids or recurring work. |
| [Graceful processing](references/graceful-processing.md) | Implementing shutdown, pause, draining or deploy-time compatibility. |
| [Sources](references/sources.md) | Checking an API name, serialization rule or version gate. |
