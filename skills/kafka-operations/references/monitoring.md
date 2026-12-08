# Monitoring Kafka: the signals that matter

## When to load this reference

Load when choosing Kafka metrics, interpreting an alert, or deciding whether a symptom is broker, controller, group or client. Metric names below are from the Apache Kafka monitoring documentation for the 4.4 line; always confirm the exact MBean against the installed release.

## Broker health

| Signal | MBean (short) | Healthy | Means |
|---|---|---|---|
| Under-replicated partitions | `kafka.server:type=ReplicaManager,name=UnderReplicatedPartitions` | 0 at steady state | A replica is behind; expected briefly during restart |
| Under min ISR | `...UnderMinIsrPartitionCount` | 0 | `acks=all` writes are failing for those partitions |
| At min ISR | `...AtMinIsrPartitionCount` | 0 ideally | One more loss rejects writes |
| Offline replicas | `...OfflineReplicaCount` | 0 | A replica is unavailable |
| ISR shrink/expand | `...IsrShrinksPerSec`, `...IsrExpandsPerSec` | ~0 | Churn points to lag, GC or network |
| Leader count / partition count | `...LeaderCount`, `...PartitionCount` | Evenly spread | Skew causes hot brokers |
| Offline log directories | `kafka.log:type=LogManager,name=OfflineLogDirectoryCount` | 0 | Disk failure or full disk |
| Request latency | `kafka.network:type=RequestMetrics,name=TotalTimeMs` | Stable percentiles | Queue, local, remote and response time reveal the bottleneck |
| Request handler idle | `kafka.server:type=KafkaRequestHandlerPool,name=RequestHandlerAvgIdlePercent` | Comfortably above 0 | Low values mean CPU saturation |
| Network processor idle | `kafka.network:type=SocketServer,name=NetworkProcessorAvgIdlePercent` | Comfortably above 0 | Low values mean network thread saturation |
| Bytes in/out, messages in | `kafka.server:type=BrokerTopicMetrics` | Matches capacity plan | Load trend and growth |

## Controller and KRaft

| Signal | Meaning |
|---|---|
| `kafka.controller:type=KafkaController,name=ActiveControllerCount` | Exactly one broker/controller should report 1 |
| Raft current state, leader, epoch, high watermark | Quorum progress; a stuck leader or falling-behind follower is serious |
| Average/max commit latency | Slow metadata commits predict controller instability |
| Snapshot size and age | Old snapshots slow recovery |
| Controller event queue time | Backlog of metadata work |
| Fenced/active broker count | A fenced broker cannot serve |

Alerts: no quorum leader, metadata commit latency above a baseline, snapshot older than a threshold, more than one active controller.

## Consumer lag

Lag = log end offset − committed consumer offset, summed per partition. Sources:

- `kafka-consumer-groups.sh --describe --group` for a point-in-time view;
- consumer JMX (`records-lag-max`, per-partition lag);
- a lag exporter such as Burrow, Kafka Exporter or the managed service's metrics.

Interpretation matters more than the number:

- Lag flat and high means the consumer is slower than the producer.
- Lag saw-toothing with rebalances means a group problem.
- Lag on one partition only means a hot key or a stuck record.
- Lag falling after a pause is normal; lag not recovering after a scale-out is not.
- Time lag (estimated seconds behind) is often more actionable than record lag.

Alert on time lag or sustained record lag against a budget, not on a single spike.

## Group coordinator

- Consumer group count per protocol, states (Stable, PreparingRebalance, ...), rebalance rate.
- Offset commit rate, partition load time, event queue time.
- Rebalance storms show as high rebalance rate, many members cycling and commit failures.

## Producer and consumer clients

Producer: `record-error-rate`, `record-retry-rate`, `request-latency-avg/max`, `batch-size-avg`, `buffer-exhausted-rate`, `bufferpool-wait-time`.

Consumer: `records-lag-max`, `fetch-latency-avg`, `commit-latency-avg`, `rebalance-rate-per-hour`, `join-rate`, `sync-rate`, `heartbeat-rate`, `poll-idle-ratio`.

Client metrics are per instance; aggregate by `client.id` and group, and keep cardinality bounded.

## Tiered storage

When enabled: remote copy/fetch bytes and requests, remote copy lag bytes/segments, remote fetch errors, remote delete lag, local retention percentage. Upload lag growing means the remote store or network is the bottleneck.

## What to alert on

Alert on symptoms users feel and on leading indicators with an action:

- under-min-ISR partitions > 0 for more than a short window;
- under-replicated partitions sustained for longer than a rolling restart;
- offline log directory;
- no active controller or no quorum leader;
- consumer time lag above budget;
- disk free below a threshold that allows one broker to be down;
- produce/fetch error rate or latency above baseline;
- unclean leader elections > 0 (if it should never happen);
- authorization failure spike after an ACL change.

Every alert needs an owner, a runbook, and a threshold justified from the acceptance target. Alert volume without action is noise.

## Cardinality and cost

Keep labels bounded: `topic`, `group`, `client-id` from a controlled set, `partition` only where needed. Never put record keys, offsets or request IDs in metric labels. Prefer aggregated lag per group plus a drill-down log query.

## Baseline procedure

1. Capture a week of normal traffic per metric, including a restart.
2. Set warning and critical thresholds from the distribution and the SLO.
3. Record what each alert implies and what to check first.
4. Re-baseline after a Kafka upgrade, a partition change or a traffic shift.

## What metrics cannot tell you

Metrics show that lag rose; logs and traces show which record and handler caused it. Use broker logs for ISR and election events, consumer logs for rebalance reasons, and application traces for processing time. Correlate by timestamp before concluding a cause.
