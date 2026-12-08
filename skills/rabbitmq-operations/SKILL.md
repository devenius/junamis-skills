---
name: rabbitmq-operations
description: "Operate RabbitMQ clusters: clustering and quorum sizing, memory and disk alarms, flow control and blocked publishers, monitoring with the management and Prometheus plugins, health checks, rolling and blue-green upgrades, maintenance mode and capacity planning. Use when a RabbitMQ deployment is unhealthy, being upgraded, being sized or needs observability."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rabbitmq
  category: data-persistence
  kind: capability
---

# RabbitMQ operations

## Purpose and activation

Outcome: a RabbitMQ cluster that stays within its resource watermarks, exposes the metrics and health signals needed to detect trouble, survives maintenance without losing quorum, and has a tested upgrade and capacity path.

This capability owns the broker as an operated system: cluster membership, resource alarms and flow control, monitoring, health checks, upgrades and capacity. Topology and delivery design belong to `rabbitmq-design`; confirms, acks and disaster recovery belong to `rabbitmq-reliability`; generic observability belongs to `observability`.

Activate when:

- a node or cluster is down, partitioned or unhealthy;
- memory or disk alarms fire and publishers are blocked;
- adding or removing cluster nodes, growing or shrinking quorum members;
- enabling or tuning monitoring, Prometheus scraping or health probes;
- planning a rolling, blue-green or grow-then-shrink upgrade;
- sizing nodes, disk, memory or queues for a workload.

## When not to use

| Concern | Use instead |
|---|---|
| Broad RabbitMQ work | `rabbitmq` |
| Exchange/routing/queue-type/durability design | `rabbitmq-design` |
| Confirms, acks, poison messages, quorum data safety, definitions backup | `rabbitmq-reliability` |
| Metrics backend, dashboards, alert routing, SLOs | `observability`, `observability-metrics` |
| Deployment pipelines, container orchestration | `devops-deployment`, `kubernetes-operations` |
| Incident command during an active outage | `reliability-incident-response` |
| Broker-neutral operational theory | `message-queues-operations` |

## Project discovery

| Area | What to find |
|---|---|
| Version | `rabbitmqctl version`, image tag, Erlang version, 3.x versus 4.x. |
| Topology | Node list, vhosts, disk/memory layout, queue and stream counts, quorum queues per node. |
| Cluster state | `rabbitmq-diagnostics cluster_status`, reachable peers, running/stopped nodes, partitions. |
| Resources | Host memory, disk free, file descriptors, CPU, page cache, network latency. |
| Watermarks | `vm_memory_high_watermark`, `disk_free_limit`, current `mem_alarm`/`disk_free_alarm`. |
| Monitoring | Management plugin, Prometheus plugin, scrape interval, dashboards, alert rules, log aggregation. |
| Health checks | Readiness/liveness probes, what they call, their timeout and failure behaviour. |
| Plugins | Enabled plugins and versions, especially management, prometheus, shovel, federation. |
| Upgrade state | Current and target versions, upgrade path, feature flags, Erlang compatibility, maintenance window. |
| Workload | Publish/deliver rate, backlog, message size, fan-out, peak factors, consumer lag. |
| Acceptance | Availability target, tolerated node loss, recovery-time target, who approves maintenance. |

Discover before acting. Do not assume a default watermark, port or plugin state.

## Workflow

1. **Establish state.** Collect version, cluster status, alarms and key metrics. Decide whether this is an incident, maintenance or planning task.
2. **Check quorum criticality.** Run `rabbitmq-diagnostics check_if_node_is_quorum_critical` before stopping, restarting or upgrading any node.
3. **Inspect before changing.** For alarms, find what consumes memory or disk (`rabbitmq-diagnostics memory_breakdown`, queue lengths, stream retention). For availability, inspect cluster links and partition logs.
4. **Prefer the least destructive fix.** Free disk or move data, add capacity, reduce backlog with consumers, or grow the cluster. Never disable alarms to clear a stall.
5. **Plan maintenance.** Choose rolling, blue-green or grow-then-shrink. Enable all stable feature flags first. Back up the data directory and export definitions.
6. **Use maintenance mode.** `rabbitmq-upgrade drain` evacuates connections and leaders before shutdown; `revive` rolls it back; a restart exits the mode.
7. **Upgrade one node at a time.** Stop, upgrade RabbitMQ and Erlang if required, start, watch health and recovery before the next node.
8. **Rebalance.** `rabbitmq-queues rebalance all` after an upgrade to even out leaders.
9. **Harden monitoring.** Ensure Prometheus scraping, node and queue alarms, and readiness probes that do not require a fully booted node.
10. **Right-size.** Compare measured publish/deliver/backlog growth with CPU, memory, disk and network headroom; document the model and its assumptions.
11. **Report.** State versions, commands run, observed before/after, what was not tested and who accepted residual risk.

### Health-check ladder

