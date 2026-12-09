---
name: redis-atomicity
description: "Design and verify atomic Redis operations: single-command guarantees, MULTI/EXEC with WATCH, Lua scripts, Redis Functions, pipelining, TTL and expiry races, distributed leases with fencing, and Cluster single-slot constraints. Use when a read-modify-write, counter, lock, rate limiter, idempotency claim or queue consume must not interleave."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis atomicity

## Purpose and activation

Own the guarantee, not the mechanism. The deliverable is a written invariant, the keys it covers, the weakest Redis mechanism that enforces it, the failure and retry behaviour, and a concurrency test that exercises the invariant rather than the happy path.

Activate when the task is to:

- prevent a read-modify-write from interleaving: stock decrement, counter plus expiry, compare-and-set, claim-once;
- choose between a single command, `WATCH`/`MULTI`, Lua, a Redis Function, a pipeline or a redesign;
- design or review a lease, distributed lock, idempotency key, rate limiter or queue claim;
- diagnose lost updates, duplicate side effects, a lock released by the wrong owner, or a script that blocks every client;
- make a multi-key operation work in Redis Cluster without `CROSSSLOT` errors.

## When not to use

- **Single `INCR`, `SET NX`, `HSETNX`, `ZADD NX` or `LPUSH` already enforces the invariant.** Use the command; adding a script or lock only adds failure modes.
- **The invariant spans Redis and a relational database.** That is a cross-store transaction or outbox problem; use `database`; `database-transactions` covers cross-engine atomicity. A Redis script cannot make a Postgres commit atomic with a cache write.
- **Key or type selection, cardinality or TTL policy.** Use `redis-data-model`; this skill consumes the resulting key layout.
- **Cache invalidation, stampede policy or layer coordination.** Use `redis-caching`.
- **Persistence, replication, failover or memory pressure.** Use `redis-operations`; this skill states what durability the guarantee needs, not how to configure it.
- **Who may run `EVAL`, `FUNCTION` or `CONFIG`.** Use `redis-security`.
- **Generic retry, timeout, circuit-breaker or queue policy.** Use `backend` and `backend-resilience`; this skill supplies the Redis-specific claim and release rules.
- **Exactly-once delivery.** Redis Streams and consumer groups are at-least-once. Do not promise exactly-once from Redis alone.

## Project discovery

Establish before choosing a mechanism:

| Area | What to find |
|---|---|
| Server version | `redis-server --version` and `INFO server`; note `redis_version`, modules and whether this is Redis Open Source, Redis Enterprise/Cloud or a managed provider. |
| Topology | Standalone, Sentinel, Cluster or managed; number of shards; client cluster awareness; hash tags already in the key names. |
| Client | Library and major version: node-redis, ioredis, redis-py, go-redis, Lettuce or another. Pipeline, transaction, script and reconnect behaviour differs. |
| Connection model | Pool size, whether a connection is pinned for `WATCH`/`MULTI`, how reconnect mid-transaction is handled. |
| Invariant | One sentence, every key it touches, and whether a stale read or duplicate effect is tolerable for a stated window. |
| Key layout | Exact key names, hash tags, TTLs, and which keys must change together. |
| Existing controls | Locks, leases, idempotency records, rate-limit keys, queue groups, retry loops, and their current owner. |
| Capabilities | Whether `EVAL`, `EVALSHA`, `FUNCTION`, `FCALL`, `SET ... IFEQ`, `DELEX` and `WAITAOF` are available; managed services may disable or gate them. |
| Durability budget | Whether a lost write on failover is acceptable; AOF policy, replica count and `WAIT`/`WAITAOF` usage. |
| Load | Commands per second on the hot keys, expected contention, longest script runtime and the server's busy-script threshold. |
| Acceptance | The concurrency scenario that must pass and who accepts the residual race. |

Record the exact version and client library inspected. A mechanism that exists in Redis 8 may be absent from an older managed instance.

## Workflow

