# Concurrency, ordering and backpressure

Version anchor: mechanics are broker-neutral. Prefetch/QoS names and limits differ by client and broker; confirm against the installed Kafka 4.4.0, RabbitMQ 4.4.1 or SQS client (2026-12-08).

## Three different numbers

1. **Replicas** - consumer processes or pods.
2. **Concurrency per process** - handler slots or threads.
3. **In-flight limit / prefetch** - messages delivered but not yet acked.

Effective parallelism is bounded by the smallest of these and by the number of partitions or shards. For log-style brokers, consumers beyond the partition count sit idle. For queue-style brokers, all consumers compete for the same messages.

Throughput is also bounded by the slowest downstream dependency. Increasing concurrency past that point increases queueing, timeouts and duplicates, not completed work.

## Ordering

- Order is guaranteed only within a partition, queue or message group.
- Route all messages for one entity to the same key/partition if order matters.
- Serialize per key inside the handler if concurrency exceeds one per key.
- Retries, retry topics and rebalances can reorder. A handler that tolerates out-of-order events (state machine, version check) is more robust than a pipeline that assumes order.
- Head-of-line blocking is the cost of strict order: one poison message stops the key. Bound the retry and park it deliberately.

State the ordering requirement as a business sentence: "for one order, `paid` must be applied before `shipped`". If the sentence is "everything must be in order", challenge it; global order is expensive and rarely needed.

## Backpressure

Backpressure is the system telling the producer to slow down instead of buffering until it dies.

- **Pull-based consumers** naturally apply backpressure: do not fetch faster than you can finish. Prefetch defeats this if set too high.
- **Pause/resume** the consumer when a dependency is degraded or latency crosses a threshold.
- **Bounded buffers** inside the handler; an unbounded in-memory queue converts a slow dependency into an OOM.
- **Shed or reject at the edge** for low-priority work before retention expires; classify work by importance.
- **Scale on age and lag trend**, with a cap from downstream capacity. Scaling on queue depth alone reacts late and can overwhelm a dependency.
- **Rate limit** the producer or the consumer per tenant when one workload starves others.

## Isolation

- One slow message type should not starve the rest: separate queues, pools or bulkheads by type or tenant.
- Per-message deadlines are shorter than the lease and the caller's budget.
- Circuit breakers around dependencies, with a half-open probe rather than an immediate full retry.
- Separate retry queues from the main path so delayed work does not block fresh work.

## Graceful shutdown

1. On SIGTERM, set readiness false so no new traffic or deliveries are routed.
2. Stop fetching / pause the consumer.
3. Finish in-flight work, or explicitly nack/return it if the deadline is near.
4. Flush commits and close connections.
5. Exit before the orchestrator's kill timeout.

Configure the drain deadline shorter than the kill timeout. For long-running work, checkpoint or extend the lease; a hard kill leaves messages invisible until the visibility timeout or session expires. Test with a deploy under load, not only a unit test.

## Sizing method

1. Measure per-message latency at the 95th percentile and downstream capacity (requests per second, connection pool).
2. Set in-flight per replica so `in_flight / p95_latency <= downstream_capacity / replicas`.
3. Cap replicas by partition count and downstream limit.
4. Load test with a burst, watch age, lag, error rate and duplicates, then adjust.
5. Record the numbers and the environment; they are not universal.

## Common mistakes

- Assuming more consumers means more throughput.
- Prefetch tuned for benchmark numbers rather than handler memory and downstream limits.
- Concurrency that silently breaks per-key order.
- No pause path, so an outage becomes a backlog that expires.
- Shutdown that drops in-flight work or waits past the kill timeout.
- Autoscaling on depth while age keeps rising because consumers are stuck on a poison message.
