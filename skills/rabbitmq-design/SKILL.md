---
name: rabbitmq-design
description: "Design RabbitMQ topology and delivery guarantees: exchange types and routing keys, queue types (classic, quorum, stream), durability, TTL, dead-lettering, message priority, single active consumer and publisher confirms. Use when deciding how messages are routed, where they are stored, how long they live and what happens when they cannot be processed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rabbitmq
  category: data-persistence
  kind: capability
---

# RabbitMQ design

## Purpose and activation

Outcome: a declared topology and delivery contract that routes each message to the right queues, stores it with the durability the use case needs, bounds its lifetime and failure path, and makes confirm/ack behaviour explicit.

This capability owns the structural decisions: exchange type, routing-key grammar, queue type, durability, TTL, length limits, dead-lettering, priority, single active consumer and the publisher-confirm strategy. Runtime failure recovery and cluster operations belong to `rabbitmq-reliability` and `rabbitmq-operations`; broker-neutral queue theory belongs to `message-queues-design`.

Activate when:

- designing exchanges, bindings and routing keys for a new or migrated system;
- choosing between classic, quorum and stream queues;
- deciding durability, persistence and whether to enable publisher confirms;
- adding TTL, max length, dead-letter exchanges or retry queues;
- using priority queues or single active consumer;
- reviewing declarations that conflict or are not idempotent.

## When not to use

| Concern | Use instead |
|---|---|
| Broad RabbitMQ work spanning routing, reliability and operations | `rabbitmq` |
| Ack timeout, poison-message loops, quorum loss, partitions, backup/restore | `rabbitmq-reliability` |
| Cluster, alarms, monitoring, upgrade, capacity | `rabbitmq-operations` |
| Broker-neutral queue semantics and consumer patterns | `message-queues-design`, `message-queues-consumers` |
| Kafka topic and partition design | `kafka-design` |
| Application event schema and service boundaries | `backend`, `api-design` |
| Telemetry and dashboards | `observability` |

## Project discovery

| Area | What to find |
|---|---|
| Version | Broker version; 3.x versus 4.x changes exchange/queue defaults and removes mirrored queues. |
| Client | Library and version, AMQP 0-9-1 or 1.0, confirm and QoS APIs. |
| Existing topology | Exchanges, types, bindings, routing keys, queues, alternate exchanges, E2E bindings. |
| Queue types | `x-queue-type` per queue, group size, classic versus quorum versus stream. |
| Durability | Durable flags, message persistence, confirms enabled, ack mode. |
| Lifetime | `x-message-ttl`, `x-expires`, `x-max-length`, `x-max-length-bytes`, overflow behaviour. |
| Failure path | DLX, retry queues, delivery limit, poison-message handling. |
| Ordering | Single active consumer, consumer priorities, partitioning exchanges. |
| Policies | `list_policies` and operator policies; which keys are policy-driven versus declaration-time. |
| Workload | Message size, rate, fan-out, backlog, ordering, retention. |
| Acceptance | Loss, duplicate and ordering tolerance; latency target; who accepts residual risk. |

Do not assume a queue type or default. `x-queue-type` is fixed at declaration and classic is the default unless a default queue type is configured.

## Workflow

1. **Model messages and consumers.** List message classes, their producers, their consumers and whether each consumer needs every message or a share of the work.
2. **Choose the exchange type.** Direct for exact commands, topic for hierarchical events, fanout for broadcast, headers only when keys are a poor fit. Prefer the simplest type that expresses the routing.
3. **Define the routing-key grammar.** Document segments and wildcards, version it, and keep it stable. Validate that `*`/`#` patterns match only what you intend.
4. **Assign queues.** One queue per service or consumer group. Separate work queues (competing consumers) from fan-out queues (one per subscriber).
5. **Choose queue type.** Quorum for durable, replicated, must-not-lose work; stream for large fan-out, replay or very large backlogs; classic for short-lived or low-risk queues. Record the reason.
6. **Set durability and confirms.** Durable exchange and queue, persistent messages, publisher confirms for any publisher that cannot lose data. Decide how nacks and returns are handled.
7. **Bound lifetime and size.** Set message TTL, queue TTL for idle queues, and max length with an explicit overflow policy. Choose values from retention requirements and capacity, never from a copied default.
8. **Design the failure path.** A DLX plus a bounded retry topology, a delivery limit for quorum queues, and an inspectable final queue. Ensure the DLX exists and is bound.
9. **Decide priority and ordering.** Use separate queues per priority class first; add priority queues only when head-of-line blocking is measured. Use single active consumer or a stream when order matters.
10. **Verify declarations.** Declare the full topology in a disposable vhost, confirm idempotence, publish and trace each path, force a dead-letter, then export definitions and diff.
11. **Report.** Give the topology diagram, queue-type and durability rationale, TTL/DLX values, confirm strategy, evidence and untested assumptions.

### Exchange selection

| Need | Exchange | Reason |
|---|---|---|
| One event, several independent services | `fanout` or `topic` with one queue per service | Each service gets a copy |
| Route by entity and action | `topic` (`orders.*.created`) | Hierarchical matching |
| Command to a named handler | `direct` | Exact key |
| Point-to-point to a known queue | default exchange | Queue name is the key |
| Multi-attribute routing | `headers` | Keys would be contrived |

