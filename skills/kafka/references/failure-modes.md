# Kafka family: cross-boundary failure modes

## When to load this reference

Load when a Kafka symptom spans more than one concern and you need a likely cause, a detection signal and a safe first recovery step. Each entry names the child that owns the deep fix. Do not run a recovery step on production without confirming the current state.

## Symptom table

### Consumer lag grows

| Possible cause | Detect | Safe step | Owner |
|---|---|---|---|
| Consumer handler too slow | Per-record processing time; threads idle; lag rises with input | Scale consumers only up to partition count; profile first | `kafka-operations`, application skill |
| Rebalance storm | Frequent `REBALANCE_IN_PROGRESS`; members cycling; lag saw-tooth | Check session/heartbeat timeouts, long `poll` gaps, deploy churn | `kafka-reliability` |
| Hot partition | One partition lagging while others keep up | Inspect key distribution; do not add consumers blindly | `kafka-design` |
| Producer burst | Produce rate jump; lag follows input | Add consumers or smooth input; check retention headroom | `kafka-operations` |
| Under-replicated partition | ISR shrinks; fetch latency rises | Restore the follower; check disk and network | `kafka-operations` |
| Poison record | Same offset retried; handler throws | Route to DLQ after bounded attempts; do not skip silently | `kafka-reliability` |

### Records lost or duplicated

First establish which stage broke: produce (not acknowledged), broker (replication/retention), consume (commit order), or application (non-idempotent side effect).

- Check `acks`, `min.insync.replicas`, ISR at the time, and whether a producer retry could duplicate.
- Check whether the consumer committed before processing, or replayed after a rebalance without idempotence.
- Check retention: if the log start offset moved past the consumer's offset, the data is gone, and a reset will skip it.
- For duplicates, inspect commit order, transaction boundaries and any external side effect. A Kafka transaction does not make an email send exactly-once.

### Rebalance loops

Symptoms: group state oscillates, `JoinGroup`/`SyncGroup` errors, all consumers pause. Causes include a handler exceeding `max.poll.interval.ms`, a session timeout shorter than GC or network pauses, a member crashing during assignment, and heterogeneous client versions. Recovery: stop deploys, inspect logs for the leave reason, then adjust either processing bound or timeout deliberately. Adding consumers during a loop usually makes it worse.

### Under-replicated partitions

`UnderReplicatedPartitions > 0` and `IsrShrinksPerSec > 0`. Causes: broker down, disk full or slow, network partition, follower fetch throttling, or a rolling restart. Recovery: fix the broker resource first; reassignment is not the first move. Watch `UnderMinIsrPartitionCount` because it predicts producer failures.

### Unclean leader election

`UncleanLeaderElectionsPerSec > 0` or `LeaderElectionRateAndTimeMs` spikes with ISR exhaustion. This trades availability for possible data loss. `unclean.leader.election.enable` defaults to false; if it was enabled, record it and treat the lost offsets as unknown. In KRaft, a dynamic change may wait for the periodic election thread, so `kafka-leader-election.sh --unclean` is the immediate trigger.

### Disk or retention pressure

`LogDirectoryOffline`, size-retention thresholds, and a falling retention headroom. Deleting a topic or shortening retention destroys replay data; export or mirror first. Adding brokers or tiered storage is a capacity decision, not a cleanup shortcut.

### Authorization failures

`TopicAuthorizationException`, `GroupAuthorizationException`, `TransactionalIdAuthorizationException`. Separate authentication (who you are) from authorization (what you may do). A producer needs `Write` on the topic and often `IdempotentWrite` on the cluster; a consumer needs `Read` on the topic and group. Check the principal actually presented, not the one intended.

### Controller or metadata trouble

KRaft: a lost controller quorum majority stops metadata changes; brokers may keep serving existing partitions. Check `ActiveControllerCount`, quorum leader state and commit latency. Do not reformat metadata logs to "fix" this; follow the KRaft recovery guidance and preserve snapshots.

## Reporting template

State: the observed symptom and evidence, the stage that is proven broken, the stages ruled out, the safe step taken, the child that owns the fix, what was not checked, and the next decision. Never report a recovery as verified until the metric or test that failed has been re-run.