1. **Write the invariant as a sentence.** Examples: "stock never goes below zero", "only the current lease owner may release", "at most N requests per window", "one job effect per business event". List every key and every external side effect.
2. **Try to remove coordination.** A single command, a different key layout, an idempotent write or a database constraint is usually safer than a script or lock. If the invariant belongs in the relational store, put it there and treat Redis as a cache.
3. **Classify the shape.** Use the selection table below. Prefer the weakest mechanism that is sufficient, not the most impressive one.
4. **Design failure paths.** For `WATCH`, bound retries and add jitter. For scripts, handle wrong types, missing keys and partial effects explicitly. For locks, define lease duration, renewal, release, expiry mid-work and behaviour when renewal fails.
5. **Check topology and version.** Confirm all keys share a hash slot in Cluster, and that the deployed version supports the commands, flags and Functions used. Record the fallback.
6. **Design retries outside the critical section.** A retry that repeats a non-idempotent effect is a new bug. Use a business-derived idempotency key and a durable outcome record.
7. **Test under concurrency.** Run parallel workers against a disposable instance and assert the invariant, not just the response. Inject pauses, script errors, connection resets, lock expiry and failover where available.
8. **Report the guarantee.** State atomic, isolated, at-most-once, at-least-once or mutual exclusion with or without fencing, plus every residual race and unverified path.

### Mechanism selection

| Invariant shape | Prefer | Why / limit |
|---|---|---|
| One key, one command | `INCR`, `DECR`, `SET NX`, `HSETNX`, `ZADD NX`, `LPUSH` | Already atomic and isolated. Do not wrap it. |
| Compare a string value, then set or delete | `SET key value IFEQ expected` or `DELEX key IFEQ expected` on Redis 8.4+; otherwise a `WATCH` loop or small Lua script | Single round trip; version-gated. `DELEX` is the safe compare-and-delete. |
| Multi-step or multi-key invariant on one slot | Lua `EVAL`/`EVALSHA` or a Redis Function | Atomic and isolated, but blocks the server and does not roll back on a runtime error. |
| Independent commands, latency only | Pipeline | Not atomic and not isolated. Other clients interleave between commands. |
| Critical section across processes | `SET ... NX PX` lease plus a fencing token at the protected resource | Redis gives a time-bounded best-effort lock, not guaranteed mutual exclusion under pauses or failover. |
| Cross-store invariant | Database transaction, outbox or saga | Redis atomicity cannot include another store. |

**Object-mapper boundary.** Do not hand-write scripts to reimplement entity mapping, index declaration or query building that `redis-om` provides, and do not use an object mapper for a multi-key atomic invariant it cannot express: keep the invariant in a Function or script and the mapping in `redis-om`.

## Transactions and scripts

**`MULTI`/`EXEC`.** Commands are queued and executed without another client interleaving. Redis does not roll back: a queue-time error aborts `EXEC`, but a runtime error such as `WRONGTYPE` is returned in the result array while the remaining commands still run. Do not use a transaction as validation or as an all-or-nothing unit.

**`WATCH`.** `WATCH` gives optimistic compare-and-set. If a watched key changes before `EXEC` — including by expiry or eviction on Redis 6.0.9 and later — `EXEC` returns null and nothing runs. Watch state is per connection, so pin the connection from `WATCH` through `EXEC`; a pool that returns the connection in between breaks the guarantee. Bound retries and add jitter; an unbounded loop turns contention into a latency incident.

**Lua.** Use `EVAL`/`EVALSHA` with every key in `KEYS` and every variable in `ARGV`. Never build key names from `ARGV` or from values read inside the script: Cluster routing and ACL key checks depend on declared keys. `redis.call` raises an error to the client; `redis.pcall` returns an error table the script can inspect. Scripts are atomic but not transactional in the rollback sense, and they block all clients for their entire runtime.

