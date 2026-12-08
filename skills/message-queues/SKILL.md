---
name: message-queues
description: "Use for asynchronous messaging work that crosses broker, producer, consumer and database boundaries: choosing between a queue, a log and a stream, stating delivery and ordering guarantees, making handlers idempotent, controlling backlog, or deciding whether the task belongs to message-queues-design, message-queues-consumers, message-queues-operations, the kafka or rabbitmq families, or a Redis-backed job system. Discovers the broker and client versions, traces one message end to end, and turns an implicit guarantee into an explicit, testable one."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: message-queues
  category: data-persistence
  kind: domain
---

# Message queues

## Purpose and activation

Reason about asynchronous messaging at the level where the broker, the producer, the consumer and the database meet. The family exists because those pieces disagree about what "delivered" means: a broker can redeliver a message after a timeout, a producer can publish twice after a retry, a consumer can crash between its side effect and its acknowledgment, and a database transaction cannot include a remote broker without an outbox. Each piece looks correct alone and the system still loses or duplicates work.

The outcome is a written guarantee plus a bounded failure design: what delivery the system actually provides, where duplicates and loss are possible, how the handler stays safe when they happen, and how backlog and poison messages are observed and drained. This skill is the entry point; it selects a child or a broker family instead of repeating their depth.

Activate when:

- a task mentions producers, consumers, queues, topics, offsets, acks, retries, dead letters, consumer lag, backlog or redelivery without naming a specific broker feature;
- the same symptom could come from the broker, the client, the handler or a dual write, such as a payment processed twice after a timeout;
- a design must choose between point-to-point, publish/subscribe, a partitioned log and a managed queue, or between Kafka, RabbitMQ and a Redis-backed job system;
- a database write and a message publish must happen together;
- someone asks what guarantee a pipeline really has, or whether "exactly once" is true.

Deactivate once the task resolves to one child or one broker family; load that directly.

## When not to use

- **Kafka-specific design, operations or reliability**: use `kafka` and its children.
- **RabbitMQ exchanges, quorum queues, streams or cluster operations**: use `rabbitmq` and its children.
- **Redis/BullMQ worker APIs**: use `bullmq` and `bullmq-jobs`.
- **General HTTP API or event contract design**: use `api-design` and its children; this family covers transport and delivery, not the public contract shape.
- **A live broker outage**: stabilize with `reliability-incident-response` first; return here for the durable fix.
- **Schema migrations or query design**: use `database` and `database-migrations`.

## Project discovery

Record evidence, not a remembered default. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Broker | Product and exact version, managed or self-hosted, deployment topology, and the command or console that reports it. |
| Client | Library and version per producer and consumer, from the lockfile, not the README. |
| Topology | Queue/topic/exchange names, partitioning, replication, retention, dead-letter targets and who owns each definition. |
| Producer | Publish path, serialization, key selection, retry and confirm settings, and whether publish happens inside a database transaction. |
| Consumer | Ack mode, prefetch or in-flight limit, concurrency, retry policy, visibility/timeout settings, DLQ routing and shutdown behavior. |
| Guarantee | What the configuration actually provides: at-most-once, at-least-once, ordered or not, and whether transactions are enabled. |
| Backlog | Current depth, age of the oldest message, consumer lag, DLQ depth and the alert thresholds already configured. |
| Payload | A sampled envelope: schema version, ids, headers, size and whether it carries personal or payment data. |
| Acceptance | The observable outcome: a metric threshold, a duplicate-injection test, a replay drill or a verification query. |

If the broker version, ack mode or ordering requirement cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what must happen for each message, and how you will observe it (one effect per message, no message older than N minutes).
2. **Discover the stack.** Fill the table above. Do not assume the newest broker or a default ack mode.
3. **Choose the model.** Use the table below to decide whether the problem is a work queue, a partitioned log, a stream with replay, or a job system.
4. **State the guarantee.** Write down delivery and ordering explicitly, then verify the configuration provides them. If it does not, either change the configuration or change the claim.
5. **Trace one message.** Follow producer -> broker -> delivery -> handler -> side effect -> ack/commit. Mark every point where a crash or timeout can duplicate or lose work.
6. **Make the effect safe.** Choose a stable message identity and an idempotency mechanism (unique constraint, conditional write, dedupe table with TTL). The side effect must be conditional on first processing, not on the fact that a message arrived.
7. **Bound failure.** Cap attempts, add exponential backoff with jitter, route permanent errors and exhausted messages to a DLQ, and define who inspects and replays them.
8. **Control load.** Bound prefetch and concurrency from downstream capacity, alarm on age and lag, and decide what to shed or reject at the edge before the backlog expires.
9. **Verify.** Inject a duplicate, a consumer crash before and after ack, a poison message and a burst; observe the DLQ and the metrics. Test in a non-production environment with non-production data.
10. **Report.** State the observed semantics, the idempotency and retention windows, the evidence, and the residual risks you did not exercise.

