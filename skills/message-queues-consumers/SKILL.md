---
name: message-queues-consumers
description: "Use when designing or debugging the consumer side of a message queue: consumer groups and offsets, ack timing, visibility timeouts, retry classification and backoff, dead-letter routing, poison messages, concurrency and prefetch limits, backpressure, graceful shutdown, idempotent effects and replay drills. Applies to Kafka, RabbitMQ, SQS, Pub/Sub and Redis-backed workers, and defers broker topology to the kafka, rabbitmq and message-queues-design skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: message-queues
  category: data-persistence
  kind: capability
---

# Message queue consumers

## Purpose and activation

Make a consumer fail predictably. A consumer is correct when it applies each effect once, acknowledges only durable work, retries only what can succeed, parks what cannot, sheds load instead of collapsing, and shuts down without losing in-flight messages. Most consumer bugs come from one of those clauses being implicit.

Activate when:

- a poison message retries forever, blocks a partition or fills a queue;
- a downstream API is slow and the backlog grows without bound;
- a handler times out and the same message is processed twice;
- someone asks how many consumers to run, what prefetch to set, or when to commit;
- a DLQ exists but nobody knows what to do with it;
- a deploy needs to drain workers without dropping in-flight work.

## When not to use

- **Broker topology, exchanges, partitions, quorum queues**: use `rabbitmq` or `kafka` and their design children.
- **Domain event or command shape**: use `message-queues-design`, `api-design` or `backend`.
- **Durable idempotency storage design**: use `database-transactions` with this skill.
- **Cluster health, disk, upgrades, rebalances at the broker level**: use `message-queues-operations`.
- **Redis/BullMQ worker APIs**: use `bullmq-jobs`; this skill supplies the semantics.
- **A live incident**: use `reliability-incident-response` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Broker and client | Product, broker version, client library and version from the lockfile. |
| Subscription | Queue/topic, consumer group or subscription name, partition or shard count, delivery mode. |
| Ack model | Manual or auto, ack/nack/reject API, commit strategy, visibility timeout or session lock, max in-flight. |
| Retry | In-process or retry queue, max attempts, delay and jitter, which errors are retried, retry budget. |
| DLQ | Target, retention, alert, owner, replay tooling and whether replay is idempotent. |
| Concurrency | Replica count, per-process concurrency, prefetch/QoS, ordering constraints per key. |
| Shutdown | Signal handling, drain timeout, whether in-flight messages are acked or returned. |
| Dependencies | Downstream timeouts, connection pools, circuit breakers and rate limits. |
| Metrics | Lag, age of oldest message, redelivery count, DLQ depth, processing latency, error rate by class. |
| Acceptance | The observable check: one effect per duplicate, next valid message proceeds, lag recovers after a burst. |

Do not assume defaults across broker or client versions. Read the actual consumer configuration and report it.

## Workflow

1. **Discover.** Record the table above. Sample a real message envelope and one full processing log.
2. **Define the contract.** For each message type: required effect, idempotency key, retryable errors, permanent errors, maximum acceptable delay and ordering requirement.
3. **Trace one message.** Publish -> deliver -> process -> side effect -> ack/commit. Mark where a crash loses or duplicates work and what the broker does next.
4. **Fix ack timing.** Commit the effect before ack. If that is impossible, add an idempotency guard before changing anything else.
5. **Classify errors.** Transient (timeout, 429, 5xx) may retry with backoff and jitter; permanent (validation, 4xx that will not change, deserialization) must go straight to a terminal path. Do not retry an unknown error forever.
6. **Bound retries.** Max attempts, exponential backoff with jitter, a per-message deadline and a retry budget. On exhaustion route to a DLQ with headers recording the attempt count and the last error class.
7. **Set concurrency.** Derive prefetch and worker concurrency from downstream capacity and ordering needs. Cap total in-flight work across replicas.
8. **Add backpressure.** Pause/resume or reject at the edge when lag or downstream latency crosses a threshold; shed low-priority work before the retention window expires.
9. **Handle shutdown.** Stop fetching, finish or return in-flight messages within a drain deadline, then exit. A hard kill must not leave unacked work invisible until timeout.
10. **Test failure paths.** Duplicate, permanent failure, downstream timeout, consumer crash and broker restart. Record observations, then report what you did not exercise.

## Ack and offset mechanics

- **Ack after commit.** The classic duplicate-charge bug is a crash between the side effect and the ack. The classic loss bug is the reverse.
- **Visibility timeout is a lease.** If processing can exceed it, extend it or shorten the work; otherwise a second consumer processes the same message concurrently.
- **Offsets are positions, not acknowledgements.** Committing an offset says "everything before this is done". A single skipped message is lost when the next commit advances past it.
- **Batch acks need partial-failure handling.** If one message in a batch fails, decide whether to replay the batch (idempotent) or track per-message results.
- **Auto-ack is only for disposable work.** Metrics or cache warmups may tolerate it; payments and notifications may not.
- **Rebalance behavior differs by broker and client.** On partition revocation, know whether in-flight messages are completed, returned or lost. Version-dependent: confirm for the installed client.

## Retries, DLQ and poison messages

