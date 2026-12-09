# Background work

Use this reference when the host runs workers, a queue, scheduled jobs or any work outside the request path.

## 1. Choose the right mechanism

| Need | Mechanism | Avoid |
|---|---|---|
| Slow, retryable, bursty work | Durable queue plus workers | Doing it in the request |
| Periodic task | Scheduler or cron with a lock | A second overlapping run |
| Fire-and-forget notification | In-process queue with bounded buffer | Unbounded memory growth |
| Strict ordering per entity | Partitioned queue keyed by entity | Global ordering at scale |
| Cross-service events | Broker (Kafka, RabbitMQ, Redis streams) | A database table polled by everyone |

Prefer the smallest durable mechanism. An in-process queue loses work on restart; say so if that is acceptable.

## 2. Producer and worker responsibilities

- **Producer:** validates input, writes a durable record, publishes with an idempotency key, and does not assume the publish succeeded until acknowledged.
- **Broker:** owns durability and delivery semantics. State at-least-once or exactly-once honestly; most systems are at-least-once.
- **Worker:** consumes, checks the idempotency key, performs the work, acknowledges only after success, and records outcome and attempt count.
- **Scheduler:** takes a distributed lock so only one instance runs a periodic job.

## 3. Idempotency

At-least-once delivery means a job may run twice. Make the effect safe:

- Use a natural key or an idempotency key stored with the result.
- Make writes upserts or guarded by a state transition (`pending -> paid`, not `set paid`).
- External calls (email, payment) carry a provider idempotency key where supported.
- Side effects that cannot be idempotent go behind a "exactly once" record or a compensating action.

## 4. Retries and backoff

- Retry only transient failures. A validation error will never succeed.
- Exponential backoff with jitter, capped attempts, and a maximum age.
- A retry budget prevents a failing dependency from being hammered.
- After the cap, move to a dead-letter queue with the payload, error and attempt history.
- Alert on dead-letter growth and on queue lag, not only on worker errors.

## 5. Dead-letter handling

A dead-letter queue is not a graveyard. Define:

- who reviews it and how often;
- how a message is fixed and replayed;
- how duplicates are prevented on replay;
- how long it is retained;
- how a poison message is quarantined so it does not block a partition.

An unmonitored dead-letter queue hides lost work.

## 6. Concurrency and resources

- Bound worker concurrency by memory, CPU, database connections and external rate limits, not by hope.
- One worker pool per resource class so a slow job cannot starve a fast one.
- Respect database connection limits; many workers times connections each can exhaust the pool.
- Set queue length limits and shed or delay when saturated.

## 7. Graceful shutdown

On SIGTERM:

1. Stop fetching new work.
2. Finish or requeue in-flight work within the grace period.
3. Acknowledge completed work.
4. Close broker and database connections.

Set the container's stop grace period to match. An ignored signal ends in SIGKILL and duplicate or lost work.

## 8. Observability

Track per queue: depth, age of oldest message, processing rate, error rate, retry count, dead-letter count and worker saturation. Alert on age and dead-letter growth, not only depth; a queue can be short and stuck.

## 9. Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Non-idempotent retry | Duplicate charge or email | Add an idempotency key and guarded writes; reconcile. |
| Poison message | One job retries forever, blocks the queue | Cap attempts, dead-letter, quarantine, fix and replay. |
| Unbounded retry | Load rises while the dependency is down | Retry budget, backoff with jitter, circuit break. |
| Stuck queue | Depth flat but age grows | Check consumers, locks, broker health and long-running jobs. |
| Lost on restart | In-flight work disappears | Durable queue, acknowledge after success, graceful shutdown. |
| Scheduler overlap | Two runs corrupt shared state | Distributed lock and idempotent jobs. |
| Silent dead letters | Work lost with no alert | Alert on dead-letter growth and review regularly. |

## 10. Testing

- Inject a failure and confirm retry, backoff and dead-letter behavior.
- Deliver the same message twice and confirm one effect.
- Kill a worker mid-job and confirm requeue or safe duplicate.
- Send a poison message and confirm quarantine, not a blocked queue.
- Stop the broker and confirm producers fail predictably and workers reconnect.
