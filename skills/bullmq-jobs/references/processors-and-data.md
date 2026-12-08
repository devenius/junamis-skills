# Processors and job data

## When to load this reference

Load when writing or reviewing a worker processor: input validation, return values, progress, error types, concurrency shape, sandboxing or payload design. Load it when a processor works locally but fails under load or after a deploy.

## Processor contract

A processor receives one `Job` and returns a JSON-serializable value or throws. Treat it as an at-least-once handler, not a one-time callback.

```ts
const worker = new Worker('invoice', async (job) => {
  const input = invoiceJobSchema.parse(job.data);
  await invoiceService.finalize(input.invoiceId);
  return { invoiceId: input.invoiceId, status: 'finalized' };
}, { connection, concurrency: 8 });
```

| Element | Rule |
|---|---|
| Input | Validate schema and size; never trust producer types |
| Identity | Derive an idempotency key from business fields, not the job id alone |
| Work | One bounded unit; checkpoint long work into separate jobs where possible |
| Output | Small JSON value; store large artifacts outside Redis |
| Failure | Throw `Error`; use `UnrecoverableError` for permanent failures |
| Progress | Best-effort observation, not durable state |
| Duration | Bounded and measured; a job that outlives its lock stalls |

## Payload design

Job data is stored as JSON. `JSON.stringify` on the producer and `JSON.parse` on the worker mean:

- `undefined`, functions, symbols and `BigInt` do not survive;
- `Map`, `Set`, `Date` and class instances lose their type and methods;
- circular references fail serialization;
- very large strings or arrays inflate Redis memory and transfer time.

Include a schema version so old and new workers can coexist during a rolling deploy:

```ts
type ThumbnailJob = {
  version: 2;
  assetId: string;
  widths: number[];
  requestedBy: string;
};
```

Keep secrets, access tokens and unnecessary personal data out of the payload. If the job needs a large file, store it in object storage and pass a key plus checksum.

## Concurrency and sandboxing

| Work shape | Default | Reason |
|---|---|---|
| Network or database I/O | Raise `concurrency` | The event loop interleaves awaits |
| Short CPU work | Low concurrency | Avoid blocking lock renewal |
| Long CPU work | Sandboxed processor | Separates processing from queue bookkeeping |
| Native blocking library | Sandboxed processor or external service | Blocks the event loop |
| Memory-heavy job | Low concurrency, separate worker pool | Each concurrent job holds memory |

Concurrency is per worker process. The global cap belongs to the queue (`setGlobalConcurrency`) and the rate cap belongs to the queue (`limiter`). Do not set both a high local concurrency and a low limiter and expect the limiter to reduce memory use; queued jobs still occupy workers' fetch capacity.

## Return values and progress

- Returning a value stores it with the job. It is convenient for small status objects, not for blobs.
- `job.updateProgress(n)` emits progress to listeners. It does not persist a checkpoint and does not resume work.
- A processor that updates progress but cannot resume after a crash still restarts from the beginning.
- Do not use progress as a lock heartbeat. The worker owns lock renewal.

## Error handling

| Error | Effect |
|---|---|
| `Error` | Job fails; retry policy applies |
| `UnrecoverableError` | Job fails immediately, overriding attempts |
| `RateLimitError` after `worker.rateLimit(ms)` | Job returns to wait without consuming an attempt |
| Non-`Error` thrown value | Unsupported; may not be recorded as intended |

Convert permanent conditions (invalid schema, missing entity, unsupported version) into `UnrecoverableError` so they do not burn the retry budget. Convert transient dependency errors into ordinary `Error` and let the configured backoff handle them.

## Review checklist

- [ ] Payload has a schema and a version.
- [ ] Processor validates before acting.
- [ ] Side effect is idempotent under a repeated execution.
- [ ] Concurrency has a measured basis.
- [ ] CPU-heavy work is sandboxed or chunked.
- [ ] Returned value is small.
- [ ] Permanent failures do not retry.
- [ ] Duration is consistent with the lock and shutdown budget.

## Sources

- BullMQ documentation, "Job data" — https://docs.bullmq.io/guide/jobs/job-data — accessed 2026-12-08.
- BullMQ documentation, "Concurrency" — https://docs.bullmq.io/guide/workers/concurrency — accessed 2026-12-08.
- BullMQ documentation, "Sandboxed processors" — https://docs.bullmq.io/guide/workers/sandboxed-processors — accessed 2026-12-08.
- BullMQ documentation, "Returning job data" — https://docs.bullmq.io/guide/returning-job-data — accessed 2026-12-08.
- BullMQ documentation, "Stop retrying jobs" — https://docs.bullmq.io/patterns/stop-retrying-jobs — accessed 2026-12-08.
