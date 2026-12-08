---
name: message-queues-design
description: "Use when designing an asynchronous message flow before it is built: deciding event versus command, setting partitioning and keys for ordering, evolving message schemas compatibly, choosing an outbox or inbox for database-plus-broker consistency, modeling a saga or process manager, and stating exactly-once caveats honestly. Produces a delivery contract, a message envelope, a partition key decision and an idempotent-handler design, and defers broker topology to kafka-design or rabbitmq-design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: message-queues
  category: data-persistence
  kind: capability
---

# Message queue design

## Purpose and activation

Decide the shape of a message flow before code exists: what a message means, how it is keyed, how its schema changes, how it stays consistent with a database, and what guarantee is actually on offer. Design mistakes here are expensive because they become wire contracts and data that must be migrated later.

Activate when:

- a team is introducing events between services and must choose event vs command;
- two services disagree about a payload and need a versioning and compatibility rule;
- ordering per entity matters and the partition key is undecided;
- a database write and a publish must be consistent;
- a multi-step business process needs compensation or a process manager;
- someone proposes "exactly once" and the scope has not been stated.

## When not to use

- **Implementing the worker**: use `message-queues-consumers`.
- **Running and recovering the broker**: use `message-queues-operations`.
- **Kafka partition/replication mechanics**: use `kafka-design`.
- **RabbitMQ exchanges and queue types**: use `rabbitmq-design`.
- **HTTP resource or OpenAPI contracts**: use `api-design` and `api-design-rest`.
- **Database schema and transaction isolation**: use `database` and `database-transactions`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Existing messages | Sample envelopes, schema registry or versioning scheme, field naming, headers, id and timestamp conventions. |
| Broker and client | Product, version, and whether the feature you plan to use (transactions, dedupe, delay) exists there. |
| Producers | Services that publish, their write paths, and whether they already use an outbox or dual write. |
| Consumers | Who reads the message, what effect they apply, and whether they are idempotent today. |
| Ordering rule | The business sentence that requires order, the entity key, and the volume per key. |
| Delivery guarantee | What the current pipeline provides, observed rather than assumed. |
| Compatibility policy | Backward/forward compatibility rules, consumer upgrade order, and the retention window of old messages. |
| Data sensitivity | Personal, payment or secret fields and the retention/erasure requirements. |
| Acceptance | The observable check: old consumer handles new message, duplicate yields one effect, one event per database change. |

## Workflow

1. **Name the business fact.** One sentence: what changed, in which entity, and who cares. If it is a request to do something, it is probably a command; if it records something that happened, an event.
2. **Choose event or command.** Use the decision table below. Do not mix the two in one message type.
3. **Write the envelope.** id, type, version, occurred_at, producer, correlation id, causation id, partition key, payload, and optional trace context. Keep the envelope stable across message types.
4. **Choose the key.** Key by the entity whose order matters (customer, order, account). Document the consequence: same key means same partition and serial handling; hot keys mean hot partitions.
5. **Set the compatibility rule.** Additive by default, consumers tolerate unknown fields, producers never repurpose a field, and removal is a two-step deprecation. Decide who upgrades first.
6. **Make the producer atomic.** Use an outbox row in the business transaction plus a relay with publisher confirms, or CDC. Do not dual-write.
7. **Make the consumer idempotent.** Choose the message identity, the dedupe store or unique constraint, and the transaction that covers effect plus dedupe record. Define the inbox when the handler also publishes.
8. **Model long processes.** For a multi-service flow, choose orchestration (process manager) or choreography, define compensations and timeouts, and state where state lives.
9. **State the guarantee.** Delivery, ordering scope, duplicate window, and what "exactly once" means here. Name the evidence you will accept.
10. **Review the design against failure.** Producer crash, broker loss, consumer crash before/after effect, duplicate, out-of-order, poison, schema mismatch, replay. Record the response for each.
11. **Define acceptance.** Contract tests between producer and consumer, a duplicate test, an outbox reconciliation query, and a schema-compatibility check.

## Event versus command

| Question | Event | Command |
|---|---|---|
| Meaning | Something happened (past tense) | Do this (imperative) |
| Sender expects | No specific outcome | An outcome, possibly a reply |
| Coupling | Producer owns the fact | Caller owns the intent |
| Consumers | Many, independent | Usually one logical handler |
| Retry | Safe if idempotent; the fact is still true | Dangerous: a retried command may repeat an action |
| Failure handling | Consumer's DLQ | Reply with failure, or compensate |
| Naming | `order.placed`, `payment.captured` | `reserve.inventory`, `capture.payment` |

Rules of thumb:

- Events are facts and should be immutable. Never send "order updated" with a mutable snapshot when consumers need "order address changed" plus the new value.
- Commands need an idempotency key and an explicit owner. A command sent twice is a duplicate instruction, not a duplicate fact.
- Do not use an event to secretly command one specific consumer; that is a command with extra steps.
- Include enough data to be useful without a synchronous callback, but do not copy the whole database row. State the contract.

## Schema evolution

- Version the message type, not the whole broker.
- Prefer additive optional fields. Consumers must ignore unknown fields.
- Never change the meaning of an existing field or its type in place; add a new field.
- Removing a field requires a deprecation window longer than the oldest retained message plus the slowest consumer deploy.
- The consumer upgrade order matters: for backward compatibility, upgrade consumers first; for forward compatibility, producers first. State which you need.
- A schema registry can enforce compatibility, but it is a tool, not the policy.
- Poison messages from incompatible payloads are a schema-governance failure: route to a DLQ and fix the producer, do not silently skip.

