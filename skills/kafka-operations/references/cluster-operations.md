# Cluster operations: capacity, replication, upgrades, KRaft

## When to load this reference

Load when planning broker capacity, investigating replication or ISR health, configuring rack awareness, throttling reassignment, rolling a broker or controller, or changing the KRaft quorum. For metrics interpretation, load [monitoring](monitoring.md).

## Capacity model

Work in bytes and seconds, not message counts.

```
cluster ingress bytes/s   = produce bytes/s
cluster replication bytes = produce bytes/s x (replication factor - 1)
cluster egress bytes/s    = consumer fetch + replication fetch + mirror traffic
disk needed               = produce bytes/s x retention seconds x replication factor
                            + indexes + headroom
```

Rules:

- Measure peak, not average, and record the peak-to-average ratio. Kafka is sensitive to the peak because lag accumulates.
- Keep 20-30% disk free for segment roll, compaction, reassignment and index files. A full log directory goes offline and the broker stops appending.
- Network is often the first limit: replication multiplies writes, and many consumer groups multiply reads.
- CPU and heap cost rises with TLS, compression, request rate and partition count. Watch GC pauses and request-handler idle ratio.
- Partition count per broker and per cluster has coordination cost. Add brokers before pushing a single broker to thousands of partitions if rebalances are slow.
- Tiered storage can decouple long retention from local disk, but it is off by default, needs a remote storage plugin, and has limitations (no compacted topics).

Record the growth assumption and the date of the measurement.

## Replication and ISR

- Replication factor (RF) and `min.insync.replicas` (min ISR) together decide durability. With `acks=all`, a write succeeds only if the ISR is at least min ISR. RF 3, min ISR 2 survives one broker loss.
- `UnderReplicatedPartitions` counts partitions with `|ISR| < RF`. It is expected briefly during restarts; sustained values mean a broker, disk or network problem.
- `UnderMinIsrPartitionCount` means writes are already failing for `acks=all`. Treat it as an incident.
- `AtMinIsrPartitionCount` means one more replica loss causes rejection. It is the early warning.
- `IsrShrinksPerSec` and `IsrExpandsPerSec` should be zero at steady state. Churn indicates fetch lag, GC pauses or network instability.
- `OfflineReplicaCount` and `LogDirectoryOffline` point at a specific broker or disk.

Do not "fix" under-min-ISR by lowering min ISR or by enabling unclean leader election. Restore replicas first; if the data is already lost, say so.

### Rack awareness

Set the broker rack property to a real failure domain (rack, zone, datacenter). Kafka then spreads replicas of a partition across racks when possible. Verify placement from topic descriptions. Three replicas in one zone survive a disk failure, not a zone outage. For consumers, `client.rack` enables rack-aware fetching where supported.

### Reassignment

```bash
kafka-reassign-partitions.sh --bootstrap-server "$B" \
  --reassignment-json-file plan.json --execute \
  --throttle 50000000
kafka-reassign-partitions.sh --bootstrap-server "$B" \
  --reassignment-json-file plan.json --verify
```

- Generate and review the plan before executing; it is a data movement that competes with clients.
- Set leader and follower throttle rates (broker-level or topic-level). Unthrottled reassignment can saturate the network and push partitions below min ISR.
- Verify progress and watch latency and ISR during the move. Remove throttles when done.
- Prefer adding brokers and reassigning over deleting replicas when durability is the goal.

## Rolling upgrades

1. Read the upgrading guide for the exact source and target lines. Since 4.0, KRaft is the only mode; a ZooKeeper-mode 3.x cluster must migrate to KRaft on 3.9 first.
2. Confirm the metadata version can be downgraded or that roll-forward is the only option. Metadata downgrade requires no metadata changes between versions.
3. Check client compatibility: 4.0 removed old protocol API versions, so very old clients may fail.
4. Roll brokers one at a time: stop, replace binaries, start, wait for ISR recovery and stable request latency, then continue.
5. Roll controllers according to the KRaft guidance, never losing quorum majority. Check `kafka-metadata-quorum.sh describe --status` between steps.
6. Finalize with `kafka-features.sh --bootstrap-server ... upgrade --release-version <line>` once the cluster is healthy on the new binaries.
7. Watch under-min-ISR, offline partitions, controller errors and client errors throughout.

Do not combine a version upgrade with a config change, a reassignment or a topic deletion in the same window. One variable at a time.

## KRaft quorum

- Controllers maintain the metadata log and elect partition leaders. A majority is required to make progress.
- Static quorums list voters in configuration; dynamic quorums (KIP-853) allow add/remove through the admin tooling. Do not mix approaches without reading the release guidance.
- Check leader, epoch, high watermark, commit latency and snapshot age. Old snapshots and slow commits predict trouble.
- Never delete or reformat metadata logs to resolve a quorum issue. Preserve them and follow the documented recovery.
- With `controller.quorum.auto.join.enable`, a removed controller can rejoin; shut it down before removal.

## Broker configuration changes

- Prefer dynamic configs (`kafka-configs.sh --alter`) for tunables so you avoid restarts; static-only settings require a roll.
- Record the old value, the new value, the reason and the rollback command.
- Change one class at a time: log retention, thread pools, network, quotas, replication throttles.
- After the change, verify the effective value with `--describe`, not just the file.

## Change checklist

- [ ] Current state measured and timestamped.
- [ ] Binding constraint named.
- [ ] Rollback value and command written down.
- [ ] Throttles or limits set for data movement.
- [ ] Monitoring watched during the window.
- [ ] ISR, lag, latency and controller health verified after.
- [ ] Unverified items reported.
