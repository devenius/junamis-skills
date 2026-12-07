---
id: redis-atomicity
status: planned
kind: capability
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination: transactions, Lua, functions, pipelines and lock caveats"
updated: 2026-12-07
---

# `redis-atomicity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own server-side atomicity and coordination: single-command guarantees, `MULTI`/`EXEC` with `WATCH`, Lua scripting, Redis Functions, pipelines, optimistic concurrency, and the narrow cases where a distributed lock is legitimate. This capability also owns the caveats: a transaction is not rollback, a pipeline is not a transaction, a lock without fencing is not mutual exclusion, and a long script blocks the server.

It does not own key/type selection (`redis-data-model`), cache invalidation policy (`redis-caching`), persistence and replication (`redis-operations`) or ACL/TLS (`redis-security`), though each constrains what is safe.

## Activation boundary

- Positive: a read-modify-write over one or more keys must not interleave (stock decrement, counter plus expiry, compare-and-set).
- Positive: implement or review a rate limiter, idempotency key, queue claim, leader election or distributed lock.
- Positive: decide between a Lua script, Redis Function, `WATCH` loop, pipeline or a redesign that avoids coordination.
- Negative: a single `INCR`, `SET NX` or `HSETNX` already provides the required atomicity — no script or lock is needed.
- Negative: the invariant spans Redis and Postgres — that is a database/outbox transaction design; Redis atomicity alone cannot solve it.
- Negative: performance tuning of a pipeline for latency only, with no correctness invariant, belongs to `redis-operations` or the client skill.

## Topics to author

- **Single-command atomicity:** which commands are atomic, how multi-key commands behave, and when that is sufficient.
- **`MULTI`/`EXEC`:** queuing, runtime errors, no rollback, `DISCARD`, and `WATCH` as optimistic compare-and-set with retry loops.
- **Lua:** `EVAL`/`EVALSHA`, declared `KEYS` and `ARGV`, atomic execution, blocking the event loop, deterministic-write constraints, error handling and script caching.
- **Redis Functions:** `FUNCTION LOAD`, `FCALL`, library lifecycle, version availability, replication/persistence of libraries and operational tradeoffs versus ad-hoc scripts.
- **Pipelines:** round-trip batching without atomicity or isolation; ordering; error inspection; interaction with transactions.
- **Cluster:** all keys in a script/transaction must hash to one slot; hash tags; cross-slot failures; why `WATCH` and multi-key scripts need redesign.
- **Distributed locks:** `SET key token NX PX`, compare-and-delete release, lease renewal, clock and pause hazards, fencing tokens, and why Redlock-style multi-node locks need a correctness argument.
- **Idempotency and rate limiting:** token buckets, sliding windows, `INCR`+`EXPIRE` races and the Lua/Functions pattern that fixes them.
- **Streams and queues:** `XADD`/`XREADGROUP`/`XACK`/`XAUTOCLAIM` claim semantics, at-least-once delivery and idempotent consumers.
- **Testing concurrency:** deterministic interleavings, fault injection, script timeouts and retry-storm behavior.

## Likely workflow

1. **State the invariant.** Write it as a sentence: "stock never goes below zero", "only the lease owner releases", "at most N requests per window". Identify every key it touches.
2. **Try to avoid coordination.** A single command, a different key layout or an idempotent operation is usually safer than a lock or script. Check whether the invariant can be enforced in the database instead.
3. **Pick the weakest sufficient mechanism.** Single command → `WATCH`/`MULTI` for optimistic compare-and-set → Lua/Function for a multi-step invariant on one slot. Use a lock only when the critical section genuinely cannot be expressed as a Redis operation.
4. **Design failure and retry.** For `WATCH`, bound retries with jitter. For scripts, handle wrong types and missing keys explicitly. For locks, define lease duration, renewal, release and behavior on expiry mid-work.
5. **Check Cluster and version.** Confirm all keys share a slot and the deployed Redis version supports Functions or the commands used. Record the fallback for older/managed deployments.
6. **Test under concurrency.** Run parallel workers against a disposable instance; assert the invariant, not just the happy path. Inject script errors, client pauses and lock expiry.
7. **Report.** Name the guarantee actually provided (atomic, isolated, at-most-once, at-least-once, mutual exclusion with/without fencing), plus residual races.

## Failure modes and safety