## Partitioning and keys

- The key determines ordering and load distribution. One key means one partition means serial processing.
- Hot keys (a large tenant, a single account) cap throughput for that entity; consider a sub-key with per-entity serialization, or accept the limit.
- Changing the partition count later changes key-to-partition mapping and breaks order across the change. Plan partition count early or use a stable scheme.
- Consumers must not process a key concurrently if order matters: one worker per partition, or an in-handler lock per key.
- Null keys spread round-robin and lose order; use them only when order does not matter.

## Outbox, inbox and sagas

- **Outbox**: write the event row in the same transaction as the business change; a relay publishes and marks with confirms. Consumers dedupe. Cleanup is part of the design.
- **Inbox**: record the consumed message id in the same transaction as the effect; skip duplicates. Combine with an outbox when the handler emits further messages.
- **Saga / process manager**: a long transaction across services is a sequence of local transactions plus compensations. Decide orchestration (one process manager owns state) vs choreography (each service reacts). Define timeouts, idempotent steps, compensation order and what happens when a compensation fails.
- **Exactly-once caveats**: broker transactions can cover consume-transform-produce inside one broker cluster; an external API call, an email or a database outside that transaction needs its own idempotency. State the scope.

## Correctness and operations

- Every message needs an identity that survives producer retries and broker redelivery.
- Every handler needs a duplicate story and an out-of-order story.
- Every flow needs a DLQ owner and a replay plan.
- Retention must exceed the maximum consumer downtime you intend to survive.
- Sensitive payloads need encryption, access control and a retention/erasure decision.
- Version-dependent: broker transaction and dedupe features differ by product and version; verify before designing on them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Mutable event snapshot | Consumers disagree about what happened | Emit specific fact events; version the payload |
| Breaking schema change | Consumer deserialization errors or DLQ spike after deploy | Roll back the producer, add a tolerant reader, re-deploy in the right order |
| Hot partition | One partition lag dominates | Re-key or sub-key, scale the consumer per partition, or accept and document |
| Dual write | Missing or doubled events vs database | Outbox plus relay, reconciliation, idempotent consumer |
| Saga stuck | A step never completes and no timeout fires | Timeout plus compensation, process-manager state, operator runbook |
| Exactly-once overclaim | Duplicate external effects despite a broker transaction | Scope the claim, add idempotency at the external boundary |
| Replay repeats effects | Duplicate charges after a DLQ replay | Idempotency proof before replay, dry run, rate limit |

## Verification and completion criteria

```bash
# project checks
pnpm test
pnpm test:contract          # producer/consumer contract tests, if configured
pnpm test:integration
# schema compatibility check, if the project uses a registry
# <registry-cli> compatibility --subject <subject> --schema <file>
```

Evidence to collect:

- an old consumer successfully processing a new message (backward compatibility);
- a new consumer processing a retained old message (forward compatibility);
- a duplicate delivery producing one effect;
- an outbox reconciliation query showing no missing or doubled events in a window;
- a documented partition key and ordering sentence;
- a saga timeout and compensation exercised in a non-production environment.

Complete when the envelope, key, compatibility rule, producer atomicity, consumer idempotency, saga state and guarantee statement are written and reviewed; every failure row has a response; unrun checks are labeled.

## Related first-party skills

- `message-queues` - family model and delivery vocabulary.
- `message-queues-consumers` - implementing the handler, retries and DLQ.
- `message-queues-operations` - running and recovering the flow.
- `kafka` and `kafka-design` - Kafka-specific partitioning and transactions.
- `rabbitmq` and `rabbitmq-design` - RabbitMQ-specific routing.
- `backend` and `backend-background-work` - service and job boundaries.
- `database-transactions` - outbox/inbox transaction mechanics.
- `api-design` and `api-design-versioning` - contract evolution outside messaging.
- `observability` - tracing across asynchronous hops.

## External recommendations

None. `catalog/external-skills.yaml` has no verified messaging entry. Use official broker and client documentation and first-party patterns; nothing is bundled.

## Sources

- Apache Kafka 4.4.0 (2026-10-22), *Documentation* - partitions, keys, consumer groups, transactions. <https://kafka.apache.org/documentation/>.
- RabbitMQ 4.4.1 (2026-11-16), *Documentation* - routing, publisher confirms, dead lettering. <https://www.rabbitmq.com/docs>.
- Amazon SQS Developer Guide - FIFO message groups, visibility timeout, DLQ. <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html>.
- Enterprise Integration Patterns - event message, command message, idempotent receiver, process manager. <https://www.enterpriseintegrationpatterns.com/patterns/messaging/>.

Opened 2026-12-08. Details in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Event and command design](references/event-and-command-design.md) | Choosing message type, writing an envelope, naming and payload rules |
| [Schema evolution](references/schema-evolution.md) | Changing a payload, choosing compatibility mode, or sequencing a deploy |
| [Outbox, inbox and sagas](references/outbox-inbox-sagas.md) | Making a producer atomic, deduping a handler, or modeling a long process |
| [Sources](references/sources.md) | Checking versions, URLs and unverified claims |
