# Confirms and acknowledgements

Load this when designing publish or consume confirmation, choosing ack modes or tuning prefetch.

## Publisher confirms

- Per channel: `confirm.select` (the client API varies).
- The broker returns `basic.ack` or `basic.nack` for each published message, possibly batched with `multiple`.
- Delivery tags are per channel and monotonically increase from 1 after confirm mode starts.
- For persistent messages to durable queues, the ack is sent after the message is written to disk; batched fsync means hundreds of milliseconds under load.
- For quorum queues, the ack follows replication to a quorum of members.
- For unroutable messages, the confirm arrives after routing finds no queue. With `mandatory`, `basic.return` precedes it.
- Handle nacks by republishing with deduplication.
- Confirms are asynchronous and can arrive out of order relative to publishes; do not assume one-to-one ordering.

## Consumer acknowledgements

- Modes: automatic (ack on delivery) or manual.
- Manual methods: `basic.ack`, `basic.nack` (RabbitMQ extension, supports `multiple`), `basic.reject` (single delivery).
- Ack on the same channel that delivered the message.
- Double ack or unknown tag closes the channel with `PRECONDITION_FAILED`.
- Unacked deliveries are requeued when the channel or connection closes, with `redelivered=true`.
- Ack after the side effect is committed, not before.

## Prefetch (QoS)

- `basic.qos` bounds unacknowledged deliveries per channel or consumer.
- `0` means no limit.
- Common range 100–300 for throughput; `1` is safest but slow.
- Quorum queues cap at 2000 and reject global QoS.
- High prefetch increases broker memory and redelivery volume after a crash.
- Prefetch has no effect on `basic.get`.

## Delivery acknowledgement timeout

- Default 30 minutes, quorum queues only from 4.3.
- On timeout, AMQP 1.0 gets `released`; AMQP 0-9-1 cancels the consumer (if it supports cancel notifications) or closes the channel; MQTT ends the subscription.
- Configure with `consumer_timeout` or the `x-consumer-timeout` queue argument.
- Long-running handlers must either finish within the timeout or renew their design.

## Checklist

- [ ] Confirms enabled on every must-not-lose publisher.
- [ ] Nack and return handlers present.
- [ ] Ack after processing, not before.
- [ ] Prefetch measured, not defaulted.
- [ ] Idempotent consumers keyed by message id.
- [ ] Timeout known for long handlers.
