# Reliability overview

Load this when deciding publisher confirms, consumer acknowledgements, dead-lettering or the queue type. Deeper mechanics live in `rabbitmq-reliability`.

## The two independent confirmations

- **Publisher confirm**: broker → publisher. Enabled with `confirm.select`. It means the broker (and, for replicated queues, a quorum of replicas) accepted the message.
- **Consumer acknowledgement**: consumer → broker. `basic.ack` (positive), `basic.nack` or `basic.reject` (negative, with `requeue`).

They are orthogonal. A confirmed publish can still be consumed and lost by a crashing consumer with auto-ack.

## Durability chain

A message survives a broker restart only when all of these hold:

1. exchange is durable;
2. queue is durable (quorum queues are always durable);
3. message is published persistent (AMQP 0-9-1 `delivery_mode=2`);
4. the publisher used confirms and received an ack.

Quorum queues always persist messages regardless of delivery mode, but a dead-lettered message keeps its original delivery mode.

## Queue type selection

| Requirement | Classic | Quorum | Stream |
|---|---|---|---|
| Replicated, highly available | No (mirroring removed in 4.0) | Yes (Raft) | Yes |
| Very large backlog | Weak | Weak (5M+ is a stream case) | Strong |
| Replay / multiple independent readers | No | No | Yes |
| Dead-lettering | Yes | Yes | No |
| TTL / max length | Yes | Yes | Retention only |
| Priorities | Yes (`x-max-priority`) | Yes (0–31 strict since 4.3) | No |
| Temporary / exclusive | Yes | No | No |
| Latency floor | Lower | Higher | Depends |

Pick quorum for durable work that must not be lost, streams for fan-out/replay/large backlogs, classic for short-lived or low-risk queues.

## Dead-lettering

Messages are dead-lettered when:

1. negatively acknowledged with `requeue=false`;
2. per-message TTL expires;
3. a length limit drops them;
4. a quorum queue exceeds its delivery limit.

Queue expiry does **not** dead-letter. A missing DLX silently drops messages, so declare the DLX and its bindings.

Dead-lettering is republishing and can fail. Quorum queues support `at-least-once` dead-lettering via `dead-letter-strategy` plus `overflow: reject-publish`; the default is `at-most-once`.

## Prefetch

`basic.qos` bounds unacknowledged deliveries per channel or consumer. `0` means unlimited. Common guidance is 100–300 for throughput. Quorum queues cap consumer prefetch at 2000 and reject global QoS.

## Flow control

Memory and disk alarms block publishing connections cluster-wide while consumers keep receiving. Clients that support `connection.blocked` are notified. Treat a block as backpressure, not as an error to suppress.
