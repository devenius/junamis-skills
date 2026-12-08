# Streaming, timeouts, retries and idempotency

## When to load this reference

Load when a model call streams to a user or another system, when you are setting
timeout and retry policy, or when a model call has a side effect that must not be
duplicated.

## Streaming

Stream only when a consumer benefits from partial output: a chat UI, a progress
display, a long generation feeding a parser. A background job that needs the
whole answer should not stream.

Implementation checklist:

- **Cancellation is mandatory.** Pass an `AbortSignal` from the request or UI
  disconnect through to the SDK. On abort, stop reading and release the
  connection.
- **Bound the total duration**, not just the first byte. A stream can trickle
  forever; enforce an overall deadline and an idle timeout.
- **Handle backpressure.** If the consumer cannot keep up, pause or drop with a
  policy; do not buffer unboundedly in memory.
- **Assemble and validate the final result server-side.** Do not trust the
  client's concatenation; persist the completed message and usage.
- **Emit typed events** (`delta`, `tool_call`, `usage`, `done`, `error`) rather
  than forwarding raw provider chunks.
- **Flush through proxies.** For SSE, disable buffering (for example
  `X-Accel-Buffering: no` on nginx) and send periodic keep-alives.
- **Reconnect with care.** If you resume, you need an event ID and an idempotent
  consumer; otherwise restart the request.

Provider streams differ in event shape and finish semantics; keep the mapping in
the adapter and test the `done` and `error` paths explicitly.

## Timeouts and budgets

Use three nested values:

1. **Per-attempt timeout** for one HTTP request.
2. **Operation deadline** across retries.
3. **Caller deadline** for the whole request or job, shorter than what it is
   called from.

A retry loop must check remaining budget before each attempt. When the budget is
exhausted, return a typed timeout error instead of starting another attempt.

## Retry classification

| Condition | Retry? | Notes |
|---|---|---|
| Connection reset, DNS failure, TLS handshake error | Yes | Transient; backoff |
| HTTP 408 Request Timeout | Yes | If budget remains |
| HTTP 409 Conflict | Sometimes | Only for a documented optimistic-concurrency retry |
| HTTP 429 Too Many Requests | Yes | Honor `Retry-After`; otherwise jittered backoff |
| HTTP 5xx | Yes | Except a permanent 501; cap attempts |
| HTTP 400/401/403/404/422 | No | Fix the request or credentials |
| Content filtered / refusal | No | Surface to the product layer |
| Malformed structured output | Maybe | One repair attempt, then fail |
| Mid-stream failure after partial output | Policy | Re-request only if the consumer can discard the partial result |

Use exponential backoff with full jitter and a maximum delay. Do not retry inside
both the SDK and your adapter without knowing which layer owns it; disable one.

## Idempotency

A model call is usually read-only, but the side effects around it are not: saving
an order note, sending an email, charging for tokens, writing a tool's effect.

- Assign an idempotency key per logical operation (request ID plus a stable
  business key), not per attempt.
- Pass it to the provider if it supports idempotency keys, and to your own
  downstream write.
- Record the key with the result so a redelivered job returns the same outcome.
- Tool executions with external effects need the same treatment; a retried agent
  turn must not book a flight twice.

## Circuit breaking and load shedding

When a provider is failing or rate-limiting, retries make it worse. Add:

- a circuit breaker that opens on sustained errors and fails fast;
- a concurrency limit or bulkhead per provider;
- a queue with a bounded depth and a deadline, not an unbounded backlog;
- a degraded path (smaller model, cached answer, queued background job) chosen deliberately.

## Verification

- Force a timeout and assert the call aborts and the error is typed.
- Force a 429 with `Retry-After` and assert the wait and attempt cap.
- Deliver a duplicate job and assert one side effect.
- Abort a stream mid-way and assert the upstream stops and resources close.
- Run a fault-injection test with the provider stub, not production.
