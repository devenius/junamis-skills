---
id: redis-data-model
status: planned
kind: capability
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination: keys, hashes, sets, sorted sets, streams and TTL"
updated: 2026-12-07
---

# `redis-data-model` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Choose the Redis key namespace, value type, encoding-sensitive shape, expiration policy and Cluster placement before commands are written. This capability owns the data model itself: cardinality, access pattern, TTL semantics, versioning and memory shape. It does not own cache invalidation policy (`redis-caching`), multi-command atomicity (`redis-atomicity`), server capacity and eviction (`redis-operations`) or access control (`redis-security`), though it must surface constraints those capabilities need.

The distinctive question is: *given the reads, writes and lifetime, what exactly is stored under which key, and what happens when it grows, expires or moves shard?*

## Activation boundary

- Positive: design keys and structures for sessions, rate limits, feature flags, carts, leaderboards, presence or a job stream.
- Positive: an existing Redis dataset has big keys, hot keys, unbounded growth or unclear TTL behavior.
- Positive: decide between a hash, JSON string, sorted set, stream or multiple keys for one access pattern.
- Negative: "why is our hit ratio low?" belongs to `redis-caching` and `redis-operations`.
- Negative: "make this increment and expiry atomic" belongs to `redis-atomicity`; the model may be an input, but the technique is not owned here.

## Topics to author

- Key naming: namespace, environment, tenant, entity, version and optional hash tag; delimiter conventions and key length versus readability.
- Type selection: string (counter, blob, JSON), hash (field-level access), set (membership, intersections), sorted set (ranking, time-ordered scores), list (bounded queues), stream (consumer groups, replay), bitmap/HyperLogLog/geo when cardinality or space dominates.
- Cardinality and memory shape: one key per entity versus one key per field, big keys, wide hashes, small-encoded versus large-encoded values, and how element size changes encoding.
- TTL semantics: `EXPIRE`/`PEXPIRE`, `EXPIREAT`, `PERSIST`, `TTL`/`PTTL`, jitter, sliding versus absolute expiry, expiry on replicas and during failover, lazy versus active expiration.
- Version-dependent structures: field-level hash expiration, stream trimming and consumer-group behavior; verify availability before recommending.
- Cluster placement: 16,384 hash slots, hash tags, cross-slot operations and why multi-key modeling must be decided early.
- Idempotency and overwrite semantics: `SET NX`, `HSETNX`, full replacement versus merge, schema/version tags inside values.
- Migration of a key model without a flag day: dual-write, versioned keys, read fallback and cleanup.

## Likely workflow

1. **List access patterns.** For each operation record key, fields, read/write ratio, expected cardinality, ordering need, atomicity need and acceptable staleness.
2. **Choose the smallest structure.** Prefer a native type whose commands match the access pattern; avoid serializing a whole object when only one field changes, and avoid many tiny keys when every read needs all fields.
3. **Design the key.** Include environment, tenant, entity and a schema version where upgrades may coexist. If Cluster is used, decide the hash tag and verify every multi-key command stays in one slot.
4. **Set lifetime.** Assign TTL per key class, add jitter where mass expiry is possible, and document what absence means (miss, expired, deleted, never written).
5. **Bound growth.** Define maximum members/fields/stream length and a trim or cleanup mechanism. Check `MEMORY USAGE`, `OBJECT ENCODING`, `STRLEN`, `HLEN`, `SCARD`, `ZCARD`, `XLEN` on representative fixtures.
6. **Validate.** Test expiry, overwrite, concurrent writers and Cluster routing on a disposable instance. Confirm that the chosen commands exist in the deployed version.
7. **Hand off.** Give `redis-caching` the invalidation keys, `redis-atomicity` the multi-command invariants, `redis-operations` the expected memory and cardinality, and `redis-security` the tenant key patterns.

## Failure modes and safety

