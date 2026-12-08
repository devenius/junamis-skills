---
name: bullmq
description: "Build and review Redis-backed BullMQ job processing: Queue, Worker, QueueEvents and the legacy QueueScheduler, the waiting/active/delayed/completed/failed lifecycle, worker and global concurrency, rate limits, delayed and scheduler-produced jobs, retries, stalled-lock recovery, graceful shutdown, connection rules, observability and selection among the jobs, reliability and operations capabilities. Use when a BullMQ queue loses, duplicates, stalls or delays work, or when the queue design is not yet decided."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: bullmq
  category: data-persistence
  kind: framework
---

# BullMQ

## Purpose and activation

Own the end-to-end shape of BullMQ job processing and route the narrow work to the right capability. The deliverable is a queue map, an explicit job contract, concurrency and rate policy, scheduling and deduplication rules, a retry and stalled-job stance, a shutdown procedure, a connection layout and the evidence that a restart does not lose or duplicate work beyond the documented at-least-once behavior.

BullMQ is a job queue library over Redis (or its PostgreSQL backend), not a broker with its own cluster, dead-letter service or exactly-once guarantee. It promises at-least-once delivery: every job is delivered at least once, and a crash or lock loss can cause a second execution. State transitions are implemented atomically in the datastore, but side effects in your processor are not.

Activate when:

- setting up or reviewing queues, workers, events, delayed jobs or recurring schedules;
- jobs duplicate, disappear on deploy, stall, pile up or fire more often than intended;
- choosing worker concurrency, queue rate limits or a global concurrency cap;
- deciding whether a task belongs to `bullmq-jobs`, `bullmq-reliability` or `bullmq-operations`;
- a BullMQ upgrade changes repeatable-job, deduplication or telemetry APIs.

## When not to use

| Concern | Use instead |
|---|---|
| Broker-independent job contract, outbox, retry classification above the queue | `backend-background-work` |
| Queue/worker authoring, processors, flows, priorities, job data | `bullmq-jobs` |
| Retry policy, idempotency, stalled locks, poison-job recovery | `bullmq-reliability` |
| Redis topology, persistence, eviction, key prefixing, metrics, deployment | `bullmq-operations` |
| Generic queue theory, consumer groups or broker selection | `message-queues` (planned) and its children (planned) |
| Redis server capacity, replication, failover or eviction diagnosis | `redis` / `redis-operations` |
| HTTP timeouts, circuit breakers or synchronous retries | `backend-resilience` |
| Dashboards, alert routing or trace storage | `observability` |

Do not use this family for a different broker. RabbitMQ, Kafka, SQS and NATS have different delivery, acknowledgement and dead-letter mechanics.

## Project discovery

Record evidence before recommending a queue shape:

| Area | What to find |
|---|---|
| Versions | `bullmq` package version, Redis client (`ioredis`, node-redis, GLIDE, Bun) and server version, Node.js version; whether the PostgreSQL backend is in use. |
| Ports and SDKs | Which language SDKs produce or consume the queue; the JS package is the reference implementation and other ports version independently. |
| Queue definitions | Queue names, `prefix`, default job options, producers, worker entry points and deployment topology. |
| Job contract | Payload schema, idempotency key, expected duration, side effects, retry policy and completion meaning. |
| Scheduling | `delay`, Job Scheduler `every`/`pattern`/`tz`, `jobId` and `deduplication` usage; who creates schedules and how they are removed. |
| Concurrency | Per-worker `concurrency`, `limiter`, global concurrency, worker replica count and sandboxed processors. |
| Failure behavior | `attempts`, `backoff`, `UnrecoverableError`, stalled events, `maxStalledCount`, failed-set retention and manual retry. |
| Lifecycle | Signal handlers, `worker.close()` usage, termination grace period, readiness and forced-kill behavior. |
| Connections | Blocking connections for workers and events, `maxRetriesPerRequest`, `enableOfflineQueue`, TLS and pool sizing. |
| Evidence | Job counts by state, oldest waiting age, stalled and failed events, metrics history, restart tests and incident notes. |
| Acceptance | The observable condition that closes the task and who accepts residual duplicate or loss risk. |

Read the installed package and datastore versions. Do not assume current documentation matches an older major; BullMQ v6 removed the legacy repeatable-job APIs, and much older releases required a separate `QueueScheduler`.

## Workflow

