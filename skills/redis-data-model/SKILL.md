---
name: redis-data-model
description: "Design Redis keys and values before commands are written: choose string, hash, set, sorted set, list, stream, bitmap, HyperLogLog or JSON; bound cardinality and encoding; set TTL and absence semantics; and place keys in Cluster with hash tags. Use when modeling sessions, carts, rate limits, leaderboards, presence or job streams, or when a dataset has big keys, hot keys, unbounded growth or unclear expiry."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis data model

## Purpose and activation

Choose exactly what is stored under which key, in which type, with what lifetime, growth bound and Cluster placement — before commands and serializers are written. The deliverable is a key catalog with access patterns, value shape, cardinality bound, TTL policy, encoding expectation and slotting decision.

Activate this skill when:

- designing keys and structures for sessions, carts, rate limits, feature flags, leaderboards, presence or a job stream;
- choosing between a hash, JSON string, sorted set, stream or several keys for one access pattern;
- an existing dataset has big keys, hot keys, unbounded growth, unexpected encoding conversions or unclear TTL behavior;
- deciding how a key model migrates without a flag day;
- Cluster hash tags or cross-slot failures are discovered after the model exists.

## When not to use

| Concern | Use instead |
|---|---|
| Why the hit ratio is low, or which eviction policy to use | `redis-caching`, `redis-operations` |
| Making an increment and expiry atomic, or a compare-and-set | `redis-atomicity` |
| Whether Redis should be a cache or a primary store | `redis` |
| Server memory limits, persistence, replication or failover | `redis-operations` |
| Tenant ACLs, TLS or exposure | `redis-security` |
| Schema normalization and source-of-truth modeling in the database | `database` |

The model may be an input to those decisions, but this skill does not own cache policy, atomicity or server configuration.

## Project discovery

| Area | Evidence |
|---|---|
| Role | What Redis is authoritative for; which keys are copies and which are state |
| Version and topology | `INFO server`, `INFO cluster`; standalone, Sentinel, Cluster or managed; exact minor |
| Access patterns | For each operation: key, fields read/written, read/write ratio, ordering, atomicity, latency target |
| Cardinality | Expected entities, fields/members per key, largest realistic value, growth rate, retention |
| Lifetime | Required TTL, whether it slides or is absolute, what absence means |
| Identity | Environment, tenant, user, locale and schema version that must be in the key |
| Existing inventory | `SCAN` samples, `--bigkeys`, `MEMORY USAGE`, `OBJECT ENCODING`, `TTL`, key counts |
| Atomicity | Which fields or keys must change together; whether same-slot placement is possible |
| Acceptance | Cardinality bound, memory estimate, expiry behavior and routing proof |

Never enumerate a production keyspace with `KEYS`. Use `SCAN` with a bounded `COUNT`, or an explicit index.

## Workflow

1. **List access patterns.** For each operation record key, fields, read/write mix, expected cardinality, ordering need, atomicity need and acceptable staleness. A model that cannot name its reads and writes is a guess.
2. **Choose the smallest native structure.** Match commands to the access pattern. Avoid serializing a whole object when one field changes; avoid many tiny keys when every read needs all fields.
3. **Design the key.** Include environment, tenant, entity and a schema version where old and new code may coexist. Choose a delimiter and document it. If Cluster is used, choose the hash tag now.
4. **Set lifetime.** Assign TTL per key class; add jitter where mass expiry is possible; state what a missing key means (never written, expired, evicted or deleted).
5. **Bound growth.** Define maximum fields, members, stream length or value bytes, plus the trim or cleanup mechanism.
6. **Measure.** On representative fixtures, check `MEMORY USAGE`, `OBJECT ENCODING`, `STRLEN`, `HLEN`, `SCARD`, `ZCARD`, `XLEN` or `LLEN`. Confirm the encoding and memory shape, not just correctness.
7. **Validate.** Test expiry, overwrite, concurrent writers, cardinality limits and Cluster routing on a disposable instance. Confirm every command exists in the deployed version.
8. **Hand off.** Give `redis-caching` the invalidation keys, `redis-atomicity` the multi-key invariants, `redis-operations` the expected memory/cardinality and `redis-security` the tenant key patterns.

