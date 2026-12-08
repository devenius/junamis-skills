# Queues, workers and events

## When to load this reference

Load when assigning BullMQ roles, choosing per-worker versus global concurrency, adding a queue rate limit, moving CPU-heavy work to a sandboxed processor, or explaining why a queue appears to have no consumer. Load it before changing concurrency or adding a second event listener.

## Role assignment

| Class | Purpose | Connections | Runs where |
|---|---|---|---|
| `Queue` | Add jobs, inspect counts and jobs, pause, retry, clean | One normal connection; may be shared by several producers | Web process, API, CLI, scheduler job |
| `Worker` | Fetch and execute jobs, renew locks, emit local events | At least one normal plus a blocking connection; duplicates the client internally | Dedicated worker process or deployment |
| `QueueEvents` | Receive lifecycle events from every worker on the queue | Blocking connection; own process recommended | One or a few listeners, not per request |
| `FlowProducer` | Add a parent with children across queues | Normal connection | Producer side |
| `QueueScheduler` | Legacy promotion and stalled checking | Deprecated from BullMQ 2.0 | Only older releases |

A web request must not construct a `Worker`. A worker must not share a request-scoped Redis client that is closed at the end of the request. `QueueEvents` is not a metrics system; it is an event stream whose delivery is tied to the listener being connected.

## Job lifecycle

1. `add` writes the job and its state atomically.
2. The job waits in `wait`, `prioritized` or `delayed`.
3. A worker moves it to `active` and acquires a lock.
4. The processor runs; the worker renews the lock in the background.
5. Success moves it to `completed`; a thrown `Error` moves it to `failed` or schedules a retry.
6. A flow parent stays in `waiting-children` until every child completes.

`completed` and `failed` are sets, not permanent archives. Configure `removeOnComplete` and `removeOnFail` or the sets grow without bound. Removing a job also removes its `jobId` uniqueness, so a later add with the same id is accepted.

## Concurrency

- `concurrency` is per `Worker` instance. Two workers with concurrency 10 can run 20 jobs if no global cap exists.
- Concurrency helps asynchronous I/O. It does not make a synchronous CPU loop parallel; it only interleaves work at await points.
- Multiple worker processes are the recommended scale-out shape: they add availability as well as parallelism.
- `queue.setGlobalConcurrency(n)` caps active jobs across all workers for that queue. A worker's local concurrency can be higher but never exceeds the global cap.
- `worker.concurrency` can be changed at runtime in the JS SDK; record why and who changes it.

Estimate concurrency from Little's law: `concurrency ≈ target throughput × mean job duration`. Then cap it by the downstream connection pool, API quota and memory per job. Measure before and after; a higher number is not an improvement by itself.

## Rate limiting

```ts
const worker = new Worker('paint', processor, {
  connection,
  limiter: { max: 10, duration: 1000 },
});
```

- `limiter` is global for the queue, not per worker. Ten workers still share the same allowance.
- Rate-limited jobs remain in `wait`; they are not failed and do not consume an attempt through the limiter path.
- For a downstream `429`, call `worker.rateLimit(duration)` and throw `RateLimitError`. The job returns to wait without being marked failed.
- A manual `RateLimitError` loop can ignore attempts. If the downstream stays limited forever, check `job.attemptsStarted` and fail terminally at the policy limit.
- Do not use the limiter as a substitute for idempotency or for a provider's own quota accounting.

## Sandboxed processors

Use a processor file or worker thread when the job is CPU-bound, uses a blocking native library, or risks keeping the event loop busy past lock renewal.

```ts
const worker = new Worker('resize', path.join(__dirname, 'resize.js'), {
  connection,
  useWorkerThreads: true,
});
```

Sandboxing isolates the processor from lock renewal, but it is not a security sandbox. Validate input and restrict filesystem and network access as for any other process. Keep sandbox concurrency sane: each sandbox has memory and startup cost.

## Event handling

- Worker events (`completed`, `failed`, `stalled`, `drained`) are local to that worker.
- `QueueEvents` receives events from all workers, addressed by `jobId`. It is the right place for audit or fan-out, not for acknowledging work.
- Event handlers must be idempotent and fast. A slow handler can delay event consumption; a throwing handler can lose the signal for that consumer.
- Do not use events as the source of truth for whether a job ran. Read job state and your own side-effect record.
- `drained` means the worker has no more jobs at that instant, not that the queue will stay empty.

## Decision table

| Need | Choice | Trade-off |
|---|---|---|
| Parallel I/O within one process | Raise `concurrency` | Memory and downstream connections per process |
| Higher availability and throughput | More worker replicas | More Redis connections and duplicate-risk surface |
| Cap across all replicas | Global concurrency | A single queue-wide setting to operate |
| Protect a third-party API | `limiter` or manual `RateLimitError` | Throughput intentionally reduced |
| CPU-heavy work | Sandboxed processor | Process or thread overhead, harder debugging |
| Cross-worker lifecycle feed | `QueueEvents` | Extra blocking connection and event lag |

## Checklist

- [ ] Each class runs in the process that owns its lifecycle.
- [ ] Worker and event connections are separate from request-scoped clients.
- [ ] Concurrency has a measured basis and a downstream cap.
- [ ] Rate limits are global where the dependency is global.
- [ ] CPU-bound processors are sandboxed or chunked.
- [ ] Removal policy is explicit for completed and failed jobs.
- [ ] Event handlers are bounded and do not decide job success.

## Sources

- BullMQ documentation, "Connections" — https://docs.bullmq.io/guide/connections — accessed 2026-12-08.
- BullMQ documentation, "Concurrency" — https://docs.bullmq.io/guide/workers/concurrency — accessed 2026-12-08.
- BullMQ documentation, "Rate limiting" — https://docs.bullmq.io/guide/rate-limiting — accessed 2026-12-08.
- BullMQ documentation, "Sandboxed processors" — https://docs.bullmq.io/guide/workers/sandboxed-processors — accessed 2026-12-08.
- BullMQ documentation, "Events" — https://docs.bullmq.io/guide/events/ — accessed 2026-12-08.
- BullMQ documentation, "Global concurrency" — https://docs.bullmq.io/guide/queues/global-concurrency — accessed 2026-12-08.