### Choosing the model

| Model | Shape | Strength | Cost |
|---|---|---|---|
| Work queue (point-to-point) | Each message goes to one competing consumer; deleted after ack. | Simple scaling, per-message retry, natural DLQ. | No replay after ack, ordering is limited, redelivery after timeout. |
| Partitioned log | Append-only, ordered per partition, offset-based; consumers commit positions. | Replay, high throughput, per-key order. | Partition count caps parallelism, retention is time/size based, lag is the health signal. |
| Stream | Log plus processing operators and state. | Windowing, joins, stateful transforms. | Operational complexity, state management, harder failure analysis. |
| Job system (Redis-backed) | Queue plus scheduler, retries and dashboards inside an app library. | Fast to adopt in a Node service, built-in delayed retries. | Durability depends on the backing store, and the semantics are library-specific. |

Use a queue when each unit of work must be done once by one worker and does not need history. Use a log when order per key, replay or multiple independent readers matter. Use a stream only when stateful processing is the actual requirement. Use a job system when the team already runs it and the durability trade-off has been reviewed.

### Choosing among the broker families

- `message-queues-design` when the question is topology, partitioning, event/command shape, schema evolution, outbox, saga or exactly-once caveats.
- `message-queues-consumers` when the question is ack/offset handling, retry, DLQ, concurrency, poison messages or graceful shutdown.
- `message-queues-operations` when the question is lag, retention, disk, rebalance, replay, upgrade or incident recovery.
- `kafka` and its children when the broker is Kafka or Kafka is a candidate. Load the family entry first, then `kafka-design`, `kafka-operations` or `kafka-reliability`.
- `rabbitmq` and its children when the broker is RabbitMQ; likewise `rabbitmq-design`, `rabbitmq-operations` and `rabbitmq-reliability`.
- `bullmq` and `bullmq-jobs` for a Redis-backed Node worker, plus `bullmq-operations` and `bullmq-reliability` when running it matters.

Name the skills you deliberately did not load and why. "No `kafka-operations` because the broker is managed and the task is consumer retry design" is a decision.

## Correctness, security and operations

- **At-least-once is the normal case.** Assume every message can arrive more than once and can arrive after a long delay. Idempotency is a property of the consumer operation, not an optional hardening step.
- **Ack after the durable effect.** Acknowledging or committing an offset before the side effect is committed creates a loss window. Commit the effect, then ack; if the two cannot be atomic, make redelivery harmless.
- **Ordering is per key, not global.** Global order costs throughput and often is not the real requirement. State the business rule that needs order and scope it to a key.
- **Exactly-once needs a scope.** Broker transactions can make a read-process-write atomic inside one system, and some queues offer exactly-once processing. End-to-end exactly-once effects across a database, a broker and an external API still require an idempotent handler. Never claim it without naming the scope and the evidence.
- **Dual writes fail.** Writing to a database and publishing to a broker in one request cannot be atomic without a shared transaction. Use an outbox plus a relay, or a compensating action, and make consumers idempotent before enabling replay.
- **Backlog is a correctness problem.** Retention can expire unprocessed messages. Alarm on age of the oldest message, not only on depth, and know the retention window.
- **Poison messages starve healthy work.** Cap attempts and route to a DLQ with an owner.
- **Replay is dangerous.** Replaying a DLQ can repeat charges, emails and inventory changes. Require a dry run, a rate limit, idempotency proof and a rollback plan.
- **Payloads are data at rest and in transit.** Encrypt where the broker supports it, restrict access, avoid secrets and full card data in messages, and set retention from data-protection requirements, not only from convenience.
- **Version-dependent advice.** Broker and client majors change defaults and features. Name the version and the discovery command; never present one broker's setting as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Lost message on early ack | Kill the consumer between ack and commit; the work is gone. | Ack after commit, or use an outbox; add a reconciliation check. |
| Duplicate side effect | Force a visibility timeout or redelivery and observe two charges or two emails. | Idempotency key with a unique constraint and stored result; make the effect conditional. |
| Poison-message loop | Redelivery count and queue age rise with one message at the head. | Classify the error, cap attempts, route to a DLQ and alert; replay only after a fix. |
| Unbounded backlog | Age of oldest message and lag trend rise; retention begins to expire messages. | Scale consumers within downstream capacity, shed low-priority work, extend retention only with a capacity reason. |
| Outbox relay gap | Events are missing or doubled relative to the database rows. | Publisher confirms plus idempotent consumers, and a reconciliation job for the window. |
| Retry storm | Attempts multiply load while the dependency is already failing. | Budget attempts, back off with jitter, add a circuit breaker, and cap total in-flight work. |
| Ordering assumption violated | Two events for one key are processed out of order after a retry or rebalance. | Key by the entity, serialize per key, or make the handler tolerant of out-of-order events. |
| Unauthorized purge or replay | Someone deletes a queue, resets an offset or replays a DLQ to "clear" it. | Stop; require approval, an inventory, a backup of payloads and a documented rollback. |