- Big keys (millions of members, megabyte values) causing blocking, latency spikes, slow replication and expensive deletion.
- Hot keys concentrating traffic on one shard; a single popular leaderboard or counter can saturate a node.
- Missing or uniform TTLs causing permanent growth or synchronized expiry.
- Assuming TTL is exact on replicas or preserved across every failover/restore path without checking.
- Modeling one entity as many keys and then needing a cross-key atomic update that Cluster cannot serve.
- Cross-slot `MGET`, `SUNION`, transactions or Lua because hash tags were chosen after the fact.
- Storing unbounded JSON blobs and losing the ability to update a single field without read-modify-write races.
- Using `KEYS` to find keys by pattern; use `SCAN` with a bounded count, and prefer explicit indexes.
- Encoding a schema version only in application code, so old and new consumers silently misread values.
- Destructive cleanup (`DEL` on a broad pattern, `FLUSHDB`) without a scoped key inventory and approval.

## Evaluation cases

- Activation positive: "Model a multi-tenant cart with per-item quantity and a 30-day expiry" — expects tenant-scoped keys, hash versus per-item keys tradeoff, TTL policy, cardinality bound and Cluster hash-tag decision.
- Activation positive: "Our `feed:{userId}` sorted set has 2 million members" — expects big-key analysis, trimming/retention options, memory measurement and read-path impact.
- Activation negative: "Our cache hit ratio dropped after deploy" — belongs to `redis-caching`/`redis-operations`, not key modeling.
- Activation negative: "Write a Lua script to decrement stock and set expiry atomically" — belongs to `redis-atomicity`.
- Compatibility: a Redis version without field-level hash TTL or a managed service that blocks `OBJECT` — expects version/capability discovery and a fallback model.
- Failure/security: keys include only `userId` with no tenant prefix in a shared instance — expects a collision/tenant-isolation finding and a key-migration plan.
- Rubric: justifies type and key shape from access patterns, states TTL and growth bounds, addresses Cluster slotting, names measurement commands, and does not silently change cache policy or server configuration.

## Related first-party skills

- `redis` — family routing and role/durability context; load when the Redis role is not yet settled.
- `redis-caching` — invalidation and freshness policy once the key model exists.
- `redis-atomicity` — invariants that span fields or keys.
- `redis-operations` — memory, eviction and monitoring implications of the model.
- `redis-security` — tenant key isolation and ACL key patterns.
- `database` — normalization and source-of-truth decisions that the Redis model mirrors or denormalizes.
- `backend` — access patterns, request concurrency and idempotency.
- `testing` — fixtures for expiry, cardinality and Cluster routing.

Do not load all siblings. A pure key-design task needs the family plus this capability, and only the siblings whose constraints it touches.

## External recommendations

None. Redis data modeling is covered by official command and data-type documentation; no external skill is required or bundled.

## Reference topics

- `references/key-and-type-selection.md` — decision table from access pattern to type, cardinality bounds and encoding notes.
- `references/ttl-and-expiry.md` — absolute versus sliding expiry, jitter, replica behavior and absence semantics.
- `references/cluster-key-design.md` — hash tags, cross-slot failures and migration tactics.
- `references/sources.md` — command pages, data-type docs, versions and verification dates.

## Sources and discovery targets

- Redis data types and commands, <https://redis.io/docs/latest/> and <https://redis.io/docs/latest/commands/> — type semantics, complexity, TTL and Cluster constraints.
- Redis releases, <https://github.com/redis/redis/releases> — version availability for field TTL, stream and expiry behavior.
- Redis Cluster specification and client documentation — hash slots, redirection and multi-key rules.
- Managed-service documentation for the deployed provider — supported commands and memory reporting.

Verify version, release date and page path at authoring time; record what was actually opened.

## Legacy knowledge to preserve

None specific. The v1.2.0 baseline had no Redis skill; portable key-design and TTL advice may be extracted from general database guidance, but no runtime content is carried forward.

## Open questions

- How much provider-specific memory-accounting detail belongs here versus `redis-operations`.
- Whether to include a small, verifiable key-inventory script as an optional asset at implementation time.