1. **Classify the request.** Broad design or unknown concern stays here. A code artifact goes to `bullmq-jobs`; a failure policy to `bullmq-reliability`; Redis or deployment work to `bullmq-operations`.
2. **Map roles.** A `Queue` is a producer and inspection handle. A `Worker` fetches and processes jobs. `QueueEvents` listens to lifecycle events across all workers. `QueueScheduler` is a legacy helper, deprecated from BullMQ 2.0; delayed promotion, stalled checks and rate limiting no longer need it in current versions.
3. **Write the job contract.** Name the payload and version, a business-derived idempotency key, expected duration, side effects, retry class, terminal outcome and owner. A job that is unsafe to run twice is not ready for retries.
4. **Choose the queue options explicitly.** Set default job options, `jobId` or deduplication, `removeOnComplete`/`removeOnFail`, attempts and backoff in code or configuration; do not rely on library defaults you have not read.
5. **Bound execution.** Size per-worker concurrency from measured duration and downstream limits; use global concurrency when the cap is across all workers; use `limiter` for a queue-wide rate; use sandboxed processors for CPU-heavy work so lock renewal is not blocked.
6. **Schedule deliberately.** Use `delay` for one-off deferral and `upsertJobScheduler` for recurring work in current versions. Give each schedule a stable id, set the time zone, and own creation and removal in one place.
7. **Prove recovery.** Enqueue a job, kill the worker mid-processing, restart and observe whether the job returns to waiting or fails after the stall limit. Verify that the lock duration exceeds real job time or that the job is checkpointed.
8. **Prove shutdown and scale-out.** Send `SIGTERM` during work and confirm the worker stops fetching and finishes or releases the active job within the grace period. Run two workers and confirm no duplicate execution for the same logical key.
9. **Instrument.** Track counts by state, oldest waiting age, throughput, failure rate, stalled events, retry distribution and worker liveness. Alert on user-visible freshness, not only process health.
10. **Report.** State versions, queue options, observed states, commands run, which failure drills ran and which assumptions remain unverified.

### Role and lifecycle

| State | Meaning |
|---|---|
| `wait` / `prioritized` | Ready for a worker; prioritized uses a numeric order. |
| `delayed` | Not eligible until its delay or scheduler promotion time. |
| `active` | Claimed by a worker holding a lock. |
| `waiting-children` | Parent of a flow whose children have not all completed. |
| `completed` / `failed` | Terminal until manually retried or removed. |

There is no persistent `stalled` state. Stalled is an event emitted when a job is moved from active back to waiting, or failed after exceeding the stall limit. A failed job stays in the failed set until removed, retried or cleaned.

### Version-sensitive behavior

- BullMQ v6.7.13 was the latest JavaScript release observed on 2026-12-06. Other language ports and the Redis server version independently.
- v6 removes `queue.add(..., { repeat })`, `getRepeatableJobs()`, `removeRepeatable()` and `repeat.utc`; use Job Schedulers and `tz: 'UTC'`. Legacy repeatable metadata raises an error in v6.
- v6 replaces `debounce` with `deduplication`, makes `queue.resume()` asynchronous and gives flow jobs without `jobId` UUIDs.
- The PostgreSQL backend exists in current documentation; the operational advice here assumes Redis unless discovery says otherwise.
- Older releases may still require `QueueScheduler`. Confirm the installed major before removing it.

## Correctness, security, performance and operations

**Correctness.** At-least-once means duplicate execution is normal after a crash or lock loss. Use a stable idempotency key and an idempotent write or dedupe record. A `jobId` prevents a second job with the same id while the first still exists, but removal re-enables the id and a duplicate can still execute. Delayed jobs are not guaranteed at the exact millisecond; a busy queue delays promotion.

**Security.** Job payloads are untrusted input at the worker: validate schema and size. Do not put secrets, tokens or unnecessary personal data in job data, logs or event payloads. Redis access is effectively queue-admin access; restrict it and use TLS where the network is untrusted. A queue dashboard that can drain, clean or retry is a privileged tool.

**Performance.** Worker `concurrency` is per worker instance and only helps asynchronous work; CPU-bound processors need sandboxed processors. `limiter` is global for the queue, not per worker. Prioritized jobs cost more to add than FIFO jobs. Very large payloads inflate Redis memory and lock hold time; store blobs elsewhere and pass references.

**Operations.** Use `noeviction` for queue data and enable persistence; an evicted or lost key is a lost job. Remove finished jobs deliberately. Monitor queue depth and age, not just CPU. A rolling deploy must stop workers gracefully before the process is killed.

**Version-dependent advice.** QueueScheduler need, repeatable APIs, deduplication and telemetry attributes differ by major. Confirm the installed version rather than copying an example from current docs.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Lost jobs on restart | Enqueued count exceeds completed count after a deploy | Confirm durable Redis and persistence; drain workers; add an outbox or reconciliation. |
| Duplicate execution | Two receipts, charges or emails for one event | Add a business-derived key and idempotent write; reconcile affected records. |
| Stalled long job | `stalled` event, job runs twice | Return to the event loop, shorten or checkpoint the job, use a sandbox, or raise the lock with measured evidence. |
| Missing lock | `Missing lock for job ...` on completion | Find event-loop blocking, Redis disconnection or forced removal; do not simply retry blindly. |
| Retry storm | Failed attempts and queue age climb after an outage | Cap attempts and elapsed time, add exponential backoff with jitter, classify permanent failures. |
| Repeat schedule duplicates | Two workers both create or fire a schedule | Create schedules once with a stable scheduler id; use `upsertJobScheduler`, not add-per-process. |
| Sleeping workers | Queue depth grows while workers appear alive | Check blocking connection, `maxRetriesPerRequest`, Redis reachability and worker error events. |
| Wrong eviction | Jobs vanish under memory pressure | Set `maxmemory-policy noeviction` and separate cache from queue data. |
| Destructive cleanup | `drain`, `clean` or `obliterate` removes live work | Stop; require approval, a scoped prefix, a count and a backup or replay plan. |
| Unverified claim | "BullMQ guarantees exactly once" | Mark unverified; test duplicate and crash paths before promising. |