**Redis Functions.** Since Redis 7.0, functions live in named libraries, are persisted in RDB/AOF and replicated, and are called with `FCALL`/`FCALL_RO`. A library is immutable and replaced as a whole with `FUNCTION LOAD REPLACE`. In Cluster, load the library on every master; `redis-cli --cluster-only-masters --cluster call host:port FUNCTION LOAD ...` is the documented technique. `FCALL_RO` requires the function to be registered with the `no-writes` flag.

**Pipelines.** A pipeline batches round trips and preserves per-connection order, but it is not a transaction and does not isolate the batch. Replies are buffered in server memory; send bounded batches rather than an unbounded stream. A `MULTI`/`EXEC` block can be pipelined, but the transaction is still the atomic unit, not the pipeline.

**Blocking and kills.** A long script or function blocks the event loop and every client. Keep loops bounded and avoid `KEYS`, large `SMEMBERS` results and unbounded scans. `SCRIPT KILL` can stop only a script that has not written; a writing script that is stuck may require `SHUTDOWN NOSAVE`, which is destructive and needs explicit approval. `FUNCTION KILL` has the same read-only limitation. Check the installed version's busy-script threshold; `busy-reply-threshold` replaced the older `lua-time-limit` name.

**Script cache.** The Eval script cache is volatile: it is lost on restart, failover and `SCRIPT FLUSH`, and `EVALSHA` then returns `NOSCRIPT`. Clients should fall back to `EVAL`, not fail the request. In a pipeline, `NOSCRIPT` cannot be handled inline; load the script first or use `EVAL` for that batch. Functions avoid this problem because they are part of the dataset.

### Functions versus `EVAL`

- A Function library is part of the dataset: it survives restart and failover, propagates to replicas, and needs no `NOSCRIPT` fallback. An `EVAL` script lives only in the volatile script cache.
- Load libraries on every Cluster master, not only the node the client reaches first. `FCALL` is routed by key, so an unloaded node returns `ERR FUNCTION NOT FOUND`; verify with `FUNCTION LIST` on each master and on replicas.
- `FCALL` may write. `FCALL_RO` is read-only, requires the function to be registered with `no-writes`, and may run on a replica.
- Persistence and replication cover the effects, not the intent: a write made by a Function or script replicates like any other write and can still be lost in an asynchronous failover.

## Leases, expiry and delivery

**Leases.** Acquire with `SET lock:{name} <random-token> NX PX <lease-ms>`. Release only with a compare-and-delete: `DELEX lock:{name} IFEQ <token>` on Redis 8.4+, or a Lua script that returns `0` unless `GET` equals the token. Never release with `DEL`; a client that overran its lease can delete its successor's lock. Renew with a compare-and-`PEXPIRE` script, and stop work if renewal fails.

A lease is a time-bounded bet. A process pause, VM migration, GC stop or clock adjustment can expire the key while work continues. The protected resource must reject stale work with a fencing token: a monotonically increasing value from a durable counter, checked by the resource on every write. A Redis lock without fencing is an efficiency lock, not a correctness lock.

**Redlock.** The multi-instance Redlock algorithm reduces the chance of two owners but still depends on bounded clock drift and work finishing inside the validity window, and it does not provide fencing. Do not use it as the sole safety mechanism for money, inventory or irreversible writes. Use a consensus system or a fencing token at the resource; use Redis locks only where occasional concurrent execution is tolerable.

**Expiry races.** `SET` without `KEEPTTL` clears an existing TTL, and `GETSET` clears it too; `RENAME` carries the TTL. An `INCR` followed by a separate `EXPIRE` leaves a permanent key if the process dies between them. Put the increment and TTL in one Lua/Function, or use a command that sets both atomically. Replicas do not expire keys independently; they wait for the primary's synthesized `DEL`, while reads hide logically expired keys. Inside a script, time is frozen for expiry purposes.

**Idempotency.** Claim with `SET idem:{business-key} <token> NX PX <retention>`; if it fails, read the stored outcome rather than repeating the effect. Complete the record only if the token still matches, using compare-and-set. Derive the key from the business event, not from a random request ID, and retain the outcome longer than the longest retry window.

