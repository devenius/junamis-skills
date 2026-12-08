---
name: kafka-operations
description: "Use for running Kafka clusters: broker sizing and capacity, replication and ISR health, rack awareness, monitoring consumer lag and under-replicated partitions, rolling upgrades and KRaft quorum changes, ACLs and listener security, and disk or network planning. Discovers broker version, metadata mode, topology and metrics first, then proposes a reversible operational change with rollback. Kafka-specific operations only; deployment pipeline mechanics belong to devops."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kafka
  category: data-persistence
  kind: capability
---

# Kafka operations

## Purpose and activation

Keep a Kafka cluster healthy and changes reversible. Operational mistakes here are expensive: a rolling restart with the wrong feature level, an ACL that locks out a consumer, a disk that fills during reassignment, or a quorum change that removes the last controller majority.

The outcome is an operational change record: observed state, the binding constraint, the proposed change, the rollback, the acceptance metrics, and what remains unverified.

Activate when:

- sizing brokers, disks, network or partition counts for current or forecast load;
- investigating under-replicated or under-min-ISR partitions, offline log directories or ISR churn;
- configuring rack awareness or replica placement;
- monitoring lag, ISR, controller health, disk and request latency;
- planning or executing a rolling upgrade, a KRaft controller change or a feature-level bump;
- designing ACLs, listeners, TLS/SASL authentication or encryption;
- planning capacity after retention, tiered storage or replication changes.

Do not activate for topic or schema design (`kafka-design`) or for consumer commit, transaction and DR mechanics (`kafka-reliability`).

## When not to use

- **Topic naming, partitions, keys, retention policy or schema design:** use `kafka-design`.
- **Delivery guarantees, offset commits, transactions, rebalance storms or cross-cluster DR:** use `kafka-reliability`.
- **General infrastructure provisioning, container rollout or CI/CD:** use `devops` and `devops-deployment`; this skill covers Kafka-specific procedure.
- **Dashboard and alert design as a whole:** use `observability`; this skill names the Kafka signals, it does not own the telemetry platform.
- **Secret storage or identity-provider configuration:** use `security-secrets` and `authentication`, returning here for Kafka ACLs and listeners.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Broker version | `kafka-cluster.sh api-versions` or managed-service version; KRaft is the only mode from 4.0. |
| Metadata mode | `process.roles`, controller quorum config, `kafka-metadata-quorum.sh describe --status`; 3.x may still be ZooKeeper. |
| Topology | Broker and controller counts, racks/zones, disks per broker, heap, network capacity, cloud instance limits. |
| Topics | Partition count, replication factor, `min.insync.replicas`, retention, tiered storage, internal topics. |
| ISR health | `UnderReplicatedPartitions`, `UnderMinIsrPartitionCount`, `AtMinIsrPartitionCount`, `IsrShrinksPerSec`, offline log dirs. |
| Load | Bytes in/out, messages in, request latency percentiles, produce/fetch queue time, network and disk utilization. |
| Consumers | Group count, lag, commit rate, rebalance rate, group protocol. |
| Controllers | `ActiveControllerCount`, quorum leader, commit latency, snapshot age. |
| Security | Listeners, `security.protocol`, SASL mechanisms, authorizer class, super users, ACL coverage, TLS certificates and at-rest encryption. |
| Change process | Maintenance window, rollback plan, monitoring during the change, on-call owner. |
| Acceptance | Zero under-min-ISR after roll, lag under budget, no metadata errors, ACL allow/deny test. |

If the topology, version or controller state is unknown, stop before proposing a change that depends on it.

## Workflow

