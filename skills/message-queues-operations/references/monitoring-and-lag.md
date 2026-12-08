# Monitoring, lag and capacity

Version anchor: signal names and units differ by broker and client. Confirm metric names in the installed Kafka 4.4.0, RabbitMQ 4.4.1 or SQS/monitoring documentation (2026-12-08).

## Signals that matter

| Signal | What it answers | Notes |
|---|---|---|
| Age of oldest unprocessed message | How long is a user waiting? | The best single health signal; catches a stuck partition |
| Consumer lag per partition | How much work is behind? | Necessary, but a total can hide one bad partition |
| Queue depth / messages ready | How much is waiting? | For queue-style brokers; include unacked/in-flight |
| Publish rate vs consume rate | Will it drain before retention? | If publish > consume for longer than retention, expiry is certain |
| Processing latency (p50/p95/p99) | Is the handler slower? | Correlate with downstream latency |
| Error rate by class | Is it failing or just slow? | Transient vs permanent changes the response |
| Retry and DLQ rate | Is failure accumulating? | DLQ growth on a critical flow pages |
| Consumer restarts / rebalance count | Is the group churning? | Explains pauses and duplicates |
| In-flight / prefetch utilization | Is concurrency saturated or misconfigured? | High in-flight plus high latency means overload |
| Broker disk and retention headroom | How close to data loss? | Alarm on headroom, not 100 percent |
| Broker CPU, IO, network, under-replicated partitions | Is the broker the bottleneck? | Broker-specific; `kafka-operations` / `rabbitmq-operations` |

## Lag is not one number

- **Consumer lag** = log end offset - committed offset (Kafka-style). It counts messages, not time.
- **Time lag** = now - timestamp of the message at the committed offset. It maps to user impact but is noisier.
- **Age** = now - timestamp of the oldest unprocessed message. It is the worst-case wait and is robust to throughput changes.
- **Depth** = stored messages, including unacked and delayed. A retry queue inflates it without meaning users are waiting.

Track at least age and per-partition lag. Averages lie: one partition at ten hours and nine at zero can average to one hour.

## Thresholds

Derive, do not copy:

1. Start from the SLO: "95 percent of messages processed within 2 minutes".
2. Warn at a fraction of the budget: age > 2 minutes sustained for 10 minutes.
3. Page when the budget is exhausted or retention is at risk: age > half of retention.
4. Disk: warn at 70-80 percent of usable space, page at a level that leaves time to act.
5. DLQ: page on any growth for a critical flow; warn for bulk flows.

Record the baseline (normal age, lag, rate) so the threshold has a reason. Revisit after traffic changes.

## Dashboards

A useful first screen:

- age of oldest message, by queue/partition, with the SLO line;
- publish and consume rates, and the ratio;
- lag heatmap by partition;
- DLQ depth and rate;
- consumer restarts and rebalances;
- processing latency percentiles and downstream latency;
- broker disk headroom and under-replicated or down resources.

Keep the number of panels small enough to read during an incident. Put the runbook link on the dashboard.

## Capacity calculation

```
disk ~= throughput (bytes/s) x retention (s) x replication factor
        + index and overhead
        + DLQ and retry copies
        + headroom for bursts and compaction
```

Worked shape, not a recommended default: at 10 MB/s of payload, 24 h retention and replication factor 3, payload storage is about 2.6 TB before overhead. Use your own measured numbers; they are not universal. Check both time-based and size-based retention, and remember that a burst can hit the size limit before the time limit.

## Alert quality

- Alert on symptoms: age, DLQ growth, no consumer. Do not page on a single broker metric that users do not feel.
- Every alert needs an owner, a runbook and a clear action. An alert nobody can act on trains people to ignore alerts.
- Use `for:` durations to avoid flapping, but not so long that the page arrives after the retention risk.
- Distinguish "slow" (drainable) from "stuck" (needs a human). A poison message needs a different page than a traffic spike.
- Review alerts after every incident: which fired, which should have, which were noise.

## During an incident

1. Read age first, then per-partition lag, then rates.
2. Decide: traffic spike, slow dependency, stuck consumer, poison message, broker problem or disk.
3. Check the consumer logs and the dependency before scaling.
4. Record timestamps and actions; you will need them for the postmortem.
5. Do not purge or reset offsets to make the graph look better.