| Stage | Check | Meaning |
|---|---|---|
| 1 | `rabbitmq-diagnostics -q ping` | Runtime is up and CLI can authenticate |
| 2 | `rabbitmq-diagnostics -q status` | Node information available |
| 3 | `rabbitmq-diagnostics -q check_running && rabbitmq-diagnostics -q check_local_alarms` | App running, no local alarms |
| 4 | `rabbitmq-diagnostics -q check_port_connectivity` | Listeners accept TCP |
| 5 | `rabbitmq-diagnostics -q check_virtual_hosts` | No failed vhost dependencies |

Higher stages are more complete but more prone to false positives. Prefer a simple TCP check on the AMQP port for readiness probes; a full CLI check can block a cluster-wide restart.

## Correctness, security and performance

**Correctness**

- Cluster alarms are cluster-wide: one node over a watermark blocks publishers on all nodes.
- Taking a node down can break quorum if too few replicas remain. Always check first.
- Feature flags must be enabled before a rolling upgrade across series.
- Metadata is Raft-based in 4.3+; partition-handling strategies no longer apply.
- A reconnecting replica catches up from the leader and may be temporarily unavailable.

**Security**

- Use TLS for client and inter-node traffic; protect the Erlang cookie and credentials.
- Do not expose the management or Prometheus ports publicly; restrict by network and authentication.
- Definitions exports contain password hashes; store them securely.
- Least-privilege monitoring users; rotate credentials after incidents.

**Performance and operations**

- Scrape every 30 seconds in production; avoid very frequent or very broad API queries that add load.
- Watch page cache for stream-heavy clusters and container memory limits.
- Keep headroom below watermarks; alarms are a safety net, not a capacity plan.
- Rebalance leaders after topology changes.
- Prefer blue-green when rollback matters; downgrades are unsupported.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Memory alarm | Publishers blocked, `mem_alarm` true | Reduce memory or add capacity; inspect breakdown; never disable |
| Disk alarm | Publishers blocked, `disk_free_alarm` true | Free disk, move data, add storage; check stream retention |
| Lost quorum | Queue unavailable, writes fail | Restore failed nodes first; never force-forget while data matters |
| Network partition | Unreachable peers, leader elections | Restore connectivity; let Raft catch up; inspect logs |
| Unsafe upgrade | Node fails to start or cluster splits | Follow upgrade path, enable feature flags, use maintenance mode |
| Plugin mismatch | Node fails after upgrade | Verify community plugin compatibility before upgrading |
| Monitoring overload | High CPU from frequent broad queries | Reduce frequency and query scope |
| Readiness probe deadlock | Cluster-wide restart stalls | Use a TCP port probe, not a full CLI check |
| Uneven leaders | Hot nodes after upgrade | `rabbitmq-queues rebalance all` |
| Bad watermark | Alarm flaps or kills node | Set from host memory and disk with headroom |

Stop if the cluster already lacks quorum or the data directory is at risk. Escalate to incident response rather than improvising destructive recovery.

## Verification and completion criteria

- `rabbitmq-diagnostics status`, `alarms` and `cluster_status` output recorded before and after.
- No alarm is active at completion, or the remaining alarm is explained.
- `check_if_node_is_quorum_critical` passes for any node taken down.
- Monitoring endpoint responds and key metrics are visible.
- Upgrade path and feature flags verified; rebalance completed.
- Capacity statement includes measured rates, headroom and assumptions.
- Untested items are marked; no command is claimed to have run unless it did.

Complete when the cluster is healthy by an explicit definition, maintenance is safe, and the operator can answer what was changed, what was observed and what remains risky.

## Related first-party skills

- `rabbitmq` — family entry.
- `rabbitmq-design` and `rabbitmq-reliability` — topology and delivery guarantees.
- `message-queues-operations` — broker-neutral operational concepts.
- `observability`, `observability-metrics` and `devops` / `devops-deployment` — telemetry and deployment.
- `cloud-reliability` and `reliability-incident-response` — resilience and active incidents.
- `kubernetes-operations` when running under an operator.

## External recommendations

None. RabbitMQ operations depend on the deployed version, cluster and host; no optional external skill applies.

## Sources

- RabbitMQ, *Monitoring* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/monitoring
- RabbitMQ, *Memory and Disk Alarms* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/alarms
- RabbitMQ, *Network Partitions* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/partitions
- RabbitMQ, *Upgrade* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/upgrade
- RabbitMQ, *Definitions* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/definitions
- RabbitMQ, *Policies* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/policies

Version note: current release at the check date is 4.4.1 (2026-11-16). 3.x uses Mnesia and mirrored queues; 4.3+ uses Khepri and Raft and removed partition strategies. Discover the deployed version.

## Reference map

| File | Load when |
|---|---|
| [Clustering and quorum](references/clustering.md) | Adding/removing nodes, sizing quorum, handling partitions. |
| [Alarms and flow control](references/alarms-and-flow-control.md) | Publishers are blocked or resources are near a watermark. |
| [Monitoring and health](references/monitoring.md) | Setting up metrics, dashboards, alarms or probes. |
| [Upgrades and capacity](references/upgrades-and-capacity.md) | Planning an upgrade or sizing the deployment. |
| [Sources](references/sources.md) | Checking versions, commands or citations. |
