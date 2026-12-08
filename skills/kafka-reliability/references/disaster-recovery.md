# Kafka disaster recovery: MirrorMaker 2 and Cluster Linking

## When to load this reference

Load when planning cross-cluster replication, defining RPO/RTO, testing failover, or deciding between Apache Kafka tooling and a vendor feature.

## Start with the requirements

Write these down before choosing a tool:

- **RPO:** how much data may be lost at failover? Async replication has a nonzero RPO.
- **RTO:** how long may recovery take, including DNS, client config and offset translation?
- **Direction:** active/passive, active/active, aggregation or fan-out.
- **Scope:** topics only, or consumer groups, offsets, ACLs, schemas, configs too?
- **Consistency:** does the application tolerate duplicates or gaps during a switch?
- **Ordering:** per-key ordering must survive failover, which offset translation can complicate.
- **Cost:** cross-region egress and duplicate storage.

An untested failover is a hypothesis, not a plan.

## MirrorMaker 2

MirrorMaker 2 (MM2) is Apache Kafka's Connect-based cross-cluster replication. It:

- replicates topics and their configurations;
- replicates consumer groups and offsets (checkpointing);
- can replicate ACLs;
- preserves partitioning;
- auto-detects new topics and partitions;
- emits metrics under `kafka.connect.mirror`, including replication latency and checkpoint latency.

Key behavior:

- Replicated topics are renamed by the replication policy (default `{source}.{topic}`), so consumers must be pointed at the mirrored name or use a custom policy.
- Offset translation is approximate for active/active and requires careful failover logic. The checkpoint connector maps source offsets to target offsets, but it is not a transaction across clusters.
- Enable `isolation.level=read_committed` on the source consumer so aborted transactional records are not mirrored.
- Exactly-once for dedicated MirrorMaker clusters is supported since Kafka 3.5.0, configured per target cluster with `exactly.once.source.support`; existing clusters use a two-step `preparing` then `enabled` upgrade. Intra-cluster REST communication must be enabled in dedicated mode.
- Place MirrorMaker close to the target cluster ("consume from remote, produce to local") to reduce producer latency.
- Throttle mirror traffic so it does not starve clients.

Operational checks:

- mirror lag and replication latency per topic-partition;
- checkpoint latency for group offsets;
- MirrorMaker consumer lag and producer error rate;
- topic/config divergence (excluded topics, internal topics);
- a failover drill that stops the source and measures what was lost.

## Cluster Linking (vendor feature)

Cluster Linking is a Confluent feature; it is not part of Apache Kafka. Describe it conditionally:

- byte-for-byte mirroring with consumer offset synchronization, which simplifies failover;
- available in Confluent Platform/Cloud deployments, not in a plain Apache Kafka cluster;
- licensing and version depend on the deployment.

Never present it as an option for an open-source-only cluster. If the user runs Confluent, compare it with MM2 on offset translation, ordering and RPO; if not, MM2 or a custom mirror is the path.

## Failover procedure (outline)

1. Detect: source unavailable or a declared disaster with a measured mirror lag.
2. Freeze: stop producers to the source (or accept the last records are lost).
3. Verify: mirror lag drained to the last confirmed offset; checkpoint offsets translated.
4. Promote: point consumers at the target topics, resetting offsets only from the translated checkpoint.
5. Resume: producers reconfigured to the target; monitor for duplicates or gaps.
6. Record: last source offset, first target offset, records lost, duplicates expected.
7. Failback: plan it before failing over; reverse the flow and reconcile diverged topics.

## Active/active cautions

Two-way replication can duplicate records and reorder them. It needs an application-level dedupe key or a conflict-resolution rule. Topic renaming prevents loops but not duplicates. Do not claim active/active is transparent.

## Schema and ACL replication

Topic data without its schema registry and ACLs is incomplete. Check whether the schema registry is replicated, whether ACLs are mirrored, and whether credentials exist on the target. A target cluster that cannot authorize the consumers is not a recovery site.

## Retention and replay

The target's retention must cover the failover window. A target with a shorter retention than the source can delete data before failover. Check both.

## Acceptance evidence

- Measured replication latency under normal and peak load.
- A failover drill with RPO/RTO numbers and the records lost.
- A failback drill.
- Confirmation that schemas, ACLs and consumer offsets exist on the target.
- A statement of the residual duplicate/gap window.

Label the drill environment; a production drill and a staging drill prove different things.