Cross-boundary diagnostics and rollback steps are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
# broker and client versions
kafka-topics.sh --version           # Kafka, if installed
rabbitmqctl version                 # RabbitMQ, if installed
pnpm ls @aws-sdk/client-sqs amqplib kafkajs  # client versions, example package names
# the project's own tests and integration harness
pnpm test
pnpm test:integration
```

Add task-specific evidence:

- a duplicate-injection test showing one side effect for two deliveries;
- a crash test before and after ack showing no lost work;
- a poison-message test showing bounded attempts and a DLQ entry;
- a controlled burst showing age and lag recover without message expiry;
- the retention window and the age alarm threshold, recorded together.

Complete when:

- the broker, client and configuration that determine the guarantee are recorded;
- the delivery, ordering and idempotency claims are written and match the configuration;
- one message was traced end to end and every duplicate/loss window is named;
- failure behavior is bounded and has an owner and an alert;
- the selected child or broker family is named, with the unloaded ones justified;
- checks that ran are reported with results, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory.

- Children: `message-queues-design`, `message-queues-consumers`, `message-queues-operations` - select with the tables above.
- Broker families: `kafka` (`kafka-design`, `kafka-operations`, `kafka-reliability`), `rabbitmq` (`rabbitmq-design`, `rabbitmq-operations`, `rabbitmq-reliability`) and `bullmq` (`bullmq-jobs`, `bullmq-operations`, `bullmq-reliability`).
- `backend` and `backend-background-work` - job contracts and service boundaries.
- `database-transactions` - the transaction boundary behind an outbox or inbox.
- `observability` - lag, age, DLQ and end-to-end latency signals.
- `testing` - fault injection and a real-broker integration harness.
- `security-secrets` - payload protection and broker credentials.
- `reliability-incident-response` and `reliability-rollback` - a live incident.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to messaging, so this family uses official broker and client documentation and first-party guidance. No external skill is required, bundled or silently applied.

## Sources

- Apache Kafka 4.4.0 (released 2026-10-22), *Downloads* and *Documentation* - topic/partition/consumer-group model and delivery semantics. <https://kafka.apache.org/community/downloads/>, <https://kafka.apache.org/documentation/>.
- RabbitMQ 4.4.1 (released 2026-11-16), *Release Information* and *Documentation* - queue types, acknowledgements, publisher confirms and dead lettering. <https://www.rabbitmq.com/release-information>, <https://www.rabbitmq.com/docs>.
- Amazon SQS Developer Guide, *What is Amazon SQS?* - visibility timeout, at-least-once delivery and retention. <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html>.
- Enterprise Integration Patterns, *Messaging Patterns* - idempotent receiver, dead letter channel and guaranteed delivery. <https://www.enterpriseintegrationpatterns.com/patterns/messaging/>.

All sources opened 2026-12-08. The dated register with version caveats is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Broker models](references/broker-models.md) | Choosing queue vs log vs stream, or comparing managed queue, Kafka, RabbitMQ and Redis-backed jobs |
| [Delivery and idempotency](references/delivery-and-idempotency.md) | Stating a guarantee, finding duplicate/loss windows, or designing an idempotency key and outbox |
| [Failure modes](references/failure-modes.md) | A duplicate, loss, backlog, poison message or unsafe replay needs a cause, detection and rollback |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim |
