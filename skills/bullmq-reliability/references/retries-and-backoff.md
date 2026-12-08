# Retries and backoff

## When to load this reference

Load when choosing attempt limits, separating permanent from transient failures, selecting a backoff shape, adding jitter, writing a custom strategy, or diagnosing a retry storm. Load it before increasing attempts to "make failures go away".

## Policy inputs

| Input | Source | Why |
|---|---|---|
| Failure class | Error type and context | Permanent errors must not retry |
| Attempt budget | Product and dependency tolerance | Bounds load and time to terminal state |
| Elapsed budget | Maximum acceptable age | Prevents a week-long retry |
| Backoff shape | Dependency recovery pattern | Avoids hammering after an outage |
| Jitter | Number of concurrent retries | Spreads the herd |
| Attempt cost | External API, money, CPU | Some retries are expensive or unsafe |

Set the policy on the queue's `defaultJobOptions` so it applies consistently, and override per job only with a reason.

## Error classes

| Class | Examples | Action |
|---|---|---|
| Transient | Reset, timeout, 429, 503, lock timeout | Retry with jitter |
| Permanent | Validation, unsupported version, missing entity, 401/403, most 4xx | `UnrecoverableError` immediately |
| Ambiguous | Timeout after a write, partial response | Retry only with an idempotent or reconcilable effect |
| Rate limited | Provider 429 with a retry-after | `worker.rateLimit(ms)` then `RateLimitError` |
| Poison | Fails every attempt with the same payload | Fail, quarantine and fix the source |

The processor must throw `Error` objects. A thrown string or plain object may not be recorded as intended and makes triage harder.

## Built-in backoff

```ts
await queue.add('send-email', data, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1_000, jitter: 0.3 },
});
```

| Type | Delay before the next attempt | Use |
|---|---|---|
| `fixed` | Constant `delay` | Predictable dependencies with a known recovery time |
| `exponential` | Grows with the attempt number | Unknown outage duration |
| `custom` | Worker `settings.backoffStrategy` | Business-specific schedule |

The documentation describes exponential delay as `2^(attempts - 1) * delay` and jitter as a fraction between 0 and 1 that randomizes between the computed delay and a lower bound. Confirm the exact formula and jitter semantics for the installed version.

`attempts` is the total number of executions, including the first. Setting `attempts: 3` does not mean three retries after the initial run.

## Custom strategies

Define the strategy on the worker, not on the queue:

```ts
const worker = new Worker('sync', processor, {
  connection,
  settings: {
    backoffStrategy: (attemptsMade) => attemptsMade * 2_000,
  },
});
```

Document what a zero return and a negative return do in the installed version before using them. Keep the strategy deterministic and testable; a strategy that reads wall-clock state or random external data is hard to reason about.

## Rate limiting is not retrying

A `RateLimitError` returns the job to wait without marking it failed or consuming an attempt. That is correct for a provider quota. It is wrong for a permanent failure, because the job can loop indefinitely. Check `job.attemptsStarted` or an elapsed deadline and convert to `UnrecoverableError` when the policy is exhausted.

## Retry storm controls

- Cap attempts and total elapsed time.
- Add jitter so retries do not align after an outage.
- Classify permanent failures so they leave the retry path immediately.
- Bound concurrency and use a circuit breaker at the dependency.
- Separate queues for independent dependencies so one outage does not starve all work.
- Alert on attempt distribution and oldest waiting age, not only on failure count.

## Decision table

| Situation | Attempts | Backoff | Notes |
|---|---|---|---|
| Idempotent webhook delivery | 5–8 | Exponential plus jitter | Provider may also retry |
| Payment capture | 2–3 | Fixed, long | Require idempotency key at provider |
| Invalid payload | 1 | None | Permanent; quarantine |
| Transient database reset | 3–5 | Exponential | Keep total under request SLA |
| Third-party quota | 1 automatic | Manual rate limit | Use `RateLimitError` |
| Internal CPU job | 1–2 | Fixed | Failure is usually deterministic |

The numbers are starting points, not defaults. Derive them from the dependency's recovery behavior and the business deadline.

## Checklist

- [ ] Attempts and elapsed time are both bounded.
- [ ] Permanent errors use `UnrecoverableError`.
- [ ] Backoff shape matches the dependency.
- [ ] Jitter is present where retries can synchronize.
- [ ] `attempts` is understood as total executions.
- [ ] Rate limiting does not consume attempts silently forever.
- [ ] Retry behavior was observed in a disposable run.

## Sources

- BullMQ documentation, "Retrying failing jobs" — https://docs.bullmq.io/guide/retrying-failing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stop retrying jobs" — https://docs.bullmq.io/patterns/stop-retrying-jobs — accessed 2026-12-08.
- BullMQ documentation, "Rate limiting" — https://docs.bullmq.io/guide/rate-limiting — accessed 2026-12-08.
- BullMQ documentation, "Retrying jobs" — https://docs.bullmq.io/guide/jobs/retrying-job — accessed 2026-12-08.