1. **Describe the current state.** Fill the discovery table with observed values and timestamps.
2. **Name the binding constraint.** Disk, network, CPU, ISR recovery, controller metadata, consumer lag or security policy. One constraint usually dominates.
3. **State the failure you are preventing.** "A broker restart drops below min ISR" is testable; "improve reliability" is not.
4. **Choose the smallest change.** One broker, one config, one ACL at a time. Prefer reversible changes.
5. **Write the rollback before executing.** Know the previous value, the command to restore it, and the data-loss window if the change must be undone.
6. **Execute in a window with observation.** Watch ISR, lag, request latency and controller health as you go; stop on the pre-agreed threshold.
7. **Verify with metrics and a client test.** Re-run the failing check, test an allowed and a denied principal, and confirm lag returns to budget.
8. **Record.** Version, command, before/after values, evidence, residual risk, and what was not checked.

### Capacity planning

Size from measured bytes, not from message counts:

- **Ingress:** peak bytes/s including replication overhead (roughly multiplied by replication factor across the cluster).
- **Egress:** consumer fetch plus inter-broker fetch plus mirror traffic.
- **Disk:** ingress bytes/s × retention seconds × replication factor, plus headroom for segment roll, compaction, reassignment and index files. Keep 20-30% free.
- **Network:** replication and consumer fan-out often dominate a naive estimate; check the NIC and cross-AZ cost.
- **CPU and heap:** request handling, compression, TLS and many partitions all cost; watch GC and request handler idle.
- **Partition budget:** controllers and rebalances degrade as total partitions per cluster grows.

State the peak-to-average ratio and the growth assumption; a capacity plan without both is a guess.

### Replication and ISR

- Replication factor 3 and `min.insync.replicas` 2 survive one broker loss with `acks=all`; factor 1 survives nothing.
- Rack awareness places replicas across racks or zones. Verify with `kafka-topics.sh --describe` or admin metadata, not by assumption.
- Under-replicated partitions are normal during a restart and abnormal at steady state. Watch the duration, not just the count.
- Under-min-ISR means producers with `acks=all` are already rejecting writes. Treat it as an incident.
- Reassignment is throttled deliberately; unthrottled reassignment can saturate the network and push the cluster below min ISR. Set leader and follower throttle rates and monitor them.

### Rolling upgrades

- Read the upgrading guide for the exact source and target lines; KRaft metadata versions must be at least 3.3.x for 4.x, and older clusters should bridge through 3.9.
- Upgrade brokers one at a time, verify health, then finalize with `kafka-features.sh --bootstrap-server ... upgrade --release-version <line>`.
- Controllers have their own order and quorum rules; never lose the quorum majority during a roll.
- Metadata downgrade is only possible when no metadata changes exist between versions. Record that before starting.
- Clients may need upgrading first or last depending on protocol compatibility; 4.0 removed old API versions.

### Security and ACLs

- Authenticate before authorizing: TLS for transport, SASL for identity, an authorizer (`StandardAuthorizer` on KRaft) for ACLs.
- ACLs are per resource: topic, group, transactional ID, cluster. A producer needs topic `Write` and often cluster `IdempotentWrite`; a consumer needs topic `Read` and group `Read`.
- When no ACL matches a resource, Kafka restricts access to super users. `allow.everyone.if.no.acl.found=true` opens unmatched resources; keep it false in production.
- Prefer prefixed resource patterns with least privilege over wildcards.
- Test both an allowed and a denied principal after every ACL change.
- Rotate certificates and credentials with overlap, and never commit them; see `security-secrets`.

## Correctness, security and operations

