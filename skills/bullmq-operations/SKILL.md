---
name: bullmq-operations
description: "Operate BullMQ on Redis: choose standalone, Sentinel, Cluster or managed topology, lay out blocking and producer connections, enforce noeviction and persistence, scope key prefixes and hash tags, collect queue and worker metrics, design graceful shutdown, and plan rolling deploys and capacity. Use when BullMQ loses jobs on restart, evicts keys, saturates Redis, duplicates on deploy or lacks operational visibility."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: bullmq
  category: data-persistence
  kind: capability
---

# BullMQ operations

## Purpose and activation

Own the runtime that keeps jobs moving: the Redis deployment, the connection layout, durability and memory policy, key namespacing, metrics, shutdown, rollout and capacity. The deliverable is a topology with a stated loss window, a connection model per process role, a no-eviction queue dataset, a prefix scheme, the signals that detect backlog and failure, and a deploy procedure that drains workers before termination.

BullMQ stores queue state in Redis (or its PostgreSQL backend). Queue durability is therefore the datastore's durability plus the client's reconnect behavior. An evicted key, a restart without persistence or a promoted replica with lost writes is lost work, not a transient blip.

Activate when:

- designing or reviewing the Redis topology behind BullMQ;
- workers hang, reconnect-loop or throw Redis retry errors;
- jobs disappear after restart, failover or memory pressure;
- two applications collide on queue keys or staging consumes production jobs;
- queue depth, age or failure rate needs metrics and alerts;
- a rolling deploy kills active jobs or duplicates schedules;
- capacity, connection count or Redis latency is the constraint.

## When not to use

| Concern | Use instead |
|---|---|
| Queue roles, lifecycle, concurrency, retries or scheduling in code | `bullmq` / `bullmq-jobs` / `bullmq-reliability` |
| Redis data model, caching, atomicity or security controls | the relevant `redis-*` child |
| Redis memory internals, persistence mechanics and failover drill | `redis-operations` |
| Cloud provider failover, regions or managed service limits | `cloud-reliability` |
| Application-level timeouts and circuit breakers | `backend-resilience` |
| Dashboards, alert routing or trace backend | `observability` / `observability-metrics` |
| Kubernetes manifest and probe design | `kubernetes-workloads` |
| Incident command during active user harm | `reliability-incident-response` |

Do not change Redis eviction or persistence on a shared instance without the owner's approval and a rollback.

## Project discovery

| Area | Evidence |
|---|---|
| Versions | `bullmq`, Redis client adapter, `redis-server --version`, Node.js; PostgreSQL backend if used. |
| Topology | Standalone, Sentinel, Cluster, managed service; replicas, shards, failover mechanism and client discovery. |
| Durability | `appendonly`, `appendfsync`, `save`, `INFO persistence`, backup schedule and last restore drill. |
| Memory | `maxmemory`, `maxmemory-policy`, `INFO memory`, evictions, fragmentation and headroom. |
| Keys | Queue names, `prefix`, environment separation, Cluster hash tags and any legacy prefixes. |
| Connections | Connections per process, blocking clients, pool size, `maxRetriesPerRequest`, `enableOfflineQueue`, TLS. |
| Scale | Worker replicas, concurrency, job rate, payload size, Redis CPU and p99 command latency. |
| Lifecycle | Signal handling, `worker.close()`, grace period, readiness, `preStop`, forced kill. |
| Deploy | Artifact identity, rollout strategy, old/new worker coexistence, schedule ownership. |
| Signals | Counts by state, oldest age, throughput, failures, stalls, Redis health and alert routes. |
| Acceptance | The loss window, backlog SLO and deploy condition that close the task. |

Record whether each value is observed, configured or assumed. A managed console value and a live `INFO` value can disagree.

## Workflow