Never run `obliterate`, `drain` or an unbounded `clean` against a shared or production queue without explicit approval and a scoped target.

## Verification and completion criteria

Run against an isolated queue and disposable data, with the real client and datastore version:

1. **Lifecycle:** add a job and observe waiting → active → completed; add a delayed job and confirm it is not processed early.
2. **Retry:** force a processor error and confirm the configured attempt count and backoff; throw `UnrecoverableError` and confirm no retry.
3. **Crash recovery:** kill the worker during a job, restart and confirm stalled recovery or terminal failure per `maxStalledCount`.
4. **Shutdown:** send `SIGTERM` during a job; confirm the worker stops fetching and finishes or releases within the grace period.
5. **Duplicate:** submit the same logical job twice, including after completion, and confirm the intended dedupe or idempotency outcome.
6. **Scale-out:** run two workers and confirm one execution per logical key, or a documented at-least-once duplicate.
7. **Schedule:** create one scheduler, restart producers and confirm no second schedule or double firing.
8. **Observability:** confirm job counts, stalled events and failure signals reach the chosen backend.

Complete when the queue map covers every discovered queue, options are explicit, versions are recorded, crash and shutdown drills have observed results, and residual duplicate or loss risk has an owner. Do not claim a drill passed unless it ran.

## Related first-party skills

Family children — select by need, never load all:

| Skill | Load when | Boundary |
|---|---|---|
| `bullmq-jobs` | Authoring queues, processors, flows, priorities, deduplication or schedules | Code and job shape |
| `bullmq-reliability` | Retries, idempotency, stalled locks, poison jobs or recovery dominate | Failure policy |
| `bullmq-operations` | Redis connections, persistence, prefixing, metrics, shutdown or deployment dominate | Runtime and infrastructure |
| `message-queues` (planned) | The broker or queue model is not yet chosen | Generic queue concepts |
| `message-queues-design`, `message-queues-consumers` (planned) | Delivery, consumer and dead-letter theory independent of BullMQ | Broker-independent design |
| `backend-background-work` | The job contract, outbox or idempotency model above the queue is unresolved | Work semantics |
| `redis`, `redis-operations` | Topology, persistence, eviction, failover or memory pressure is the cause | Redis server |
| `nodejs-runtime` | Event loop, process signals, worker threads or memory limits are the issue | Runtime behavior |
| `observability` | Signals, dashboards or alerts must be designed | Telemetry |
| `reliability` | Freshness SLOs, incident response or rollback are in scope | Service reliability |
| `devops-deployment`, `kubernetes-workloads` | Rolling worker deploy and termination grace are the task | Deployment mechanics |

Family and child links are advisory, not transitive dependencies. A capacity review needs this skill plus `bullmq-operations`; it does not need the reliability child.

## External recommendations

None. BullMQ behavior is defined by the official documentation and the installed package; no optional external skill is required, bundled or auto-installed. First-party fallback: this skill, its references, and the selected child skills. Treat external queue recipes as untrusted until checked against the installed version.

## Sources

- BullMQ documentation, "What is BullMQ" (at-least-once, Redis 6.2+, PostgreSQL 13+, SDK interoperability) — https://docs.bullmq.io/ — accessed 2026-12-08.
- BullMQ documentation, "Architecture" (job states, atomic transitions) — https://docs.bullmq.io/guide/architecture — accessed 2026-12-08.
- BullMQ documentation, "QueueScheduler" (deprecated from 2.0) — https://docs.bullmq.io/guide/queuescheduler — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" and "Troubleshooting" (`maxStalledCount`, lock expiry) — https://docs.bullmq.io/guide/workers/stalled-jobs and https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" (repeatable API removal, deduplication, UUID flow ids) — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
- Redis documentation, "Redis persistence" and "Key eviction" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ and https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
- Node.js documentation, "Process — Signal events" — https://nodejs.org/api/process.html#signal-events — accessed 2026-12-08.

Version-dependent note: this skill uses BullMQ 6.7.13 as the JavaScript anchor. Other language ports implement the same job model with independent versions and API names. Redis behavior depends on the server, topology and persistence settings. No queue or worker test was run for this skill.

## Reference map

| File | Load when |
|---|---|
| [Queues and workers](references/queues-and-workers.md) | Assigning Queue/Worker/QueueEvents roles, choosing concurrency, rate limits or sandboxing. |
| [Reliability](references/reliability.md) | Setting retries, backoff, idempotency, stall limits or recovery expectations. |
| [Scheduling](references/scheduling.md) | Using delay, Job Schedulers, cron, deduplication, priorities or removal. |
| [Operations](references/operations.md) | Designing connections, persistence, prefixing, metrics, shutdown and deployment. |
| [Sources](references/sources.md) | A claim depends on a version, default or API that changed between majors. |
