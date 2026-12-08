# Delivery and acknowledgements

Version anchor: broker-neutral mechanics. Broker and client specifics belong to the installed Kafka 4.4.0, RabbitMQ 4.4.1 or SQS client and are owned by the `kafka` and `rabbitmq` skills.

## The acknowledgement contract

An acknowledgement is the consumer telling the broker "this delivery is finished; you may forget it". Everything else follows from that:

- If you ack before the effect is durable, a crash loses the work.
- If you ack after the effect is durable, a crash between them duplicates the work.
- If you never ack, the message is redelivered after a timeout and the queue may stall.

There is no third option that removes the window. You choose which side to make safe: loss is unacceptable, so prefer duplicates and make the effect idempotent.

## Ack modes

| Mode | Behavior | Use |
|---|---|---|
| Auto-ack on receipt | Broker considers it done when delivered | Only disposable work with no side effect |
| Auto-ack on handler return | Client acks if the handler did not throw | Simple consumers, but a crash after the effect still duplicates |
| Manual ack after commit | Handler acks explicitly | Payments, notifications, any durable effect |
| Batch ack | One ack covers many deliveries | High throughput with careful partial-failure handling |

Version-dependent: the exact API (`ack`, `nack`, `reject`, `commitSync`, `commitAsync`, `DeleteMessage`, `acknowledge`) and whether a redelivery gets a new delivery tag or the same message id differ by broker and client. Confirm in the client documentation before writing code.

## Offset-based consumers

For log-style brokers the consumer commits a position, not an individual ack.

- Commit after processing, not on a timer that can outrun the handler.
- `commitSync` blocks and is safer; `commitAsync` can reorder and lose the latest position unless callbacks are handled.
- A batch commit advances past every record in the batch. If one failed, you must replay the batch idempotently or track per-record completion.
- Rebalances revoke partitions. In-flight records for a revoked partition may be completed by the old owner while the new owner reprocesses them: expect duplicates at every deploy or scale event.
- Cooperative rebalancing reduces the pause but does not remove duplicates.

## Visibility timeouts and leases

For queue-style brokers a received message is invisible for a lease period.

- If processing can exceed the lease, extend it (heartbeat) or the message is delivered to a second consumer while the first still works.
- A very long lease hides failures and slows recovery after a crash; a very short one multiplies duplicates.
- Concurrent processing of the same message is the worst duplicate: two workers race on the same effect at the same time. The unique constraint must handle it, not only the sequential replay.
- On shutdown, explicitly return unacked messages if the client supports it, rather than waiting for the lease to expire.

## In-flight limits

The number of unacked deliveries per consumer (prefetch/QoS/max in-flight) controls:

- memory, because each delivery holds a payload and a handler;
- fairness, because one consumer can hoard messages it cannot process;
- duplicate blast radius, because every in-flight message can be redelivered after a crash.

Start from downstream capacity: `in_flight <= workers * capacity_per_worker`, and cap the total across replicas.

## A test that proves the timing

1. Arrange a handler that records "effect started", performs the effect, then acks.
2. Kill it after the effect and before the ack. Restart.
3. Assert the message is redelivered and the effect is applied exactly once (dedupe or conditional write).
4. Repeat with a kill before the effect. Assert it is retried, not lost.
5. Force a lease expiry with a slow handler. Assert the concurrent duplicate is safe.

Record what the broker did (redelivery delay, new delivery id, attempt count) rather than assuming.

## Shutdown interaction

A graceful drain is part of ack design: stop fetching, finish or return in-flight deliveries, then exit within the orchestrator's kill timeout. A hard kill leaves unacked messages invisible for the rest of the lease, which looks like a backlog even though the work is gone.

## Common mistakes

- Acking in a `finally` block after an exception.
- Committing an offset in a separate thread from the handler without ordering.
- Assuming a redelivery has the same delivery tag or the same headers.
- Setting prefetch to an "efficient" high number without measuring downstream capacity.
- Treating a rebalance as rare; deploys and autoscaling trigger it.
