# Redis sources and version notes

## When to load this reference

Load when a recommendation depends on a Redis version, a default, a topology guarantee or a command's availability, or when recording dated evidence for an architecture decision. Also load it when public documentation and the deployed provider disagree.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest stable release | Redis Open Source 8.12.1, published 2026-12-04 | https://github.com/redis/redis/releases |
| 8.12 GA | 8.12.0, published 2026-11-22 | https://github.com/redis/redis/releases |
| Hash-field expiration | `HEXPIRE` family since 7.4.0 | https://redis.io/docs/latest/commands/hexpire/ |
| Set-member expiration | `SEXPIRE` family introduced in 8.12 | https://github.com/redis/redis/releases |
| LRM eviction | `allkeys-lrm` / `volatile-lrm` since 8.6 | https://redis.io/docs/latest/develop/reference/eviction/ |
| Eviction protection | `BLESS` since 8.12 | https://redis.io/docs/latest/develop/reference/eviction/ |
| Online backup family | `BACKUP` since 8.10.0 | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ |
| Multi-part AOF | Since 7.0.0 | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ |
| AOF fsync default | `everysec` is the suggested/default policy when AOF is enabled; about one second may be lost | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ |
| RDB loss window | Everything since the last successful snapshot | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ |
| Replication mode | Asynchronous by default; `WAIT` does not make Redis a CP system | https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ |
| Write-safety bound | `min-replicas-to-write` and `min-replicas-max-lag` limit the isolated-master window | https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ |
| Cluster slots | 16,384 hash slots; `CRC16(key) mod 16384` | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Cluster databases | Only database 0; `SELECT` is not allowed | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Cluster bus port | Client port + 10,000 by default, or `cluster-port` | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Cluster write safety | Asynchronous replication; acknowledged writes can be lost in small windows | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Sentinel port | 26379 by default | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ |
| Sentinel minimum | At least three independent Sentinels for a robust deployment | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ |
| Sentinel quorum | Quorum detects failure; a majority of Sentinels authorizes failover | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ |
| Sentinel scope | High availability for non-clustered Redis; it does not shard | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ |
| `maxmemory` zero | No limit on 64-bit systems; 32-bit uses an implicit 3 GB limit | https://redis.io/docs/latest/develop/reference/eviction/ |
| Eviction policies | `noeviction`, `allkeys-lru/lfu/lrm/random`, `volatile-lru/lfu/lrm/random/ttl` | https://redis.io/docs/latest/develop/reference/eviction/ |
| Volatile fallback | `volatile-*` behaves like `noeviction` when no key has a TTL | https://redis.io/docs/latest/develop/reference/eviction/ |
| Expiry model | Passive on access plus active sampling; replicas wait for the master's synthesized `DEL` | https://redis.io/docs/latest/commands/expire/ |
| Redis OM is a mapper, not a client | Four implementations (Node 0.4.7, 2024-10-24; Python 1.2.0, 2026-10-01; .NET 1.3.0; Spring 2.0.10, checked 2026-12-09) map objects to Hash/JSON, declare indexes and query the Query Engine; each depends on a plain client | https://redis.io/docs/latest/develop/clients/om-clients |
| Functions vs `EVAL` | Functions (Redis 7+) are persistent, replicated and AOF-persisted with `FCALL`/`FCALL_RO`; `EVAL` scripts are ephemeral and must be reloaded after a restart, `SCRIPT FLUSH` or failover | https://redis.io/docs/latest/develop/programmability/functions-intro/ |

The check date is when the page was read, not when the behaviour shipped. Cite the release date separately when the distinction matters. Managed providers can be several minors behind and can disable commands; the provider contract wins.

## Version gates