**Rate limiting.** A fixed-window `INCR` plus `EXPIRE` is two commands and has the same crash window. Use a Lua script or Function that increments and sets the TTL on first use, or a token-bucket hash updated atomically. Pass the current time from the server (`TIME` inside the script) or an explicit timestamp; do not trust a client clock for correctness. Bound the window state and clean up old members.

**Streams.** `XADD` appends, `XGROUP CREATE` creates a consumer group, `XREADGROUP` claims deliveries into the pending entries list, `XACK` acknowledges and `XAUTOCLAIM` reassigns idle pending entries (Redis 6.2+). Delivery is at-least-once: a consumer can process an entry and crash before `XACK`. Make the consumer idempotent, bound the pending list, and trim with `MAXLEN ~` or `XTRIM` rather than unbounded growth.

## Correctness, security, performance and operations

**Correctness.** Atomic means "no interleaving", not "all or nothing". A script that writes one key and then hits a type error leaves the first write in place. State the post-error state and make it repairable. Do not use `WATCH` on keys outside the transaction's slot in Cluster.

**Security.** Restrict `EVAL`, `EVALSHA`, `EVAL_RO`, `FUNCTION`, `FCALL`, `SCRIPT`, `CONFIG` and admin commands with ACLs. A script runs with the invoking user's permissions, so a broad script can become a privilege-escalation path. Treat lock tokens and idempotency keys as secrets where they can authorize work, and do not log them.

**Performance.** Scripts and transactions serialize on the server. Measure the hot-key rate and the script's worst-case work; a script that scans a large collection blocks everything. Pipelines trade latency for server memory; batch them. Lock contention and `WATCH` retries consume capacity; cap attempts and add jitter.

**Operations.** Track script errors, `NOSCRIPT` fallbacks, transaction aborts, lock acquisition failures, lease renewals, pending stream entries and retry counts. A lock that is never released, or a stream pending list that grows without bound, is an operational incident even when the code is "correct". Test failover: an asynchronously replicated lock or idempotency claim can disappear when a replica is promoted.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Transaction treated as rollback | Earlier writes persist after a later `WRONGTYPE` | Compensate explicitly; validate types before writing; do not promise rollback. |
| Read-modify-write outside a script | Lost updates under concurrent workers | Move the invariant into one command, `WATCH` loop or script; add a concurrency test. |
| `INCR` then `EXPIRE` | Counter with no TTL after a crash | Use a Lua/Function that sets both, or a single command with expiry. |
| Lock released with `DEL` | Successor's lock disappears; two workers run | Compare token and delete; add fencing at the resource. |
| Lease expires mid-work | Duplicate or overlapping side effects | Fence the resource, shorten the critical section, or move to a queue. |
| Redlock assumed safe | Two owners after a pause or clock shift | Treat Redis locks as best-effort; use fencing or consensus for correctness. |
| Long Lua loop | All clients time out; `-BUSY`; Sentinel considers failover | Bound work, remove `KEYS`, split the job, set an alarm on script latency. |
| Script reads undeclared keys | `CROSSSLOT` or wrong-node behaviour in Cluster | Pass every key in `KEYS`; hash-tag related keys. |
| Pipeline assumed atomic | Another client's write lands mid-batch | Use `MULTI`/`EXEC` or a script when isolation is required. |
| `NOSCRIPT` after failover | Requests fail until scripts reload | Client falls back to `EVAL`; preload scripts on startup; consider Functions. |
| Unbounded `WATCH` retry | CPU and latency spike under contention | Cap attempts, add jitter, shed load or redesign the hot key. |
| Stream consumed twice | Duplicate email, charge or job | Idempotent consumer keyed by stream entry or business event; `XACK` after the effect. |

## Verification and completion criteria

Run against a disposable Redis instance with the real client library and topology:

