# Cluster and version constraints

## When to load this reference

Load when the deployment is Redis Cluster or a managed cluster proxy, when a transaction or script touches more than one key, when the client reports `CROSSSLOT`/`MOVED`/`ASK`, or when a proposed command or feature may not exist on the installed Redis version.

## How Cluster routes keys

Redis Cluster has 16,384 hash slots. Each key maps to a slot by CRC16 of the key (or hash tag) modulo 16,384. Each master owns a subset; a cluster-aware client caches the slot-to-node map.

```text
CLUSTER KEYSLOT user:42:profile
CLUSTER COUNTKEYSINSLOT 1234
CLUSTER GETKEYSINSLOT 1234 10
CLUSTER SHARDS
CLUSTER INFO
```

`redis-cli -c` follows redirects for manual testing, but a production client should maintain the map and handle topology changes. Do not pin one node for all keys.

## The single-slot rule

A command, transaction, Lua script or Function that accesses multiple keys requires all of them to hash to the same slot. If they do not, Redis returns `CROSSSLOT Keys in request don't hash to the same slot`.

| Operation | Constraint |
|---|---|
| `MGET`, `MSET`, `DEL`, `SUNION`, `ZINTERSTORE` and other multi-key commands | All keys in one slot. |
| `MULTI`/`EXEC` | All queued keys in one slot. |
| `WATCH` | Watched keys and transaction keys in one slot. |
| `EVAL`/`EVALSHA` | Every key accessed must be declared in `KEYS` and all must be in one slot. |
| `FCALL`/`FCALL_RO` | Same as Eval; undeclared key access is not portable. |
| `SCAN` with `MATCH` | Runs per node; a cluster-wide scan needs a client-side fan-out. |
| Keys in different databases | Cluster supports only database 0. |

The rule is a routing constraint, not a tuning preference. A script that works on a standalone instance can fail on Cluster even when the logic is correct.

## Hash tags

A hash tag forces keys into the same slot. If a key contains `{...}`, only the substring between the first `{` and the first `}` is hashed:

```text
user:{42}:profile   -> hashes "42"
user:{42}:account   -> hashes "42"  (same slot)
cart:{42}:items     -> hashes "42"  (same slot as user:42 keys)
```

Rules and traps:

- The tag is the first `{` through the first `}`. `{a}{b}` hashes only `a`.
- An empty tag `{}` is ignored and the whole key is hashed, so `user:{}:profile` is not colocated with `user:{42}:profile`.
- A tag must be stable across every key that must be atomic together. Do not put a tenant ID and a global counter in the same tag unless they genuinely need one slot.
- Hash tags concentrate data on one slot and one node. A very hot tag becomes a hot shard; monitor per-slot and per-node load.
- Do not derive the tag from user input without validation; a crafted tag can force unrelated tenants onto one slot.

## Redesigning for one slot

| Current shape | Cluster-safe design |
|---|---|
| `INCR stock:42` plus `SET reservation:42` | Use a hash tag: `stock:{42}`, `reservation:{42}`; both in one script. |
| `SADD global:set member` plus `INCR global:count` | Colocate with `{global}` or accept that the count is a separate, non-atomic update. |
| A script that reads `user:{id}` and `session:{id}` with different tags | Change the key layout so both use the same tag, or split into two operations with compensation. |
| `MGET` over keys chosen by the caller | Batch per slot on the client, or redesign the access pattern. |
| `WATCH` on unrelated keys | Watch one hash-tagged group, or use per-key compare-and-set with compensation. |

Never "fix" a cross-slot error by moving the script to a single node or by disabling cluster mode in the client. That hides the routing problem and breaks under resharding.

## MOVED and ASK

- `MOVED <slot> <host>:<port>` means the slot has permanently moved. The client should refresh its slot map and retry once.
- `ASK <slot> <host>:<port>` means the slot is being migrated. The client should send `ASKING` followed by the command to the target node, without refreshing the whole map.
- A retry storm of `MOVED` usually means the client is not cluster-aware or the topology is changing faster than the map refresh.
- During resharding, multi-key operations can transiently fail even with correct hash tags. Retry with a bound and alert on sustained `CROSSSLOT`/`MOVED` rates.

## Functions in Cluster

Functions are not broadcast automatically. Load the library on every master:

```bash
redis-cli --cluster-only-masters --cluster call 10.0.0.11:6379 FUNCTION LOAD REPLACE "$(cat inventory.lua)"
```

