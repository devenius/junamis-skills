# TTL, dead-lettering and priority

Load this when setting message lifetimes, length limits, retry topology, priority or ordering.

## Time-to-live

### Per-queue message TTL
Set with `x-message-ttl` at declaration or `message-ttl` policy. Value is milliseconds, a non-negative integer.

### Per-message TTL
Set the `expiration` property at publish time (a string of milliseconds). When both apply, the lower value wins.

### Queue TTL
`x-expires` or `expires` policy deletes an unused queue after the period. It cannot be 0. It renews on redeclaration and use.

### Behaviour
- Expired messages are never delivered, but removal may lag.
- A message can expire at different times in different queues.
- Expired messages can sit behind unexpired ones until they reach the head (classic).
- Setting TTL retroactively on a non-empty queue is risky; prefer queue TTL or purge for freeing space.
- TTL 0 expires on arrival unless delivered immediately, and dead-letters if a DLX is set.

## Length limits

`x-max-length` and `x-max-length-bytes` with `x-overflow`:
- `drop-head` (default): drop oldest messages, which can be dead-lettered.
- `reject-publish`: refuse new messages; quorum queues do not support `reject-publish-dlx`.
- Quorum `reject-publish` is not strict and may overshoot by in-flight messages.

## Dead-lettering

A message is dead-lettered when it is rejected with `requeue=false`, its per-message TTL expires, it is dropped by a length limit, or it exceeds a quorum delivery limit.

Configure with `dead-letter-exchange` and optional `dead-letter-routing-key` policy keys, or `x-dead-letter-exchange`/`x-dead-letter-routing-key` arguments. Policy is preferred because it is mutable.

- If no routing key is set, the original routing key is used.
- A missing DLX silently drops the message.
- `x-death` / `x-opt-deaths` records queue, reason, count and time.
- Dead-letter cycles are detected and dropped if nothing rejected the message.
- Default dead-letter republishing is at-most-once; quorum queues can opt into at-least-once.

## Retry topology

Without the delayed-message plugin:

1. Main queue with a DLX to a retry exchange.
2. Retry queue with `x-message-ttl` and a DLX back to the main exchange.
3. A per-attempt header or `x-death` count bounded by a max attempts.
4. A final dead-letter queue after the bound.

Caveats: per-message TTL in a shared retry queue causes head-of-line expiry; use per-attempt queues or quorum delayed retry (4.3+). Quorum queues support native delayed retry, which avoids message rewriting and at-most-once loss.

## Priority

- Classic: `x-max-priority` in [1, 255] at declaration; recommend a single digit. Messages without a priority are 0; higher than the max is clamped to max.
- Quorum (4.3+): always 32 levels (0–31), strict; missing priority is 4. Before 4.3, two buckets with a 2:1 ratio.
- Priority cannot be set by policy.
- Priority is only useful when messages wait; a fast consumer leaves no queue to prioritise.
- Prefer separate queues per priority class to avoid starvation and head-of-line blocking.

## Ordering

- Order is preserved per queue only, and is disturbed by requeueing, multiple consumers, priorities and `basic.get`.
- Single active consumer (`x-single-active-consumer`) or a stream preserves order better.
- For per-entity ordering, partition with a hash exchange and run one consumer per partition.