## Type selection

| Access pattern | Type | Prefer when | Avoid when |
|---|---|---|---|
| Counter, flag, serialized blob | String | One value per key; `INCR`, `SET NX`, `GETEX` fit | Updating one field of a large object requires read-modify-write |
| Object with independently read/written fields | Hash | Field-level `HGET`/`HSET`; per-field TTL on 7.4+ | The whole object is always read and is large; a big hash blocks |
| Membership, union/intersection | Set | Unique members and set algebra | You need ranking or per-member scores |
| Ranking, time-ordered scores | Sorted set | `ZADD`, ranges, `ZRANK`, lexicographic queries | Members are unbounded and rarely pruned |
| Bounded queue or stack | List | `LPUSH`/`BRPOP`, simple work queue | You need replay, acknowledgements or consumer groups |
| Append-only event log | Stream | Consumer groups, pending entries, replay, trimming | A simple latest-value cache is enough |
| Dense bits or counters | Bitmap / bitfield | Compact per-user bitsets or packed counters | The bit space is sparse and huge |
| Approximate unique count | HyperLogLog | Cardinality estimate with fixed small memory | Exact membership or enumeration is required |
| Geo radius or box query | Geospatial index | Sorted-set-backed proximity search | You need exact geometry or routing |
| Structured document | JSON (if available) | Path-level updates and queries on Redis 8 distributions that expose JSON | The provider does not include the module, or a hash is simpler |

Prefer one structure that matches the commands. Do not emulate a sorted set with a hash plus application sorting, and do not use a list as an unbounded event log.

For JSON versus hashes, use a hash for flat objects with independently updated fields and JSON for nested documents or path queries. Time series, vector sets and probabilistic structures are also core in Redis 8; match them to the access pattern and confirm the distribution exposes them. TTL is per key for all of these unless a field or member TTL feature applies; see [TTL and expiry](references/ttl-and-expiry.md).

## Key design

A workable default is `{env}:{tenant}:{entity}:{id}:v{n}`, for example `prod:t42:cart:u987:v1`. Adapt the delimiter to the codebase, but apply it consistently.

| Rule | Reason |
|---|---|
| Include environment | A shared instance must not mix staging and production keys |
| Include tenant when data is tenant-scoped | Prevents cross-tenant disclosure and enables ACL patterns |
| Include a schema version for serialized values | Old and new code can coexist during a deploy |
| Keep the key readable but bounded | Debuggability matters; unbounded user input is a memory and injection risk |
| Never put secrets or raw personal data in a key | Keys appear in logs, `SCAN`, monitoring and backups |
| Decide the hash tag before writing data | Changing it later requires a migration |
| Do not rely on key order | Redis has no scan-order guarantee; use an explicit index |

## TTL and expiry

- `SET key value EX seconds` sets value and expiry atomically; a later plain `SET` clears the TTL unless `KEEPTTL` is used.
- `EXPIRE`, `PEXPIRE`, `EXPIREAT` and `PEXPIREAT` update an existing key; `PERSIST` removes the expiry. `TTL` returns `-1` for no expiry and `-2` for a missing key.
- Use absolute expiry for business deadlines and relative TTL for cache freshness. A sliding TTL can keep a hot key alive forever.
- Add jitter to large groups of keys that share a lifetime; synchronized expiry creates a periodic origin or Redis load spike.
- Expiry is passive on access plus active sampling, not an exact timer. Replicas do not expire independently; they wait for the master's synthesized `DEL`, and a promoted replica then expires on its own.
- Hash-field expiration is 7.4+; set-member expiration is 8.12+. Confirm server and client support before modeling around them.
- A key without a TTL is a permanent key. That may be correct for state, but it must be a decision, not an omission.

