---
name: redis
description: "Decide what role Redis plays before choosing commands: cache, session store, rate limiter, queue or stream, leaderboard, lock or primary store. Covers durability and consistency budgets, standalone versus Sentinel versus Cluster, cache-layer ownership against CDN and framework caches, failure behavior and child selection. Use when Redis is proposed, an existing deployment has an architectural gap, or the correct layer might not be Redis at all."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: framework
---

# Redis

## Purpose and activation

Own the architectural decision: **what Redis is authoritative for, what it merely copies, and what the system is allowed to lose or serve stale when Redis is slow or gone.** Redis is a networked data-structure server with its own durability, memory-eviction, replication and authorization model; it is not a drop-in database and not a synonym for "cache".

The deliverable is a role statement, a topology choice, a data-loss and staleness budget, a map of every cache layer in the request path, and the exact child skills that own the implementation.

Activate this skill when:

- choosing whether Redis should back a cache, session store, rate limiter, queue or stream, leaderboard, lock or primary store;
- reviewing an existing Redis deployment for source-of-truth confusion, missing TTLs, a dangerous eviction policy or a single-node risk;
- a task names Redis but a framework cache, CDN or database feature might be the better layer;
- Redis is unavailable, slow or being failed over and the required degradation is unclear;
- deciding between standalone, Sentinel, Cluster and a managed service.

## When not to use

| Concern | Use instead |
|---|---|
| One key/type/TTL/Cluster-slot question with the role already settled | `redis-data-model` |
| Cache-aside, invalidation, stampede or outage policy for a Redis cache | `redis-caching` |
| A multi-command invariant, Lua/Function, pipeline or distributed lock | `redis-atomicity` |
| Memory, eviction, persistence, replication, failover, upgrade or monitoring depth | `redis-operations` |
| Exposure, ACL, TLS, secret rotation or tenant isolation | `redis-security` |
| Choosing or migrating a Redis-compatible engine (Valkey, Dragonfly, KeyDB, Garnet), or a license/module gap | `redis-alternatives` |
| Next.js `use cache`, `revalidateTag`, ISR, CDN or browser caching policy | `nextjs-caching`, `frontend-data-fetching` |
| Schema, transactions, query plans or backups for the system of record | `database`, `postgresql` |
| HTTP timeouts, retries and circuit-breaker implementation | `backend-resilience` |

Redis is not the default answer for durable business data. If the design says "Redis is the only copy" without a tested durability, backup and recovery story, stop and design the system of record first.

## Project discovery

Collect evidence; do not infer topology from a hostname or a library import.

| Area | Evidence |
|---|---|
| Server | `redis-server --version`; `INFO server` (`redis_version`, `redis_mode`, `os`, `tcp_port`); Redis Open Source, Redis Software/Cloud or another managed service. |
| Topology | `INFO replication` (`role`, connected replicas); `INFO cluster` / `CLUSTER INFO`; Sentinel `SENTINEL masters` on port 26379; provider console. |
| Memory | `INFO memory`; `CONFIG GET maxmemory maxmemory-policy maxmemory-samples`; `INFO stats` (`evicted_keys`, `expired_keys`). |
| Durability | `CONFIG GET appendonly appendfsync save`; `INFO persistence`; backup schedule and last successful restore drill. |
| Clients | Library and version (node-redis, ioredis, redis-py, go-redis, Lettuce); pool size per process; connect/command timeouts; TLS; reconnect policy. |
| Roles | Which keys are authoritative, which are copies; per key class: TTL, eviction exposure, acceptable staleness and loss. |
| Layers | Redis, in-process cache, framework cache, CDN/reverse proxy and database caches in the request path; who invalidates each. |
| Security | Bind address, protected mode, TLS, ACL users, key patterns per tenant, secret source and rotation. |
| Capacity | Working-set estimate, peak commands/second, p99 latency budget, connection count and headroom. |
| Acceptance | The role statement, loss/staleness budgets and failure behavior that prove the design. |

Version gate every feature claim. Redis 8.12.1 is the latest stable release observed on 2026-12-04; the deployed major/minor and provider feature set win over public docs.

## Workflow