### Queue-type decision

| Question | Classic | Quorum | Stream |
|---|---|---|---|
| Must survive node loss? | No | Yes | Yes |
| Replay or multiple independent readers? | No | No | Yes |
| Backlog in the millions? | Weak | Weak | Strong |
| Needs DLX or TTL? | Yes | Yes | No |
| Temporary or exclusive? | Yes | No | No |
| Lowest latency? | Yes | Higher | Varies |

## Correctness, security and performance

**Correctness**

- Durability requires durable exchange, durable queue, persistent message and a confirm. Missing one breaks the chain.
- Quorum queues are always durable and never exclusive; do not declare them transient.
- Declarations with mismatched properties fail with `PRECONDITION_FAILED`; keep one canonical declaration.
- Per-message TTL and per-queue TTL: the lower value wins. Expired messages may sit behind unexpired ones until they reach the head.
- A message dead-lettered to a missing exchange is dropped. Declare the DLX and its bindings.
- Streams do not support TTL, DLX or priority; use retention instead.
- Priority values above a classic queue's maximum are treated as the maximum; quorum queues clamp to 0–31 and treat missing priority as 4.
- `x-max-priority` and `x-queue-type` cannot be set by policy and cannot change after declaration.

**Security**

- Scope vhost permissions per service; use separate users and avoid `guest`.
- Keep TLS for clients and inter-node traffic, and protect the Erlang cookie.
- Do not encode secrets or personal data into routing keys, queue names or headers.
- Exported definitions contain password hashes; treat them as sensitive.

**Performance and operations**

- A queue replica is single-core bound; prefer more queues over one giant queue.
- Quorum queues replicate every message and keep it on disk; expect higher latency than classic.
- Streams are disk-I/O heavy; set `x-max-age` or `x-max-length-bytes` retention.
- High prefetch and large backlogs raise broker memory.
- Classic priority queues cost a sub-queue per priority; use a small number.
- Broad `#` bindings multiply copies across queues.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Non-durable queue or message | Lost on restart | Durable declarations, persistent publish, confirms; prove with restart |
| Missing DLX binding | Poison messages disappear | Declare and bind DLX; test dead-lettering |
| TTL backlog | Expired messages still counted | Consumers online; prefer queue TTL or purge when freeing space |
| Declaration mismatch | `PRECONDITION_FAILED` on startup | Align every client on one declaration; delete only with approval |
| Shared queue | Services steal each other's messages | Split into one queue per service |
| Priority starvation | Low-priority messages never delivered | Separate queues per class; avoid strict quorum priorities for mixed traffic |
| Stream misuse | No TTL/DLX as expected | Use retention; move failure handling upstream |
| Policy conflict | Unexpected effective TTL/max-length | Give policies explicit priorities; inspect matching policy |

Stop and report when the queue type, durability requirement or vhost ownership is unknown. Do not delete or redeclare a production queue to resolve a mismatch without approval and a definitions backup.

## Verification and completion criteria

- The topology is declared in a disposable vhost without errors.
- Each routing path is traced with a test message.
- A rejected message reaches the dead-letter queue.
- A restart test records whether the message survived.
- Confirms and acks are demonstrated or marked unverified.
- Definitions are exported and diffed.
- Queue types and TTL/DLX values are documented with their rationale.

Complete when the requester can answer: what routes where, what survives which failure, what may duplicate, how long messages live, and what was not tested.

## Related first-party skills

- `rabbitmq` — family entry for broad or cross-cutting work.
- `rabbitmq-reliability` — delivery guarantees, retries, quorum safety, DR.
- `rabbitmq-operations` — cluster, alarms, monitoring, upgrade.
- `message-queues-design` and `message-queues-consumers` — broker-neutral design and consumer semantics.
- `backend` and `database` — event contracts and outbox storage.
- `observability-metrics` — queue and consumer metrics.

Load only what the task needs; family links are advisory, not transitive.

## External recommendations

None. RabbitMQ design behaviour is defined by its official documentation and the installed broker version; no optional external skill applies.

## Sources

- RabbitMQ, *Exchanges* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/exchanges
- RabbitMQ, *Queues* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/queues
- RabbitMQ, *Quorum Queues* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/quorum-queues
- RabbitMQ, *Streams* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/streams
- RabbitMQ, *Time-to-Live* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/ttl
- RabbitMQ, *Dead Letter Exchanges* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/dlx
- RabbitMQ, *Priority* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/priority

Version note: current release checked 2026-12-08 is RabbitMQ 4.4.1. 3.x differs (mirrored classic queues, Mnesia); 4.0–4.2 differ in priority and retry behaviour. Discover the deployed version before advising.

## Reference map

| File | Load when |
|---|---|
| [Exchanges and routing](references/exchanges-and-routing.md) | Choosing exchange types, binding keys or a routing grammar. |
| [Queue types and durability](references/queue-types-and-durability.md) | Selecting classic/quorum/stream, durability or confirms. |
| [TTL, DLX and priority](references/ttl-dlx-and-priority.md) | Setting lifetimes, length limits, retries, priority or ordering. |
| [Sources](references/sources.md) | Checking versions, defaults or citations. |
