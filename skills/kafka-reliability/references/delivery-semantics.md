# Delivery semantics: acks, ISR, idempotence and transactions

## When to load this reference

Load when choosing or auditing producer guarantees, deciding whether a transaction is warranted, or stating exactly-once boundaries for a pipeline.

## The durability chain

A record is durable only if every link holds:

```
producer acks=all
  -> topic replication factor >= 3
  -> min.insync.replicas >= 2
  -> broker does not elect a non-ISR leader (unclean election off)
```

Any weaker link caps the guarantee, regardless of the others.

- `acks=0`: no acknowledgment; the client cannot know whether the broker received the record. Only for lossy telemetry.
- `acks=1`: the leader acknowledges before followers replicate. A leader failure can lose acknowledged records.
- `acks=all` (`-1`): waits for the ISR. Combined with `min.insync.replicas`, the broker rejects writes when the ISR is too small (`NotEnoughReplicas`, `NotEnoughReplicasAfterAppend`).

`min.insync.replicas` is a topic/broker setting with a default of 1 in Kafka 4.4. That default is why RF 3 alone does not protect you. Set it explicitly (2 for RF 3) and verify with `kafka-configs.sh --describe`.

## Idempotent producer

`enable.idempotence=true` gives each producer a producer ID and per-partition sequence numbers. The broker rejects duplicate batches from retries within that producer session and preserves per-partition order.

It does not:

- survive a producer restart with the same identity (a new producer ID is assigned),
- deduplicate across applications,
- make an external side effect idempotent.

The interaction between `retries`, `max.in.flight.requests.per.connection` and idempotence matters; the producer config documentation states the exact rules for the installed release. Prefer idempotence over hand-tuned in-flight settings.

## Transactions

```
initTransactions()
beginTransaction()
send(record)                     // possibly many partitions
sendOffsetsToTransaction(offsets, groupMetadata)
commitTransaction()              // or abortTransaction()
```

Properties:

- `transactional.id` is stable across restarts of one logical instance and fences older instances that try to use the same ID.
- The transaction coordinator writes prepare/commit/abort markers. Consumers with `isolation.level=read_committed` do not see aborted records.
- Offsets sent in the transaction commit atomically with the produced records, which gives exactly-once for Kafka-to-Kafka consume-transform-produce.
- Transactions add latency and coordinator load; an external API call is outside them.

`read_uncommitted` (the default isolation for consumers unless set) can observe aborted records; use `read_committed` for EOS consumers.

## What exactly-once means

| Scope | Mechanism | Holds when |
|---|---|---|
| Producer retries | Idempotence | One producer session |
| Kafka-to-Kafka with offsets | Transactions | Consumers read committed, transactional ID unique |
| Kafka-to-external side effect | Idempotent boundary | The external system supports a dedupe key or the app has an inbox/outbox |
| Database plus Kafka | Outbox/inbox or a shared transaction | The two systems cannot share a native transaction |

State which scope you mean. "Exactly-once" without a scope is a claim, not a guarantee.

## Ordering

Kafka orders records within a partition. Order is preserved under retries when idempotence is on, or when `max.in.flight.requests.per.connection=1` with retries. Multiple producers for the same key, a partition-count change, or parallel consumption inside an application can break it. If the application needs ordered effects, attach a monotonic version and reject stale updates.

## Consumer side

- Commit after processing for at-least-once; commit before for at-most-once.
- A transactional consumer should be configured with `read_committed` and, for EOS, have its offsets committed through the producer transaction rather than by `commitSync`.
- `auto.offset.reset` applies only when there is no valid committed offset. Make the effective value explicit.

## Failure matrix

| Scenario | Outcome with at-least-once | Control |
|---|---|---|
| Consumer crashes after effect, before commit | Duplicate | Idempotent effect |
| Consumer crashes after commit, before effect | Loss | Commit after effect |
| Producer retries after timeout | Duplicate or gap | Idempotence |
| Leader fails with `acks=1` | Loss | `acks=all` + min ISR |
| Non-ISR leader elected | Loss | Keep unclean election off |
| Transaction aborted | Filtered only with `read_committed` | Set isolation |

## Acceptance tests

- Stop a broker during a produce/consume round trip; no acknowledged record is lost.
- Kill a consumer between effect and commit; the effect occurs once.
- Abort a transaction; a `read_committed` consumer never sees the records, a `read_uncommitted` one does.
- Restart a producer; the dedupe story is stated.
- Replay a window; the downstream state matches.