1. **Classify the role.** State what Redis is authoritative for and what it copies. For each key class record: source of truth, rebuild path, acceptable staleness, acceptable loss and eviction exposure.
2. **Inventory the layers.** Name every cache and store in the request path. Record key scope, lifetime, invalidation trigger and owner for each. Remove layers that do not earn their complexity.
3. **Discover the deployment.** Run the discovery commands above. Record version, topology, persistence, eviction, replica count, TLS/ACL mode and client settings.
4. **Set the budgets.** Name acceptable data loss on failover, maximum staleness, p99 latency, and behavior when Redis is unavailable. These decide cache versus store and fail-open versus fail-closed.
5. **Select the smallest topology.** Use the table below. Do not adopt Cluster for capacity that one node with replicas can serve, and do not use a single node for data whose loss is unacceptable.
6. **Select children.** Load only the capabilities the task needs. A read-only cache review normally needs `redis-caching`, `redis-data-model` and `redis-operations`; not `redis-atomicity`. Add `redis-alternatives` only when the engine itself is being chosen, migrated or compared.
7. **Change the smallest thing.** Prefer key scope, TTL or configuration changes before new structures or scripts. Never run `FLUSHALL`, `FLUSHDB`, `KEYS` or a production `CONFIG SET` without explicit approval and a rollback.
8. **Verify the failure path.** Exercise miss, eviction, Redis-down, failover or restore on a disposable instance. Report what was not exercised.

### Role and budget

| Role | Authoritative? | Eviction | Failure stance |
|---|---|---|---|
| Cache | No; copies the system of record | Evictable by policy | Fail-open to origin with bounded concurrency; never let a miss bypass authorization |
| Session store | Usually yes for session state | Must not evict live sessions | Fail-closed or fall back to the primary session store; a miss is not "anonymous" |
| Rate limiter | Yes for its counters | Counters expire, not evict | Product decision: fail-open is abuse risk, fail-closed is availability risk |
| Queue or stream | Yes for in-flight work only | Must not evict | Producers block or fail; consumers use acknowledgement, claiming and idempotency |
| Leaderboard / presence | Derived | Rebuildable | Fail-open to source of truth or degrade the feature |
| Lock or lease | Coordination only | Must not evict | Fail-closed mutation with fencing; never treat the lock as the safety proof |
| Primary store | Yes | `noeviction` | Fail-closed writes, tested backup/restore, explicit loss window |

### Topology

| Topology | Gives | Does not give |
|---|---|---|
| Standalone | One process, simplest operations | No automatic failover; a restart or host loss is an outage |
| Sentinel | Monitoring, notification and automatic failover for non-sharded data; clients discover the master | Sharding; acknowledged writes can still be lost because replication is asynchronous |
| Cluster | Sharding over 16,384 hash slots, automatic failover, linear capacity | Cross-slot multi-key commands, multiple databases, strong consistency |
| Managed service | Provider failover, backups and limits | Control over every command, persistence setting or failover detail; verify the provider contract |

Sentinel needs at least three independent Sentinel processes; quorum detects failure but a majority authorizes failover. Cluster is unavailable on the minority side of a partition and uses asynchronous replication with a last-failover-wins merge. When the engine is a Redis-compatible alternative, compare its supported commands, persistence and modules with `redis-alternatives` before adopting a topology.

### Durability and consistency budget

- RDB is a point-in-time snapshot; expect to lose everything since the last successful save on a crash.
- AOF is opt-in. When enabled with `appendfsync everysec`, the documented loss window is about one second; `always` is slower, `no` delegates flushing to the OS.
- Replication is asynchronous. `WAIT` can confirm that replicas acknowledged a write but does not make Redis a CP system; promotion can still lose acknowledged writes.
- `min-replicas-to-write` bounds the window in which an isolated master accepts writes; it is a trade-off, not a guarantee.
- TTL is not a consistency mechanism. It bounds staleness only if every writer and reader agrees on the bound.
- A cache miss, an expired key, an evicted key and a never-written key are different states. The application must know which it can tolerate.

### Choosing the Redis API layer

Pick the layer from the shape of the work, not from the library that happens to be installed.