- **Durability is a cluster property.** Replication factor, min ISR, acks and unclean election settings must agree.
- **Availability and durability trade off.** Unclean leader election defaults off; turning it on risks data loss to restore availability.
- **A restart is a failure injection.** Verify ISR headroom before rolling: if a broker holds the only in-sync replica, the restart loses data or availability.
- **Disk full is an outage.** Kafka cannot append when a log directory is offline; alert well before full.
- **Controller quorum is metadata availability.** Brokers can keep serving existing partitions without a controller, but no leadership or config changes happen.
- **Throttle every data movement.** Reassignment and mirroring compete with clients.
- **Encrypt in transit and at rest.** Check both; Kafka's TLS covers transit, disk encryption is a platform concern.
- **Version-dependent advice.** Metrics, tools and defaults change per release. Name the version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Under-replicated partition | `UnderReplicatedPartitions > 0` at steady state | Fix the slow/down broker first; reassign only after health returns. |
| Under-min-ISR | `UnderMinIsrPartitionCount > 0`, produce errors | Restore ISR or accept write rejection; do not disable min ISR to "fix" it. |
| Unclean election enabled | `UncleanLeaderElectionsPerSec > 0` | Data may be lost; identify diverged replicas, restore from a mirror if needed. |
| Disk full / offline dir | `LogDirectoryOffline`, low free space | Free space safely (retention export first), add capacity; never delete live segments. |
| Controller quorum loss | No quorum leader, metadata requests hang | Restore a majority from surviving controllers; preserve metadata logs and snapshots. |
| Throttling too aggressive | Reassignment never finishes; ISR stays degraded | Raise throttles in a window while watching latency. |
| ACL lockout | Clients get authorization exceptions after a change | Restore the previous ACL; test with a canary principal. |
| Upgrade rollback needed | Metadata or client errors after a roll | Check whether downgrade is supported; otherwise roll forward. |
| Capacity exhaustion | Ongoing disk growth with fixed retention | Add brokers/disk or shorten retention with data-owner approval; tiered storage if available. |

## Verification and completion criteria

```bash
kafka-topics.sh --bootstrap-server "$B" --describe
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"
kafka-configs.sh --bootstrap-server "$B" --describe --entity-type brokers --entity-name "$ID"
kafka-acls.sh --bootstrap-server "$B" --list
kafka-metadata-quorum.sh --bootstrap-server "$B" describe --status
kafka-features.sh --bootstrap-server "$B" describe
```

Evidence expected:

- ISR and under-min-ISR metrics at zero after the change window;
- consumer lag back under budget;
- request latency percentiles unchanged or explained;
- an allowed and a denied client test after an ACL change;
- controller quorum healthy and one active controller;
- the rollback command recorded and, where safe, rehearsed.

Complete when the change is applied, the acceptance metrics are observed, the rollback is documented, and anything unverified is labeled.

## Related first-party skills

- `kafka` — family entry when the task mixes operations with design or reliability.
- `kafka-design` — topic, partition, retention and schema decisions that drive capacity.
- `kafka-reliability` — delivery guarantees, consumer incidents and disaster recovery.
- `observability` and `observability-metrics` — turning the Kafka signals into dashboards and alerts.
- `devops` and `devops-deployment` — provisioning, rollout, and pipeline mechanics around the Kafka procedure.
- `security-secrets` and `authentication-authorization` — credentials, identity and policy that Kafka ACLs enforce.
- `reliability-incident-response` and `reliability-rollback` — during a live outage.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Kafka entry; use official Apache Kafka documentation and first-party guidance.

## Sources

- Apache Kafka 4.4 documentation, including monitoring and authorization pages, site last modified 2026-10-22 — <https://kafka.apache.org/documentation/>. Accessed 2026-12-08.
- Apache Kafka downloads: 4.4.0 released 2026-10-22; 4.3.2 and 4.2.2 supported — <https://kafka.apache.org/community/downloads/>. Accessed 2026-12-08.
- Apache Kafka 4.4 upgrading guide, rolling upgrade and KRaft requirements — <https://kafka.apache.org/44/getting-started/upgrade/>. Accessed 2026-12-08.
- Apache Kafka 4.0.0 release announcement, 2025-03-18, KRaft-only operation — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/>. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Cluster operations](references/cluster-operations.md) | Sizing, replication, rack awareness, reassignment, rolling upgrades or controller changes |
| [Monitoring](references/monitoring.md) | Choosing or interpreting lag, ISR, broker, controller and client metrics |
| [Security](references/security.md) | Designing listeners, TLS/SASL, ACLs, principals or encryption |
| [Failure modes](references/failure-modes.md) | A cluster symptom needs a cause, a safe first step and an owner |
| [Sources](references/sources.md) | Checking the exact page, version or date behind an operational claim |