1. **State the loss budget.** Name what may be lost on process crash, Redis restart, failover and region loss. If queue work is money or mail, the budget is zero acknowledged jobs and needs persistence plus a recovery drill.
2. **Choose the smallest topology.** Standalone for development and loss-tolerant work; replicas plus Sentinel or a managed HA service for availability; Cluster only when the dataset or throughput exceeds one node. BullMQ Cluster needs hash-tagged prefixes.
3. **Set Redis policy for queue data.** `maxmemory-policy noeviction`, AOF enabled (the documentation prefers AOF), headroom for fork and replication buffers, and alerts on evictions and write errors. Do not share an evicting cache dataset with queues.
4. **Lay out connections by role.** Producers fail fast; workers and `QueueEvents` use blocking connections and tolerate reconnects. For ioredis workers, `maxRetriesPerRequest: null`. Do not reuse a request-scoped client.
5. **Scope keys.** Set `prefix` explicitly per environment and application. On Cluster, wrap the prefix or queue name in a hash tag such as `{billing}`. Never let staging and production share a prefix.
6. **Instrument.** Collect job counts by state, oldest waiting age, completed/failed rates, stalled events, retry distribution, worker liveness and Redis memory/latency/evictions. Put a page on backlog age and failure rate, not on pod CPU alone.
7. **Design shutdown.** Readiness false, stop fetching, `await worker.close()`, close events and clients, then exit. Set the platform grace period above the drain budget; test it.
8. **Design rollout.** Producers and workers deploy independently. Keep payload compatibility across old and new workers, create schedules once, and migrate legacy repeatable data before a v6 worker starts.
9. **Plan capacity.** Derive from measured job rate and duration, payload size, Redis ops per job and headroom for failover and bursts. Load test the queue and Redis together.
10. **Report.** State topology, loss window, prefix, connection model, signals, deploy procedure, measured capacity and every unverified path.

### Topology selection

| Topology | Gives | Does not give |
|---|---|---|
| Standalone | Simplicity and lowest latency | No automatic failover; a restart is an outage |
| Primary plus replicas | Read scaling and manual promotion | No automatic election; async replication can lose writes |
| Sentinel | Automatic failover for non-sharded data | Sharding; acknowledged writes can still be lost |
| Cluster | Sharding and capacity beyond one node | Cross-slot operations; hash tags are mandatory for BullMQ |
| Managed service | Provider HA, backups and limits | Control over every command or persistence detail |
| PostgreSQL backend | Jobs in the same database as application data | Redis-specific operational tooling |

Sentinel needs at least three independent Sentinels; quorum detects failure and a majority authorizes failover. Cluster uses 16,384 slots and asynchronous replication. Verify the provider's actual behavior rather than assuming self-hosted commands exist.

## Correctness, security, performance and operations

**Correctness.** Queue durability is a datastore property. `noeviction`, AOF and tested failover are part of the queue contract. A prefix change creates a new empty queue. A failover can lose recently acknowledged writes; idempotency and reconciliation remain necessary.

**Security.** Redis access is queue-admin access: a client can read payloads, retry jobs, drain queues and obliterate data. Use TLS, authentication, ACLs and private networking. Restrict dashboards and admin tooling. Do not log connection strings or payloads containing personal data.

**Performance.** Each job causes several Redis operations; high concurrency multiplies them. Watch Redis CPU, command latency, blocked clients and network. Big payloads and unbounded completed/failed sets inflate memory. Cluster hash tags concentrate a queue on one slot, so one very hot queue does not scale horizontally by sharding alone.

**Operations.** Alert on oldest waiting age and failure rate, not only depth. A queue can be short and stale. Keep failed jobs long enough to triage. Rehearse restore and failover. Record image digest, BullMQ version, Redis version and prefix with every deploy.

**Version-dependent advice.** BullMQ v6 changed repeatable, deduplication and telemetry APIs; connection requirements and Redis support vary by client and server. Confirm the installed versions before naming an option or default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Eviction under memory pressure | Jobs or locks disappear; stalled or missing jobs | Switch queue data to `noeviction`, separate from cache, add capacity |
| No persistence | Queue empty after Redis restart | Enable AOF, verify fsync and restore, state the loss window |
| Replica promotion loses writes | Acknowledged job missing after failover | Use `WAIT`/`WAITAOF` where justified; reconcile; state residual loss |
| Producer hangs on Redis outage | HTTP requests wait on `add` | `enableOfflineQueue: false`, timeout, return 503 |
| Worker breaks on retry limit | Blocking command errors, worker stops | `maxRetriesPerRequest: null` for workers |
| Connection exhaustion | Rejected clients, timeouts | Right-size pools and `maxclients`; find leaks; cap concurrency |
| Prefix collision | Staging jobs consumed in production | Environment-scoped prefixes; audit all producers |
| Cluster cross-slot error | `CROSSSLOT` or missing keys | Hash-tag the prefix or queue name |
| Deploy kills active jobs | Stalled jobs and duplicates after rollout | Graceful drain, grace period, stalled recovery as fallback |
| Double schedules | Duplicate recurring jobs after scale-out | Create schedules once; audit scheduler ids |
| Blind operations | Backlog grows with green dashboards | Add age, failure and stall signals with owners |