- Treating `MULTI`/`EXEC` as rollback: runtime type errors do not undo earlier commands.
- Read-modify-write outside a script or `WATCH`, losing updates under concurrency.
- `INCR` followed by a separate `EXPIRE`, leaving a key with no TTL if the process dies between commands.
- Long or unbounded Lua loops blocking the single-threaded server and every client.
- Scripts that read the clock, use randomness or write non-deterministically in ways that break replication assumptions.
- Using `KEYS` inside a script; use declared keys and pass arguments explicitly.
- Pipelines assumed to be atomic or isolated; another client's commands can interleave.
- Locks released with `DEL` instead of compare-and-delete, deleting a successor's lock.
- Critical work continuing after the lease expires, with no fencing token at the protected resource.
- Cluster scripts or transactions touching multiple slots; key design must change, not just the script.
- At-least-once stream delivery treated as exactly-once; consumers must be idempotent.
- Retry loops without bounds turning contention into a latency and CPU incident.
- Never run destructive or lock-breaking commands on production without approval and a scoped key inventory.

## Evaluation cases

- Activation positive: "Decrement inventory and set a reservation TTL only if stock remains" — expects a single Lua/Function over one slot, explicit key declaration, error paths and a concurrency test; rejects separate `GET`/`DECR`/`EXPIRE`.
- Activation positive: "Release a lock only if we still own it" — expects `SET NX PX` with a random token and compare-and-delete via script, plus lease/fencing discussion.
- Activation negative: "Batch 500 independent writes to reduce round trips" — a pipeline question; no lock or transaction needed, though atomicity caveats apply.
- Activation negative: "Keep the Redis cache and Postgres row consistent on write" — belongs to `database`/outbox design, not a Redis script.
- Compatibility: a managed Redis that disables `EVAL` or Functions, or an older version without `FCALL` — expects capability discovery and a `WATCH`/single-command fallback.
- Failure/security: "Use `DEL` to release the lock after 30 seconds" — expects the expiry/ownership race, a safe release pattern and a fencing recommendation.
- Rubric: states the exact guarantee, chooses the weakest sufficient mechanism, handles Cluster/version constraints, bounds retries and blocking, and tests the invariant under concurrency.

## Related first-party skills

- `redis` — role selection and whether Redis should coordinate at all.
- `redis-data-model` — key layout and hash tags that determine what can be atomic.
- `redis-caching` — cache rebuild leases and invalidation races.
- `redis-operations` — script latency, blocking, replication and monitoring.
- `redis-security` — restricting `EVAL`, `FUNCTION`, `CONFIG` and destructive commands through ACLs.
- `database-transactions` — the canonical home for cross-store and relational transaction semantics; do not restate isolation theory here.
- `backend` — idempotency, retries and request-level concurrency.
- `testing` — concurrency and fault-injection harnesses.
- `observability` — script latency, errors and lock contention metrics.

Do not load every sibling. A script-only task needs this capability and `redis-data-model` for key layout; add `database-transactions` only when a relational invariant is also involved.

## External recommendations

None. Atomicity semantics are defined by official Redis and client documentation; no external skill applies.

## Reference topics

- `references/transactions-and-scripts.md` — command atomicity, `WATCH`/`MULTI`, Lua, Functions and pipelines with decision criteria.
- `references/locks-and-fencing.md` — lease design, release protocol, expiry hazards, fencing tokens and Redlock caveats.
- `references/cluster-and-version.md` — single-slot rules, hash tags and version-gated features.
- `references/sources.md` — command pages, scripting docs, versions and verification dates.

## Sources and discovery targets

- Redis transactions and scripting documentation, <https://redis.io/docs/latest/> — `MULTI`/`EXEC`, `WATCH`, `EVAL`, Functions and Cluster constraints.
- Redis command reference, <https://redis.io/docs/latest/commands/> — `SET`, `EVAL`, `FCALL`, `XADD`/`XREADGROUP` and related semantics.
- Redis releases, <https://github.com/redis/redis/releases> — version availability and behavior changes.
- The client library's documentation — pipeline, script-loading and reconnect behavior.
- Distributed-lock literature such as the official Redlock analysis and fencing-token discussions; verify authorship and date.

Verify version, release date and page path at authoring time. Do not invent URLs or claim review.

## Legacy knowledge to preserve

None specific; no Redis content existed in v1.2.0. Preserve portable concurrency and idempotency guidance from `backend`/`software-engineering`, not runtime configuration.

## Open questions

- How deep to go on Redlock versus explicitly declining to endorse it.
- Whether to include reference implementations of token-bucket and lock-release scripts as reviewed assets at implementation time.
