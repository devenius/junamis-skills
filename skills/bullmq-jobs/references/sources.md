# BullMQ jobs sources and API notes

## When to load this reference

Load when an example uses an option or method you have not verified, when porting code between BullMQ versions or language SDKs, or when a review needs the exact source behind a queue-authoring claim.

## Verified API anchors

| API or rule | Status in the checked docs | Note |
|---|---|---|
| `new Queue`, `new Worker`, `new QueueEvents` | Current | Connection options required for a worker |
| `queue.add(name, data, opts)` | Current | Prefer a documented job name and payload schema |
| `queue.addBulk` | Current | Bounded batches; not a flow |
| `FlowProducer.add` | Current | Parent stays in `waiting-children` |
| `job.updateProgress` | Current | Best-effort, not a checkpoint |
| `job.retry` | Current | Only completed or failed jobs |
| `UnrecoverableError` | Current | Skips retries |
| `RateLimitError` | Current | Moves the job to wait without consuming an attempt |
| `queue.upsertJobScheduler` | Current | Replaces legacy repeatable APIs in v6 |
| `queue.getJobSchedulers` / `removeJobScheduler` | Current | Manage recurring work |
| `queue.pause` / `worker.pause` | Current | Active jobs continue |
| `worker.close()` | Current | Waits for active jobs in the JS SDK |
| `deduplication: { id }` | Current | Replaces `debounce` in v6 |
| Job data JSON round trip | Documented | Class prototypes, `BigInt`, `Map`, `Set` do not survive |

Every option above still needs a version check against the installed package. A method present in current docs may be absent or renamed in an older major or another language port.

## Version gates

| Version | Authoring impact |
|---|---|
| Pre-2.0 | `QueueScheduler` is part of the runtime; do not omit it |
| 2.x–5.x | Scheduler class not required; v5 retains legacy `repeat` options |
| 5.x | Job Schedulers available; legacy repeatable jobs still stored |
| 6.x | `add(..., { repeat })`, `getRepeatableJobs`, `removeRepeatable`, `removeRepeatableByKey` and `repeat.utc` removed |
| 6.x | `debounce` removed; deduplication is the replacement |
| 6.x | `queue.resume()` must be awaited |
| 6.x | Flow jobs without `jobId` receive UUIDs |
| 6.x | Requires Node.js 14.18.0 or newer per the migration page |

## Serialization rules

`JSON.stringify` on add and `JSON.parse` on process mean:

- no functions, symbols or `undefined` values;
- `BigInt` throws;
- `Date` becomes a string;
- `Map` and `Set` become `{}`;
- class instances lose methods and prototypes;
- circular structures fail.

Validate the parsed payload with the project's schema library at the worker boundary. The TypeScript type parameter describes the JSON shape, not a runtime class.

## Scheduling rules

- Delay is milliseconds and is a lower bound.
- A scheduler produces the next job when the current one begins processing.
- A busy queue can run less frequently than the nominal interval.
- Cron field count differs by SDK; do not copy a JS six-field expression into a five-field port.
- Legacy repeatable metadata is not compatible with v6.

## Review questions

1. Is the payload versioned and validated?
2. Is the side effect idempotent, or is the job assumed to run once?
3. Are concurrency and rate limits explicit and justified?
4. Is the schedule created exactly once?
5. Does a duplicate add create duplicate work?
6. Is the worker's shutdown awaited?
7. Are old and new workers compatible during rollout?
8. Was any queue test actually executed?

## Sources

- BullMQ documentation, "Quick start" and "Queues" — https://docs.bullmq.io/quick-start and https://docs.bullmq.io/guide/queues/ — accessed 2026-12-08.
- BullMQ documentation, "Workers" — https://docs.bullmq.io/guide/workers/ — accessed 2026-12-08.
- BullMQ documentation, "Job data" — https://docs.bullmq.io/guide/jobs/job-data — accessed 2026-12-08.
- BullMQ documentation, "Flows" — https://docs.bullmq.io/guide/flows/ — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Deduplication" — https://docs.bullmq.io/guide/jobs/deduplication — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
