# Poison messages and retries

Load this when a message loops, retries must be bounded, or a dead-letter queue needs inspection and replay.

## Poison message

A message that always fails processing and is requeued forever, consuming capacity and possibly blocking the queue. Causes: malformed payload, a deterministic bug, a downstream dependency that rejects it, or a deserialization failure.

## Detection

- `redelivered=true` on repeated deliveries.
- Quorum queue headers `x-delivery-count` (failed deliveries) and `x-acquired-count` (times assigned to a consumer).
- `x-death` / `x-opt-deaths` history: queue, reason, count, timestamps.
- Management metrics: redelivery rate, unacked count, DLQ depth.

## Bounding retries

- Set a delivery limit (quorum default 20 since 4.0; `-1` disables, not recommended).
- On exhausted retries, the message is dropped or dead-lettered. Always configure a DLX so it is not lost.
- Distinguish transient (retry with delay) from permanent (reject to DLX) failures in the consumer.
- Add a max-attempts header if you implement retries yourself.

## Nack versus reject

- `basic.reject` increments the quorum delivery count.
- `basic.nack` with `requeue=true` does not increment it from 4.3.
- A consumer relying on nack for the delivery limit will loop indefinitely; use `basic.reject` or the delayed retry mechanism.

## Retry topology without a plugin

```
main exchange -> work queue --(reject)--> retry exchange
                                \--> retry queue (x-message-ttl) --(expire)--> main exchange
work queue --(delivery limit)--> parking exchange -> parking queue
```

Caveats:
- Per-message TTL in one retry queue causes head-of-line expiry; use per-attempt queues or quorum delayed retry.
- Dead-letter republish is at-most-once by default.
- The retry exchange must be bound or messages vanish.

## Quorum delayed retry (4.3+)

- Configure `x-delayed-retry-type`, `x-delayed-retry-min`, `x-delayed-retry-max` or the matching policy keys.
- Linear backoff based on delivery count, capped at the maximum.
- Avoids message rewriting and at-most-once loss compared with a DLX cycle.

Delay via TTL queues remains valid, but prefer native retry where the version supports it.

## DLQ operations

- Monitor DLQ depth and alert when it grows.
- Inspect without consuming destructively: management UI peek or a separate inspection consumer that acks only after copying.
- Replay deliberately: fix the cause, then republish through the main exchange with a bounded rate; keep the original for audit.
- Retain long enough to investigate; a stream is a low-cost parking store.
- Do not purge a DLQ without preserving evidence.