`redis-cli --cluster add-node` propagates loaded functions from an existing node to a new node, but a normal application deploy does not. Treat function deployment as a separate, versioned rollout: load on all masters, verify with `FUNCTION LIST`, then call `FCALL`.

`FCALL_RO` requires the function to be registered with `no-writes`. A function that writes cannot run on a read-only replica.

## Version gates that change the design

| Capability | Minimum version | Use |
|---|---|---|
| ACL users, key patterns, `AUTH` username | 6.0 | Per-workload identities. |
| `XAUTOCLAIM`, Pub/Sub channel ACLs | 6.2 | Stream reclaim; channel restriction. |
| Redis Functions, `FCALL`, script flags (`#!lua flags=no-writes`), ACL selectors, `%R~`/`%W~`, `EXPIRE ... NX` | 7.0 | Durable scripts; read/write key separation. |
| `WAITAOF` | 7.2 | Wait for AOF fsync locally and on replicas. |
| `SET ... IFEQ`/`IFNE`/`IFDEQ`/`IFDNE`, `DELEX` | 8.4 | Single-command compare-and-set and compare-and-delete. |
| `BLESS SET`/`BLESS CLEAR`, set-member expiry | 8.12 | Eviction protection; per-member TTL. |

Do not infer a feature from the major version alone. Managed services backport, disable or gate commands. Discover with:

```text
INFO server
COMMAND INFO eval evalsha fcall set delex xautoclaim wait waitaof
FUNCTION LIST
ACL CAT
CONFIG GET busy-reply-threshold
CONFIG GET lua-time-limit
```

`COMMAND INFO` returning an empty array or an error means the command is unavailable. `CONFIG GET` may itself be disabled on a managed service; use the provider console instead.

## Fallbacks when a feature is unavailable

| Missing capability | Fallback |
|---|---|
| `EVAL`/`EVALSHA` | `WATCH`/`MULTI` loop for compare-and-set; single commands for counters. |
| Functions | Eval scripts with `SCRIPT LOAD` and `NOSCRIPT` fallback, or `WATCH`/single commands. |
| `SET ... IFEQ`/`DELEX` | Lua compare-and-set/delete (requires `EVAL`), or `WATCH` plus `DEL` with a token check. |
| `WAITAOF` | `WAIT` plus AOF `appendfsync always` where the loss budget requires it; state the remaining failover window. |
| Cluster multi-key transactions | Redesign keys with hash tags; do not silently drop atomicity. |

If the fallback cannot provide the invariant, say so and propose a redesign or a different store. Do not call a weaker guarantee "atomic".

## Cluster and managed-service checks

- Confirm the client is cluster-aware and handles `MOVED`/`ASK` and topology refresh.
- Confirm the provider's proxy does not silently rewrite multi-key commands; test the actual path.
- Confirm hash tags survive the provider's key prefixing or namespace rewriting.
- Confirm `FUNCTION` and `EVAL` are enabled for the user; ACL `-@scripting` removes the ability to run either.
- Confirm the cluster has at least three masters and a replica per master; a single-master "cluster" has no failover majority.
- Confirm `cluster-require-full-coverage` and `cluster-allow-reads-when-down` match the availability goal; defaults favor consistency over partial availability.

## Test checklist

| Test | Expected evidence |
|---|---|
| `CLUSTER KEYSLOT` on every key in the atomic unit | All return the same integer. |
| Cross-slot variant | `CROSSSLOT` reproduced and the key layout fixed, not the client. |
| Reshard a slot while the operation runs | Bounded retries; no duplicate effect; `MOVED`/`ASK` handled. |
| Function deploy to all masters | `FUNCTION LIST` shows the library on every master; `FCALL` succeeds. |
| Feature probe on the managed instance | `COMMAND INFO`/provider console confirms availability; fallback documented. |
| Read-only replica with `FCALL_RO` | Read-only function succeeds; writing function is rejected. |

## Sources

- Redis, *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis, *Redis Cluster specification* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec
- Redis, *Redis functions — Functions in cluster* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/functions-intro/
- Redis, *Scripting with Lua — Eval flags* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/eval-intro/
- Redis, *COMMAND INFO* and *CLUSTER SHARDS* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: Redis 8.12 is the latest stable at the check date, but deployments vary. Probe the installed server; a managed provider may expose a different feature set than its version suggests.