| Work | Layer | Load |
|---|---|---|
| CRUD and indexed queries over entity-shaped documents with a stable schema | Object mapper over the Query Engine | `redis-om` |
| Index definition, search or aggregation, vector/hybrid queries, index rebuild | Query Engine commands | `redis-search` |
| Browsing keys, workbench queries, profiling, slow log or memory analysis | GUI/CLI client | `redis-insight` |
| Simple key/value, cache, stream, queue, pub/sub or rate limit | Plain client | `redis-caching`, `redis-data-model` |
| Atomic multi-key invariant, conditional write or lock | Lua script or Function | `redis-atomicity` |
| Operation the mapper cannot express, dialect-sensitive query, index tuning or ops task | Raw commands | `redis-search`, `redis-operations` |

The mapper is not a client: it depends on one and generates index definitions and query syntax for the Query Engine. It leaks exactly where index lifecycle, migrations and performance tuning live, so drop to raw commands there. Functions are persistent, replicated server-side code; `EVAL` scripts are ephemeral and must be reloaded after a restart, flush or failover. Both execute atomically and block the server while they run.

## Correctness, security, performance and operability

**Correctness.** One authoritative copy per fact. A cache must always be reconstructible from the origin. A session, queue or lock must define what a lost key means. Cross-key invariants need same-slot design or an atomicity technique, not hope.

**Security.** Redis has no row-level security. Tenant isolation is key naming plus ACL patterns plus network exposure. Treat every cached payload as data that can leak across tenants if the key omits tenant identity. Never put secrets in keys. Public exposure without TLS and authentication is an incident, not a configuration preference.

**Performance.** Redis is single-threaded for command execution. A big key, `KEYS`, a long Lua script or a huge multi-key command blocks every client on that shard. Budget for connection count, command size and hot-key concentration, and measure with `SLOWLOG` and `LATENCY`, not intuition.

**Operability.** Set `maxmemory` and an eviction policy deliberately; an unset limit can take down the host, and `noeviction` turns memory pressure into write errors. Monitor hit ratio, evictions, expired keys, memory fragmentation, replication lag, failover events and client reconnects. Backups are unproven until a restore has been exercised.

**Version-dependent advice.** Hash-field expiration is Redis 7.4+; set-member expiration, `BLESS` and the LRM eviction policy are newer (8.12, 8.12 and 8.6 respectively). Cluster, ACL, TLS, Functions and client APIs vary by version and provider. Confirm before naming a command or default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Redis treated as durable | Data disappears after restart or failover | Reclassify the role; restore from the system of record or a tested backup; add a loss budget |
| No `maxmemory` | Host OOM, eviction by the kernel, process kill | Set a limit with headroom for replication/AOF buffers; choose a policy that fits the role |
| Wrong eviction policy | Sessions, locks or queue entries disappear under cache pressure | Separate cache and stateful workloads, or use `noeviction` for the stateful instance |
| Unbounded keys | Memory grows without a plateau | Assign TTLs, trim streams, cap collection sizes, add cleanup |
| Synchronized expiry | Periodic origin or Redis load spike | Add TTL jitter and single-flight rebuild |
| Cross-slot error | `CROSSSLOT` on `MGET`, transactions or Lua | Redesign keys with a hash tag or split the operation; see `redis-data-model` |
| Hot key or big key | One shard saturated, latency spikes, slow replication | Shard the key, add a local cache, split the value, or move the operation off the hot path |
| Retry storm | Reconnect loop, connection exhaustion, rising latency | Bound retries, add backoff and jitter, cap pool size, open a circuit |
| Split brain | Two masters accept writes after a partition | Use `min-replicas-to-write`, verify Sentinel/Cluster quorum, reconcile with the source of truth |
| Unverified failover | Promotion loses writes or clients stay on the old master | Test failover and client discovery; record the observed loss window |
| Public endpoint | Unauthenticated access, crypto-mining or data theft | Stop, restrict network and ACLs, rotate credentials, preserve evidence; route to `redis-security` |

Do not "fix" an architectural problem by raising `maxmemory`, disabling persistence checks or adding retries. Stop and report when the role, topology or failover behavior cannot be established.

## Verification and completion criteria

```bash
redis-server --version
redis-cli INFO server
redis-cli INFO replication
redis-cli INFO cluster
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync save
redis-cli INFO stats
redis-cli SLOWLOG GET 10
```