| Version | Relevant behaviour | Guard |
|---|---|---|
| 6.x | ACL and TLS are available; client-side caching exists in later minors | Confirm exact minor and provider support |
| 7.0 | Multi-part AOF; `EXPIRE` gains `NX/XX/GT/LT`; Functions and sharded Pub/Sub | Do not assume earlier servers accept the syntax |
| 7.4 | Hash-field expiration (`HEXPIRE` family) | Check the server minor, not the client version |
| 8.0 | Redis Open Source integrates additional data types and query capabilities | Managed services may expose a different module set |
| 8.6 | LRM eviction policies | Check `CONFIG GET maxmemory-policy` support |
| 8.10 | `BACKUP` command family for online backups | Provider backups may be the only supported path |
| 8.12 | Set-member expiration and `BLESS` eviction protection | Confirm both server and client command support |

A client library exposing a method does not prove the server supports the command. `COMMAND INFO <command>` and the provider's supported-command list are the gate.

## Discovery commands

```bash
redis-server --version
redis-cli INFO server
redis-cli INFO replication
redis-cli INFO cluster
redis-cli INFO memory
redis-cli INFO persistence
redis-cli INFO stats
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync save
redis-cli COMMAND INFO hexpire sexpire wait waitaof
redis-cli CLUSTER INFO
redis-cli -p 26379 SENTINEL masters
```

`COMMAND INFO` returns an error or empty metadata for an unknown command; do not infer support from a client type definition. On a managed service, also record the provider, tier, maintenance window and any disabled commands.

## Interpreting a Redis claim

1. Name the deployment: Redis Open Source, Redis Software, Redis Cloud, ElastiCache, Memorystore, Azure Cache or another provider.
2. Name the version and topology: standalone, Sentinel or Cluster.
3. Name the persistence and eviction settings, not just "persistence is on".
4. Name the consistency and loss budget, including the failover scenario.
5. Name the exact command and its availability gate.
6. Mark unrun failover, restore and load tests **not run**.

A docs citation supports a command contract or a documented default. It does not prove the project's provider enables it, that its replicas are healthy, or that its backup restores.

## Claims to avoid

- "Redis is durable because AOF is enabled." AOF `everysec` has a loss window; RDB has a larger one.
- "Replication protects the write." Replication is asynchronous; promotion can lose acknowledged writes.
- "`WAIT` gives strong consistency." It confirms replica acknowledgement, not a CP system.
- "Sentinel gives a consistent store." It gives failover and discovery, with asynchronous loss.
- "Cluster supports every multi-key command." Only when the keys share a hash slot.
- "Cluster is available during any partition." It is unavailable on the minority side.
- "The default eviction policy is safe." Confirm `maxmemory-policy`; `noeviction` fails writes, and `allkeys-*` can delete state.
- "TTL deletes exactly on time everywhere." Expiry is lazy plus sampled, and replicas follow the master.
- "`KEYS` is fine because the dataset is small." It blocks the server for the whole scan.
- "Redis 8 always includes JSON, Search or vector sets." Module availability depends on distribution and provider.

## Sources

- Redis Open Source releases, 8.12.1 (2026-12-04) and 8.12.0 (2026-11-22) — https://github.com/redis/redis/releases — accessed 2026-12-07.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis documentation, "High availability with Redis Sentinel" — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "HEXPIRE" — https://redis.io/docs/latest/commands/hexpire/ — accessed 2026-12-07.
- Redis documentation, "Redis data types" — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-07.
- Redis documentation, node-redis client guide (connection, TLS, reconnect and command API) — https://redis.io/docs/latest/develop/clients/nodejs/ — accessed 2026-12-07.
- Redis documentation, Redis OM client overview (mapper over JSON/Search, not a client; implementations and their client dependencies) — https://redis.io/docs/latest/develop/clients/om-clients — accessed 2026-12-09.
- Redis documentation, "Redis functions introduction" (persistence, replication, `FCALL`/`FCALL_RO`, cluster loading) and "Scripting with Lua" (`EVAL` ephemerality) — https://redis.io/docs/latest/develop/programmability/functions-intro/ , https://redis.io/docs/latest/develop/programmability/eval-intro/ — accessed 2026-12-09.
