# Queue types and durability

Load this when choosing a queue type, deciding durability or configuring confirms.

## Queue types

### Classic queues
- Single replica by default; classic mirroring was removed in RabbitMQ 4.0.
- Support durable, transient, exclusive and auto-delete properties, TTL, max length, DLX, priorities (`x-max-priority`), and consumer priorities.
- Kept for short-lived, client-specific or low-risk work, and for cases where latency matters and data safety does not.
- Can be non-durable; non-durable non-exclusive classic queues are deprecated from 4.3.

### Quorum queues
- Replicated through Raft; always durable; never exclusive.
- `x-queue-type: quorum` at declaration; group size defaults to 3 (configure with `x-quorum-initial-group-size`).
- Publisher confirms are issued once a quorum of replicas accepted the message.
- Support TTL, length limits (not `reject-publish-dlx`), DLX with optional `at-least-once` dead-lettering, strict priorities 0–31 (4.3+), single active consumer, consumer timeout and delayed retry.
- Default delivery limit is 20 since 4.0; exceeding it drops or dead-letters the message.
- No global QoS; prefetch is capped at 2000.
- Higher latency than classic because of consensus.

### Streams
- Append-only replicated log with non-destructive reads; `x-queue-type: stream`.
- Retention via `x-max-age` and `x-max-length-bytes`, not TTL.
- No DLX, priority or consumer priority; consumers set an offset (`first`, `last`, `next`, timestamp, interval or number) and must use QoS.
- Best for large fan-out, replay and very large backlogs.
- Super streams partition a large stream; create with `rabbitmq-streams add_super_stream`.
- Data safety: streams do not fsync on every confirm; quorum queues are stronger for must-not-lose messages.

## Durability

A message survives a broker restart only when the exchange is durable, the queue is durable, the message is persistent and the publish was confirmed.

- AMQP 0-9-1 persistence is `delivery_mode=2`.
- Quorum queues persist regardless of delivery mode, but dead-lettered messages keep their original mode.
- Transient messages are discarded on node restart even in durable queues.
- Declarations must match: durable is not a tunable once a queue exists.

## Publisher confirms

- Enable per channel with `confirm.select`.
- The broker acks (`basic.ack`) or nacks (`basic.nack`) each published message; confirmations may be batched with `multiple`.
- For unroutable messages, the confirm arrives after the exchange finds no queue; with `mandatory`, `basic.return` is sent first.
- Confirms for persistent messages can take hundreds of milliseconds because of batched fsync.
- Handle nacks by republishing with deduplication, and handle returns for unroutable messages.
- Confirms do not guarantee consumption; pair them with manual acks.

## Choosing

| Requirement | Recommendation |
|---|---|
| Must not lose accepted work | Quorum queue + confirms + manual ack + DLX |
| Replay or many independent readers | Stream with retention |
| Temporary RPC reply queue | Exclusive, server-named classic |
| Very large backlog | Stream, or review topology for sharding |
| Lowest latency, loss acceptable | Classic |

Verify the installed version before relying on any of these behaviours.
