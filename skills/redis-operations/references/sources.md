# Sources and version register

## When to load this reference

Load when an operations claim depends on a Redis version, a command page, a topology rule or a managed-provider behavior, or when you need the source register for a restore, failover or capacity report.

## Version gates used by this skill

| Capability | Minimum version | Consequence if absent |
|---|---|---|
| Multi-part AOF (`appenddirname`, manifest, base + incr) | 7.0 | Older single-file AOF layout; different backup procedure. |
| `WAITAOF` | 7.2 | `WAIT` only; no replica AOF fsync acknowledgement. |
| `allkeys-lrm` / `volatile-lrm` eviction | 8.6 | Use LRU/LFU or another policy. |
| `BACKUP START`/`LIST`/`SEAL`/`CLEANUP`, `preload-file` | 8.10 | File-level RDB/AOF copy and restore. |
| `BLESS SET`/`BLESS CLEAR`, set-member expiry | 8.12 | No per-key eviction protection or per-member TTL. |
| Bundled modules follow the server version | Redis 8 | Module versions are not independent; record `MODULE LIST` with `INFO server`. |

Redis 8.12.1 was the latest stable release on 2026-12-04. This is a reference point, not a claim about the installed server.

## Discovery commands

```text
INFO server
INFO memory
INFO persistence
INFO replication
INFO clients
INFO stats
CONFIG GET maxmemory
CONFIG GET maxmemory-policy
CONFIG GET appendonly
CONFIG GET appendfsync
CONFIG GET save
CLUSTER INFO
MEMORY STATS
```

`CONFIG GET` may be disabled on a managed service. A provider console value can differ from the live `INFO` value; record which one you observed. `INFO` fields are not a stable API across every major; verify the field exists before using it in an alert.

## Claims that need a version or provider check

| Claim | Check before saying it |
|---|---|
| "The backup is restorable" | Run a restore drill on the target version and module set. |
| "AOF loses at most one second" | `appendfsync`, disk health, `aof_delayed_fsync`, rewrite settings, failover behavior. |
| "Failover is automatic" | Sentinel quorum or Cluster majority, provider control plane, client discovery. |
| "The replica can serve reads" | `replica-read-only`, lag, read-your-writes requirement, `WAIT` usage. |
| "Eviction only removes cache data" | Policy is `allkeys-*` or the instance is role-mixed. |
| "The cluster is healthy" | `cluster_state:ok`, all slots covered, majority of masters reachable. |
| "The managed service supports this command" | Provider documentation and a live `COMMAND INFO`. |
| "The upgrade is reversible" | RDB/AOF format, command/module compatibility and the provider's rollback limit. |

## Evidence standard

For a restore or failover report, record:

1. source instance, version, topology and backup/failover time;
2. artifact or event identifier, checksum where applicable;
3. target version, modules and configuration;
4. exact commands and their output;
5. restore/failover duration, data lost, errors and verification counts;
6. what was not tested and who owns the residual risk.

A configuration file, a green dashboard or a successful `BGSAVE` is not proof of recovery. Only a restore or failover drill is.

## Sources

| Source | URL | Supports | Checked |
|---|---|---|---|
| Redis, *Redis persistence* | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ | RDB, AOF, multi-part AOF, fsync, backup, `BACKUP` family, restore | 2026-12-07 |
| Redis, *Key eviction* | https://redis.io/docs/latest/develop/reference/eviction/ | `maxmemory`, policies, LRU/LFU/LRM, `BLESS`, replica behavior | 2026-12-07 |
| Redis, *Memory optimization* | https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/ | Encoding, allocator behavior, RSS and fragmentation | 2026-12-07 |
| Redis, *Redis replication* | https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ | Async replication, offsets, backlog, `WAIT`, `min-replicas`, replica maxmemory | 2026-12-07 |
| Redis, *High availability with Redis Sentinel* | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ | Quorum, majority, failover, clients, split-brain mitigation | 2026-12-07 |
| Redis, *Scale with Redis Cluster* | https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/ | Slots, bus port, node timeout, coverage, failover, resharding | 2026-12-07 |
| Redis, *INFO*, *MEMORY STATS*, *SLOWLOG*, *LATENCY DOCTOR*, *WAIT*, *WAITAOF*, *BACKUP* command pages | https://redis.io/docs/latest/commands/ | Exact fields, syntax and `since` values | 2026-12-07 |
| Redis releases, 8.12.1 | https://github.com/redis/redis/releases/tag/8.12.1 | Latest stable, release date 2026-12-04, feature history | 2026-12-07 |
| Redis, *Module lifecycle* | https://redis.io/docs/latest/operate/oss_and_stack/stack-with-enterprise/modules-lifecycle/ | Redis 8 bundled modules, server/module version lock-step, module availability | 2026-12-09 |
| RDB interoperability (secondary) | https://cloud.layerbase.com/blog/redis-vs-valkey ; https://www.ajayk.sh/blog/redis-vs-valkey-2026 | Redis/Valkey RDB divergence; re-test before migrating | 2026-12-09 |

Version note: documentation is a living target and may describe a newer release than the installed server. The command's `since` value and a live probe take precedence. Managed-service documentation is authoritative for that provider's failover, backup and supported configuration.
