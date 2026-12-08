# Patterns: retries, idempotency, timeouts, and degradation

Load this when the decision is *how* to recover, not *what* the error is.

## Retry only what is safe

A retry is safe only when repeating the operation cannot duplicate its effect.

- Retry **transient** failures: timeouts that did not complete, connection resets, throttling, 503.
- Do **not** retry **permanent** failures: 400/401/403/404/409, validation, authorization, schema errors.
- A timeout is ambiguous: the server may have done the work and lost the reply. For operations with side effects, retry only with an **idempotency key** or a documented idempotent API.

## Idempotency

An operation is idempotent if applying it twice has the same effect as once.

- Make writes idempotent with a client-generated key stored with the result, a natural unique constraint, or an upsert.
- For message consumers, deduplicate by message ID and commit the offset only after the effect is durable.
- For payments and orders, an idempotency key is the standard guard; never retry a charge without one.
- Test it: send the same request twice and assert one effect.

## Backoff and jitter

When retrying, wait, and wait longer each time, but cap the wait.

- **Exponential backoff** with a maximum delay prevents hammering a recovering service.
- **Jitter** spreads retries so that many clients do not retry in lockstep. Full jitter (random between 0 and the capped delay) is a common, simple choice.
- **Bound** attempts and total elapsed time, and give up with a clear error.
- Prefer retrying at **one layer**. If a proxy, an SDK, and your code all retry, the attempts multiply.

## Retry budgets

Cap retries globally, not just per request: for example, allow retries only while the retry rate is a small fraction of total traffic. When the budget is exhausted, fail fast. This is the difference between a blip and a cascading failure.

## Timeouts and deadlines

- Set a timeout on **every** remote call, including calls to a local sidecar.
- Choose the timeout from the dependency's latency distribution and an acceptable false-timeout rate, not from a round number.
- Propagate a **deadline** through the call chain and stop work when it has passed; do not start work you cannot finish.
- Distinguish a connect timeout from a request timeout where the library allows it.

## Circuit breaking and bulkheads

- **Circuit breaker**: after repeated failures, stop calling a dependency for a cooling period, then probe. Pair it with retry, not as a replacement.
- **Bulkhead**: isolate pools or concurrency per dependency so one slow dependency cannot exhaust all workers.
- **Load shedding**: when overloaded, reject some work early rather than timing out everything.

## Fallback and degradation

- Fall back only to a result that is correct-enough and clearly labeled: a cached value, a default, a reduced feature.
- Never fall back silently to stale data for a decision that requires freshness (balance, authorization).
- Record when a fallback is used, so operators can see degraded behavior.
- If no safe fallback exists, fail the request rather than returning a plausible lie.

## Mapping errors at boundaries

Translate at the edge, keep the detail inside.

- Library -> application: convert to your own error type, preserving the cause privately.
- Application -> HTTP/RPC: map to a stable status and a stable error code; include a correlation ID, not a stack trace.
- Application -> UI: one human sentence, a next step, and the correlation ID for support.
- Job -> queue: decide retryable vs dead-letter; record the attempt count.

Keep the mapping in one place per boundary so that it can be reviewed and tested.

## Resource cleanup

Release on every path: connections, file handles, locks, transactions, temporary files, and subscriptions. Prefer language constructs that make cleanup automatic (defer, try-with-resources, context managers, `finally`), and verify that a panic or cancellation still runs them.

## Deadlines and cancellation interplay

Cancellation is not an error to retry. When the caller cancels, stop promptly, release resources, and return a cancellation result rather than a generic failure. Retrying a cancelled operation defeats the purpose of the deadline; defer deeper cancellation semantics to `software-engineering-concurrency`.