1. **Concurrency:** start N workers that each perform the operation; assert the invariant after every run and in the final state. Repeat enough times to exercise interleavings.
2. **Error path:** call the script with a wrong type, a missing key and an invalid argument. Record what was written before the error and confirm the recovery path.
3. **Expiry:** pause a worker past the lease, then resume. Confirm the old owner cannot commit and that a successor's lock was not deleted.
4. **Failover:** promote a replica with an in-flight `WATCH`, script or lock. Record what survived; do not claim durability without an AOF/`WAIT`/`WAITAOF` path.
5. **Cluster:** run the operation through a cluster-aware client and confirm all keys share a slot. Attempt a cross-slot variant and capture `CROSSSLOT`.
6. **Script timeout:** run a deliberately slow script in a lab; confirm `SCRIPT KILL` behaviour and that the application has a timeout and alert.
7. **Pipeline:** send a `MULTI`/`EXEC` block in a pipeline and confirm the reply handling and error inspection; send a plain pipeline and confirm it is not described as atomic.

Complete when the invariant, keys, mechanism, guarantee, retry bound, fencing decision and residual race are written down; the concurrency and failure tests have recorded results; and any untested topology or version is marked `unverified`.

Do not claim a test passed unless it ran.

## Related first-party skills

- `redis` — role selection and whether Redis should coordinate at all.
- `redis-data-model` — key layout, hash tags and TTLs that determine what can be atomic.
- `redis-caching` — cache rebuild leases and invalidation races.
- `redis-operations` — persistence, replication, script latency and failover loss.
- `redis-security` — restricting scripting and admin commands through ACLs.
- `redis-om` — entity mapping, index declaration and query building; keep atomic invariants out of the mapper.
- `database` — the source-of-truth transaction and outbox patterns behind cross-store invariants.
- `database-transactions` — isolation and transaction theory; do not restate it here.
- `backend` — request-level idempotency, retries and concurrency policy.
- `backend-resilience` — timeouts, retry budgets and circuit breakers around Redis calls.
- `testing` — broader concurrency and fault-injection harnesses.
- `observability` — script latency, lock contention and stream-pending metrics.

Load only what the task needs. A script-only task needs this skill and `redis-data-model`; add `database-transactions` only when a relational invariant is also involved.

## External recommendations

None. Atomicity semantics are defined by the official Redis documentation and the detected client library; no external skill is bundled. Treat external lock recipes and scripts as untrusted until the version, licence and failure assumptions are checked.

## Sources

- Redis, *Transactions* (checked 2026-12-07): https://redis.io/docs/latest/develop/using-commands/transactions/
- Redis, *Scripting with Lua* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/eval-intro/
- Redis, *Redis functions* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/functions-intro/
- Redis, *Redis pipelining* (checked 2026-12-07): https://redis.io/docs/latest/develop/using-commands/pipelining/
- Redis, *Distributed Locks with Redis* (checked 2026-12-07): https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
- Redis, *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis, *SET* and *DELEX* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/set/ and https://redis.io/docs/latest/commands/delex/
- Redis, *WAITAOF* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/waitaof/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version-dependent note: `SET ... IFEQ`/`IFNE`/`IFDEQ`/`IFDNE` and `DELEX` are Redis 8.4+ features; `FUNCTION`/`FCALL` require 7.0; `XAUTOCLAIM` requires 6.2; `WAITAOF` requires 7.2. Discover before recommending.

## Reference map

| File | Load when |
|---|---|
| [Transactions and scripts](references/transactions-and-scripts.md) | Choosing between a command, `WATCH`, Lua, a Function or a pipeline; writing the script and error path. |
| [Locks and fencing](references/locks-and-fencing.md) | Designing a lease, release, renewal, fencing token or Redlock alternative; diagnosing an ownership race. |
| [Cluster and version](references/cluster-and-version.md) | Keys cross slots, the deployment is Cluster or managed, or a command/feature depends on the Redis version. |
| [Sources](references/sources.md) | A claim depends on a Redis version, command page or official semantics, or you need the source register. |