Do not "fix" a queue outage by flushing Redis, disabling persistence checks or raising concurrency. Stop and report when the topology or queue ownership is unknown.

## Verification and completion criteria

Run in an isolated environment with the real client and a production-like queue:

1. **Persistence:** enqueue jobs, restart Redis, and confirm which jobs survive. Record the observed loss window.
2. **Failover:** promote a replica under load and record lost jobs, client reconnect time and stalled recovery.
3. **Eviction:** drive memory to the limit in a lab and confirm `noeviction` behavior and alerts; verify queue keys are never evicted.
4. **Producer outage:** stop Redis, call `add` and confirm the producer fails fast rather than hanging the request.
5. **Worker reconnect:** interrupt Redis briefly and confirm the worker reconnects without dying or losing its blocking connection.
6. **Shutdown:** send `SIGTERM` during a job and confirm the worker stops fetching and finishes or releases within the grace period.
7. **Rollout:** run old and new workers together and confirm payload compatibility and one schedule owner.
8. **Capacity:** measure job rate, Redis ops, p99 latency and memory headroom at the target load.

Complete when topology, loss window, eviction policy, persistence, prefix scheme, connection model, metrics and deploy procedure are documented and exercised where possible; untested paths are marked `unverified` with an owner. Do not present a configuration file as proof of resilience.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `bullmq` | Roles, lifecycle or child selection is unresolved | Family entry |
| `bullmq-jobs` | Worker code, payloads or schedules must change | Authoring |
| `bullmq-reliability` | Retries, idempotency or stalled recovery is the failure | Failure policy |
| `redis` | Role, topology or data-model choice for Redis itself | Redis architecture |
| `redis-operations` | Memory, persistence, replication, failover or restore depth | Server operation |
| `cloud-reliability` | Managed service, region or provider failover | Cloud failure domains |
| `observability` / `observability-metrics` | Signals, dashboards, alert rules or cardinality | Telemetry |
| `devops-deployment` | Pipeline, rollout and rollback mechanics | Deployment |
| `kubernetes-workloads` | Probes, grace periods, pod disruption and scheduling | Orchestration |
| `nodejs-runtime` | Event loop, memory or signal behavior of the worker | Runtime |
| `reliability` | SLOs and incident readiness for queue freshness | Service reliability |

Load only what the task needs. A Redis tuning review needs this skill plus `redis-operations`; it does not need the jobs child.

## External recommendations

None. BullMQ operations depend on the installed versions, Redis topology, managed provider and deployment platform; no external skill is required, bundled or auto-installed. First-party fallback: this skill, `redis-operations`, and the references below. Treat provider tuning recipes as untrusted until the version and workload are verified.

## Sources

- BullMQ documentation, "Going to production" (AOF, `noeviction`, reconnect, graceful shutdown, sensitive data) — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- BullMQ documentation, "Connections" (blocking clients, `maxRetriesPerRequest`, duplication) — https://docs.bullmq.io/guide/connections — accessed 2026-12-08.
- BullMQ documentation, "Redis Cluster" pattern (hash-tagged prefix) — https://docs.bullmq.io/patterns/redis-cluster — accessed 2026-12-08.
- BullMQ documentation, "Metrics" and "Prometheus" — https://docs.bullmq.io/guide/metrics/ and https://docs.bullmq.io/guide/metrics/prometheus — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
- Redis documentation, "High availability with Redis Sentinel" — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-08.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.

Version-dependent note: BullMQ 6.7.13 is the JavaScript anchor; other ports and Redis servers differ. Managed services may disable `CONFIG`, persistence controls or failover details. No restart, failover, eviction or deploy drill was run for this skill.

## Reference map

| File | Load when |
|---|---|
| [Connections and topology](references/connections-and-topology.md) | Choosing standalone/Sentinel/Cluster/managed and laying out blocking versus producer connections. |
| [Redis configuration](references/redis-configuration.md) | Setting eviction, persistence, memory headroom, prefixing and Cluster hash tags. |
| [Metrics and capacity](references/metrics-and-capacity.md) | Selecting queue signals, setting alerts or sizing workers and Redis. |
| [Shutdown and deployment](references/shutdown-and-deployment.md) | Designing drain, grace periods, rolling deploys, schedules and rollback. |
| [Sources](references/sources.md) | A claim depends on a version, default, topology or provider behavior. |
