# Sources and version register

## When to load this reference

Load when a claim depends on Redis command semantics, a version gate, a Cluster rule or a lock caveat, or when you need to record exactly which official page supported a statement. This is the citation register for the skill, not a substitute for the command reference.

## How this register is maintained

- Prefer the official Redis documentation at `redis.io/docs/latest` and the Redis release notes on GitHub.
- Record the page title, URL and the date it was checked. Redis documentation changes in place; a URL that worked yesterday may describe a different version today.
- Separate stable semantics from version-gated features. A command page states `since`; quote that instead of inferring from the server banner.
- Do not cite a blog, a library README or an AI summary as proof of server semantics. Use the client library documentation only for client behaviour.
- When a managed provider differs, cite the provider page separately and mark the behaviour provider-specific.

## Version gates used by this skill

| Capability | Minimum version | Consequence if absent |
|---|---|---|
| ACL users and `AUTH <username> <password>` | 6.0 | Only `requirepass`; no per-workload key/command restriction. |
| `XAUTOCLAIM` and Pub/Sub channel ACLs | 6.2 | Stream reclaim needs `XCLAIM`; channels cannot be scoped per user. |
| Redis Functions, `FCALL`, script flags, ACL selectors, `%R~`/`%W~`, `EXPIRE ... NX` | 7.0 | Use Eval scripts with `NOSCRIPT` fallback; coarser ACLs. |
| `WAITAOF` | 7.2 | Use `WAIT`; no replica AOF fsync acknowledgement. |
| `SET ... IFEQ`/`IFNE`/`IFDEQ`/`IFDNE`, `DELEX` | 8.4 | Use a Lua compare-and-delete or a `WATCH` loop. |
| `BLESS SET`/`BLESS CLEAR`, set-member expiry | 8.12 | No per-key eviction protection or per-member TTL. |

Redis 8.12.1 was the latest stable release on 2026-12-04. Do not present it as the installed version; discover with `INFO server`.

## Discovery commands

```text
INFO server
INFO cluster
COMMAND INFO eval evalsha eval_ro evalsha_ro fcall fcall_ro set delex xautoclaim wait waitaof
FUNCTION LIST
ACL CAT
CONFIG GET busy-reply-threshold
CONFIG GET lua-time-limit
CLUSTER INFO
CLUSTER SHARDS
```

- `COMMAND INFO` returning an empty array or an error means the command is unavailable.
- `CONFIG GET` can be disabled on a managed service; use the provider console then.
- `CLUSTER INFO` on a non-cluster instance returns an error or `cluster_enabled:0`.
- `FUNCTION LIST` returns an empty array when no library is loaded, not necessarily when Functions are unsupported.

## Semantics that are easy to overclaim

| Claim | Safe wording |
|---|---|
| "Redis transactions roll back" | Redis executes queued commands atomically but does not roll back runtime errors. |
| "A pipeline is a transaction" | A pipeline batches I/O; it is neither atomic nor isolated. |
| "The lock guarantees mutual exclusion" | A lease reduces concurrency for a bounded time; fencing is required for correctness. |
| "Redlock is safe for payments" | Redlock is a best-effort distributed lock; it does not provide fencing and depends on bounded clock drift. |
| "The script is deterministic" | Since Redis 7.0 scripts use effects replication; the old determinism restriction is gone, but replay must still be safe. |
| "The key expires exactly at the TTL" | Expiry is lazy and active; replicas wait for the primary's `DEL`, and reads hide logically expired keys. |
| "The lock survives failover" | Asynchronous replication can lose an acknowledged lock; `WAIT`/`WAITAOF` reduce but do not eliminate the window. |
| "Cluster supports multi-key scripts anywhere" | All keys in a script or transaction must share a hash slot. |

## Citation format

Use the page title, the URL, the checked date and any version qualifier:

```text
Redis, "Transactions" (checked 2026-12-07):
https://redis.io/docs/latest/develop/using-commands/transactions/
```

For a command, cite the command page and quote its `since` value rather than the server version. For a release-specific feature, cite the release notes tag as well as the documentation page.

## Sources

| Source | URL | Supports | Checked |
|---|---|---|---|
| Redis, *Transactions* | https://redis.io/docs/latest/develop/using-commands/transactions/ | `MULTI`/`EXEC`, `WATCH`, no rollback, AOF transaction write | 2026-12-07 |
| Redis, *Scripting with Lua* | https://redis.io/docs/latest/develop/programmability/eval-intro/ | `EVAL`/`EVALSHA`, declared keys, script cache, effects replication, flags | 2026-12-07 |
| Redis, *Redis functions* | https://redis.io/docs/latest/develop/programmability/functions-intro/ | Libraries, `FCALL`, persistence, Cluster loading, `no-writes` | 2026-12-07 |
| Redis, *Redis pipelining* | https://redis.io/docs/latest/develop/using-commands/pipelining/ | Batching, reply buffering, difference from scripting | 2026-12-07 |
| Redis, *Distributed Locks with Redis* | https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/ | `SET NX PX`, safe release, Redlock, fencing caveat, clock caveat | 2026-12-07 |
| Redis, *Scale with Redis Cluster* | https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/ | 16,384 slots, same-slot rule, hash tags, `MOVED`/`ASK`, resharding | 2026-12-07 |
| Redis, *Redis Cluster specification* | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec | Slot mapping, hash-tag definition, failover and consistency | 2026-12-07 |
| Redis, *SET*, *DELEX*, *WAITAOF*, *EVAL*, *FCALL* command pages | https://redis.io/docs/latest/commands/ | Exact syntax, `since` values, return semantics | 2026-12-07 |
| Redis releases, 8.12.1 | https://github.com/redis/redis/releases/tag/8.12.1 | Latest stable, release date 2026-12-04, feature history | 2026-12-07 |

Version note: documentation pages are living documents and may describe behaviour newer than the installed server. The `since` field and a live `COMMAND INFO` probe take precedence over the page's current text.