- Retry in the same handler only with a bounded, jittered delay; long delays belong in a retry topic or delayed queue so the partition is not blocked.
- Record attempt count and cause in headers so the DLQ is diagnosable.
- A poison message is one that fails deterministically. Detect it by the same error class on every attempt, not only by a count.
- The DLQ needs an owner, an alert, a retention policy and a runbook. Otherwise it is a slower data loss.
- Replay is a production change: rate-limit it, verify idempotency, dry-run first, and keep a rollback.
- Separate retry queues by error class or priority when one slow dependency would otherwise delay everything.

## Concurrency, ordering and backpressure

- Ordering is per key. If the handler runs concurrently, either partition by key and serialize within it or make the handler order-tolerant.
- More concurrency is not more throughput when a shared dependency is the bottleneck; it usually increases timeouts and duplicates.
- Prefetch is a memory and fairness knob: too high floods the handler, too low leaves workers idle.
- Pause the consumer when the dependency is degraded; do not keep pulling work you cannot finish.
- Shed or reject low-priority work at the edge before the queue's retention window becomes the real deadline.
- Autoscale on age of oldest message and lag trend, with a cap from downstream capacity.

## Graceful shutdown

- On SIGTERM: stop accepting new deliveries, mark readiness false, finish in-flight work until the drain deadline, then ack or explicitly return the remainder.
- Set the drain deadline shorter than the orchestrator's kill timeout.
- For long jobs, checkpoint or renew the visibility lease; a job killed mid-flight will be redelivered.
- Test by deploying during load and checking no message is stuck invisible for the full timeout.

## Observability

Track per queue and consumer group: lag and age of oldest message, processing rate vs publish rate, retry count by error class, DLQ depth and rate, processing latency percentiles, in-flight count and downstream error rate. Propagate correlation and causation ids through the message headers. Alert on age and on DLQ growth, not only on queue depth.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Poison loop | Same error class, redelivery count rising, partition stuck | Classify, cap attempts, DLQ, fix, scoped replay |
| Lost on crash | Work missing after a kill; offset advanced | Commit before ack; reconcile; replay from source |
| Duplicate effect | Two rows or two charges for one message id | Idempotency key and durable dedupe; lower concurrency |
| Unbounded backlog | Lag grows while downstream saturates | Pause, shed, scale within capacity, fix the dependency |
| Rebalance duplicates | Same messages processed after a deploy or scale event | Commit per record; idempotent handler; tune session/timeout |
| Shutdown loss | In-flight messages invisible until timeout after deploy | Drain handler, return unacked work, test under load |
| Replay catastrophe | DLQ replay floods consumers or repeats effects | Rate limit, dry run, idempotency proof, rollback plan |

## Verification and completion criteria

```bash
# versions
pnpm ls <client-package>                 # e.g. kafkajs, amqplib, @aws-sdk/client-sqs, bullmq
# the project's own checks
pnpm test
pnpm test:integration                    # must use a real broker or container
```

Task-specific evidence:

- duplicate injection -> one effect;
- permanent error -> DLQ entry with attempt metadata, next valid message proceeds;
- downstream timeout -> bounded retries, then park, not an infinite loop;
- consumer kill -> no lost work, redelivery observed;
- deploy under load -> in-flight work drained within the deadline;
- burst -> lag recovers and nothing expires.

Complete when the contract, ack timing, retry bounds, DLQ procedure, concurrency limits and failure-test evidence are recorded; unrun tests are labeled; residual ordering or broker-specific risks are stated.

## Related first-party skills

- `message-queues` - family context and delivery model.
- `message-queues-design` - event shape, partitioning and outbox.
- `message-queues-operations` - lag, replay and recovery.
- `kafka` and `rabbitmq` - broker-specific ack, prefetch and redelivery.
- `bullmq` and `bullmq-jobs` - Redis-backed worker implementation.
- `backend-background-work` - job contracts in a service.
- `database-transactions` - inbox/outbox and dedupe storage.
- `observability` - metrics, traces and alerts.
- `testing` - fault injection and container harnesses.
- `reliability-incident-response` and `reliability-rollback` - live failures.

## External recommendations

None. Consumer semantics are broker- and client-specific, and `catalog/external-skills.yaml` contains no verified messaging entry. Use official broker and client documentation; no external skill is bundled or applied.

## Sources

- Apache Kafka 4.4.0 (2026-10-22), *Documentation* - consumer groups, offsets, rebalance protocol. <https://kafka.apache.org/documentation/>.
- RabbitMQ 4.4.1 (2026-11-16), *Documentation* - acknowledgements, prefetch, consumer cancel, dead lettering. <https://www.rabbitmq.com/docs>.
- Amazon SQS Developer Guide - visibility timeout, at-least-once delivery, DLQ, FIFO. <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html>.
- Enterprise Integration Patterns - competing consumers, idempotent receiver, dead letter channel. <https://www.enterpriseintegrationpatterns.com/patterns/messaging/>.

All opened 2026-12-08. See [sources](references/sources.md) for versions and caveats.

## Reference map

| File | Load when |
|---|---|
| [Delivery and acks](references/delivery-and-acks.md) | Choosing ack timing, offset commit strategy, visibility timeout or in-flight limits |
| [Retries and DLQ](references/retries-and-dlq.md) | Classifying errors, bounding attempts, designing a DLQ and replaying safely |
| [Concurrency and backpressure](references/concurrency-and-backpressure.md) | Sizing workers and prefetch, preserving order, pausing, shedding and shutting down |
| [Sources](references/sources.md) | Checking versions, URLs and what was not verified |