- **Role:** every key class has an owner, a source of truth, a rebuild path and a loss/staleness budget.
- **Topology:** the choice matches the sharding and availability requirement; quorum, replicas and client discovery are documented.
- **Failure:** a disposable instance proves miss, eviction, Redis-down and failover behavior; the observed loss window and client recovery are recorded.
- **Capacity:** memory headroom, connection budget and p99 latency are measured against the deployment shape.
- **Security:** exposure, TLS, authentication and tenant key patterns are verified, not assumed.
- **Evidence:** record versions, commands, provider limits and anything not exercised. Never claim an unrun check passed.

Complete when the authoritative store is named, every layer and invalidation owner is listed, the loss and failure budgets are explicit, the topology is justified, and the selected child skills cover the work without restating it.

## Related first-party skills

All Redis children are ready; load only what the task needs. Cross-domain skills are selected only when their concern is present.

| Skill | Load when | Boundary |
|---|---|---|
| `redis-data-model` | Keys, types, cardinality, TTL mechanics or Cluster hash tags are the next decision | Structure, not policy |
| `redis-caching` | Redis fronts a system of record and invalidation, stampede or outage behavior matters | Cache policy, not durability or topology |
| `redis-atomicity` | A multi-command invariant, Lua/Function, pipeline or lock is required | Atomicity, not role selection |
| `redis-operations` | Capacity, eviction, persistence, replication, failover, upgrade or monitoring dominates | Server operation |
| `redis-security` | Exposure, ACL, TLS, secrets or tenant isolation dominates | Access control |
| `redis-om` | Objects must be mapped to Hash/JSON and queried through declared indexes | Its own family; mapping and query API, not a client |
| `redis-search` | The Redis Query Engine index, query dialect, aggregation or vector search is the task | Search engine, not storage or cache policy |
| `redis-insight` | Keys, queries, slow log or memory must be inspected with the GUI/CLI client | Client application, not a server |
| `redis-alternatives` | Engine choice, migration, license or module compatibility is the question | A compatible engine, not Redis itself |
| `database` | The system of record, schema or transaction boundary is unresolved | Source of truth |
| `backend` / `backend-resilience` | Request lifecycle, timeouts, retries, idempotency or degradation must be designed | Application failure policy |
| `security` | Secrets, exposure or a suspected incident cross a trust boundary | Security control decision |
| `reliability` | Failover, restore or an active incident is involved | Operational response |
| `frontend-data-fetching` / `nextjs-caching` | The competing cache layer is client, framework or CDN | That layer's policy |
| `performance` | A measured latency or capacity budget is the missing input | Measurement method |

Family and child links are advisory, not transitive dependencies. Do not load every child for a routing question.

## External recommendations

None. No external skill is required or bundled for this family. Redis data modeling, caching and operation are covered by official Redis documentation and the selected client library's documentation. When the deployment is a managed service, its provider documentation is authoritative for supported commands, persistence, failover and limits. First-party fallback: this skill, its references, and the relevant child skills.

## Sources

- Redis Open Source 8.12.1 release, published 2026-12-04; 8.12.0 GA, 2026-11-22 — https://github.com/redis/redis/releases — accessed 2026-12-07.
- Redis documentation, "Redis persistence" (RDB, AOF, multi-part AOF, `appendfsync`, backup) — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" (asynchronous replication, `WAIT`, `min-replicas-to-write`, expiry on replicas) — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis documentation, "High availability with Redis Sentinel" (quorum, majority, three Sentinels, client discovery) — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" (16,384 slots, hash tags, redirection, write safety, availability) — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" (`maxmemory`, policies, LRU/LFU/LRM, `BLESS`) — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "Redis data types" — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-07.
- Redis documentation, node-redis client guide — https://redis.io/docs/latest/develop/clients/nodejs/ — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Role and topology](references/role-and-topology.md) | Classifying the role, choosing standalone/Sentinel/Cluster, and setting durability, consistency and failure budgets |
| [Layer map](references/layer-map.md) | Naming every cache layer in a request path and assigning invalidation ownership |
| [Failure modes](references/failure-modes.md) | Diagnosing eviction, data loss, hot keys, cross-slot errors, lock failures, retry storms and split brain |
| [Sources](references/sources.md) | Checking a version gate, a default, a topology claim or the date behind a Redis fact |