## Cardinality and encoding

Redis encodes small collections compactly and converts to a larger encoding when configured thresholds are crossed. Conversion is usually one-way for an existing value, so a wide hash or a large sorted set can cost far more than the fixture suggested.

```bash
redis-cli OBJECT ENCODING <key>
redis-cli MEMORY USAGE <key>
redis-cli STRLEN <key>
redis-cli HLEN <key>
redis-cli SCARD <key>
redis-cli ZCARD <key>
redis-cli XLEN <key>
redis-cli LLEN <key>
redis-cli CONFIG GET hash-max-listpack-entries hash-max-listpack-value \
  zset-max-listpack-entries zset-max-listpack-value \
  set-max-listpack-entries set-max-listpack-value \
  list-max-listpack-size
```

Do not quote a threshold as universal: the deployed configuration wins. Bound the number of fields/members and the maximum value size in the model, and reject or split writes that exceed it.

## Cluster placement

Cluster maps `CRC16(key) mod 16384` to a slot. A hash tag — the substring between the first `{` and the first `}` — forces related keys into one slot, which is required for multi-key commands. `{user:1000}.cart` and `{user:1000}.orders` share a slot; `user:1000:cart` and `user:1000:orders` probably do not.

- Design the tag around the invariant, not around convenience: usually the tenant or the aggregate that must change atomically.
- Every `MGET`, `MSET`, `SUNION`, transaction or Lua script must use keys in one slot.
- Cluster supports only database 0; `SELECT` is not allowed.
- During resharding, multi-key operations on a migrating slot can return `TRYAGAIN`; handle it as retryable with a bound.
- Verify with `CLUSTER KEYSLOT <key>` before writing the model, not after production data exists.
- If a model needs cross-tenant atomicity, it may be the wrong model; consider one key per aggregate or an application-level saga.

## Correctness, security, performance and operability

**Correctness.** One key class has one owner and one value shape. State what overwrite, merge and absence mean. Use `SET NX`/`HSETNX` for create-if-absent, and a version field or versioned key when concurrent writers can lose updates. Do not put a schema version only in application code.

**Security.** Tenant and environment belong in the key. Do not store secrets, tokens or unnecessary personal data. Key patterns are also ACL patterns; design them so a tenant-scoped user can be restricted without wildcards that span tenants.

**Performance.** Big keys block command execution, slow replication and make deletion expensive. Hot keys concentrate load on one shard even in Cluster. Prefer bounded collections, `UNLINK`/lazy-free for large deletions, and do not run `KEYS`, unbounded `HGETALL`/`SMEMBERS` or huge range commands on the request path.

**Operability.** The model determines memory, eviction exposure and backup size. Record expected cardinality and bytes per key class, monitor `MEMORY USAGE` drift, and give `redis-operations` the numbers it needs. Version-dependent advice: encoding thresholds, field/member TTL and stream trimming options differ by minor; record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Big key | Latency spike, slow replication, slow delete | Split the structure, trim, use `UNLINK`, bound the operation |
| Hot key | One shard saturated | Shard the key, add a local cache, redesign the access pattern |
| Missing TTL | Memory grows without a plateau | Add TTL per key class; audit with `TTL`/`SCAN` samples |
| Uniform TTL | Periodic load spike | Add jitter and single-flight rebuild |
| TTL assumptions | Key disappears on a replica or after failover unexpectedly | Test expiry and promotion; do not treat TTL as an exact timer |
| Many tiny keys | Cross-key reads and high overhead | Consolidate into a hash when all fields are read together |
| Whole-object JSON | Read-modify-write races and lost fields | Use a hash or JSON path update where supported |
| Cross-slot command | `CROSSSLOT` error | Add a shared hash tag or split the command |
| Late hash tag | Full keyspace migration | Versioned dual-write and read fallback; plan before launch |
| `KEYS` in production | Server blocks for the scan | Use `SCAN` with `MATCH`/`COUNT`, or an explicit index |
| Destructive cleanup | Broad `DEL` or `FLUSHDB` removes live data | Inventory with `SCAN`, scope the pattern, require approval |

Recovery: stop the unbounded write or scan, preserve a sample key inventory, and migrate with versioned keys or dual-write rather than an in-place shape change. Do not use `FLUSHDB` to fix a model.

## Verification and completion criteria

```bash
redis-cli --scan --pattern '<prefix>:*' --count 100
redis-cli --bigkeys
redis-cli OBJECT ENCODING <key>
redis-cli MEMORY USAGE <key>
redis-cli TTL <key>
redis-cli PTTL <key>
redis-cli CLUSTER KEYSLOT <key>
redis-cli CLUSTER COUNTKEYSINSLOT <slot>
```

- **Access patterns:** every read and write maps to a documented key and command.
- **Cardinality:** the maximum fields/members/bytes are stated and enforced; `MEMORY USAGE` and `OBJECT ENCODING` are recorded on a realistic fixture.
- **Lifetime:** every key class has a TTL policy or an explicit permanent-state justification; absence semantics are written down.
- **Cluster:** every multi-key command is proven same-slot; hash tags are documented.
- **Migration:** a shape change has a dual-write/versioned-key/read-fallback plan and a cleanup step.
- **Evidence:** commands, versions, fixture sizes and anything not exercised are reported. Never claim an unrun check passed.

Complete when the key catalog is specific enough to implement without guessing, growth is bounded, expiry and absence are defined, and Cluster placement is proven. If the access pattern or cardinality is unknown, report `blocked` and name the missing measurement.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis` | The role, durability or topology is not settled | Family routing |
| `redis-caching` | Invalidation and freshness policy once the key model exists | Cache policy |
| `redis-atomicity` | Fields or keys must change together | Multi-command invariants |
| `redis-operations` | Memory, eviction, persistence or monitoring depth is needed | Server operation |
| `redis-security` | Tenant key isolation or ACL key patterns dominate | Access control |
| `database` | The source-of-truth model and normalization are unresolved | Database modeling |
| `backend` / `backend-data-access` | Request concurrency, idempotency or repository boundaries shape the access pattern | Application data access |
| `testing` | Expiry, cardinality or Cluster-routing fixtures are missing | Test implementation |

A pure key-design task normally needs `redis` plus this skill, and only the siblings whose constraints it touches.

## External recommendations

None. Redis data modeling is covered by official data-type and command documentation. No external skill is required or bundled, and no provider-specific recommendation applies by default. First-party fallback: this skill, its references and the `redis` family.

## Sources

- Redis documentation, "Redis data types" — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "HEXPIRE" (since 7.4.0) — https://redis.io/docs/latest/commands/hexpire/ — accessed 2026-12-07.
- Redis documentation, "MEMORY USAGE" — https://redis.io/docs/latest/commands/memory-usage/ — accessed 2026-12-07.
- Redis documentation, "OBJECT ENCODING" — https://redis.io/docs/latest/commands/object-encoding/ — accessed 2026-12-07.
- Redis documentation, "SCAN" — https://redis.io/docs/latest/commands/scan/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis Open Source 8.12.1 release, 2026-12-04 — https://github.com/redis/redis/releases — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Key and type selection](references/key-and-type-selection.md) | Choosing a type from an access pattern, sizing cardinality, and checking encoding and memory |
| [TTL and expiry](references/ttl-and-expiry.md) | Designing absolute or sliding expiry, jitter, absence semantics, replica expiry and field/member TTL |
| [Cluster key design](references/cluster-key-design.md) | Choosing hash tags, diagnosing cross-slot failures, and migrating a key model |
| [Sources](references/sources.md) | Checking command availability, encoding behavior, TTL version gates and dated evidence |
