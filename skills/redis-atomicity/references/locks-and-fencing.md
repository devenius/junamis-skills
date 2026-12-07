# Locks and fencing

## When to load this reference

Load when the task is to design, review or debug a Redis lease: leader election, a singleton worker, a cache rebuild lock, an inventory reservation or a job claim. Also load when a lock was released by the wrong owner, a lease expired mid-work, or someone proposes Redlock for a correctness-critical write.

## First decide whether a lock is needed

A Redis lock is a time-bounded, best-effort exclusion. Use one only when all of these hold:

- the critical section is short and its duration is bounded;
- occasional concurrent execution is tolerable, or the protected resource independently rejects stale work;
- the work can be made idempotent or fenced;
- the lock is an efficiency measure, not the only thing preventing a double charge, double shipment or lost update.

Prefer one of these instead:

| Need | Better mechanism |
|---|---|
| One counter or one key | `INCR`, `DECRBY`, `SET NX`, `HSETNX`, a Lua script |
| Work distribution across workers | Streams consumer group or a queue with visibility timeout and idempotent consumers |
| One run per schedule | Database advisory lock, leader election with fencing, or a unique constraint |
| Correctness-critical mutual exclusion | A consensus system (etcd, ZooKeeper) or a fencing token checked by the resource |
| Long-running job | Queue plus lease/heartbeat plus idempotent effect, not a Redis lock held for minutes |

## Acquire

```text
SET lock:invoice:42 6f1c2a8e4b7d4c1e9a0f3b5d7c2e8a41 NX PX 30000
```

- `NX` makes acquisition conditional; `PX` bounds the lease. `EX` is acceptable but `PX` is easier to tune.
- The value must be a unique, unpredictable token from a cryptographic random source, not a constant, hostname or timestamp. The token identifies the owner for release and renewal.
- `NX` without a TTL can deadlock forever if the owner dies. Always set a lease.
- A `SET` that returns `OK` means acquired; null means not acquired. Do not treat a connection error as "not acquired" without checking whether the write landed; that is an ambiguous write.

## Release only your own lock

Never use `DEL`. A client that paused past its lease can wake up and delete the lock now held by a successor.

Redis 8.4 and later:

```text
DELEX lock:invoice:42 IFEQ 6f1c2a8e4b7d4c1e9a0f3b5d7c2e8a41
```

Earlier versions use a Lua compare-and-delete:

```lua
-- KEYS[1] lock key, ARGV[1] owner token
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
```

The script is atomic, so no successor can acquire between the comparison and delete. Return `0` when ownership was lost and log it; the critical section overran its lease.

## Renew with the same comparison

```lua
-- KEYS[1] lock key, ARGV[1] owner token, ARGV[2] new ttl ms
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('PEXPIRE', KEYS[1], ARGV[2])
end
return 0
```

- Renew at one third to one half of the lease, not at the last moment.
- Bound renewals; an indefinitely renewed lock can be held forever by a stuck process.
- If renewal fails, stop work at the next safe point, do not write further, and let the effect be retried idempotently.
- Renewal does not protect against a process that is paused after the renewal check but before the protected write. Only fencing does.

## Fencing tokens

A fencing token is a monotonically increasing number issued with each successful acquisition and sent with every write to the protected resource. The resource remembers the highest token it has seen and rejects anything lower or equal.

```text
acquire lock -> token 41
write to database with fencing_token = 41
resource: UPDATE ... WHERE last_token < 41; then set last_token = 41
```

The token must come from a durable, monotonic source: a database sequence, a consensus revision, or a dedicated counter with real durability. A Redis `INCR` is not a safe fencing source across failover because an asynchronously replicated increment can be lost or reset. The lock and the token are separate concerns: Redis can hand out the lease, but the resource must enforce the token.

If the protected resource cannot check a fencing token, the lock cannot provide correctness under pauses and failover. Say so in the report; do not call it mutual exclusion.

## Why the lease can fail

Classic ownership race: A acquires a 30 s lease, pauses for 35 s, B acquires after expiry, then A resumes and writes. Without fencing both have written; with fencing A's token is stale and the resource rejects it.

A second race exists at storage. Replication is asynchronous, so a primary can acknowledge `SET NX` and fail before the replica receives it; the promoted replica has no lock and another client acquires it. `WAIT` narrows the window but does not create consensus. `WAITAOF` can wait for AOF fsync locally and on replicas, but failover can still select a replica that missed the write. Only fencing protects the resource after the fact.

## Redlock

The Redlock algorithm acquires the same key with the same token on N independent masters, requires a majority within a validity window, and treats the lock as valid only for the remaining time after subtracting acquisition elapsed time and clock drift. It improves availability compared with one instance and is documented by Redis.

Caveats:

- It assumes bounded clock drift and that work finishes inside the validity window.
- A process pause after the majority acquisition but before the write still permits a second owner.
- It does not provide fencing. The Redis documentation recommends fencing tokens and notes that Redis TTL expiry is not based on a monotonic clock.
- A restart without persistence can lose a lock; delayed restart and `appendfsync always` reduce but do not eliminate the problem.
- The published critique by Martin Kleppmann and the Redis author's response are both relevant; do not present Redlock as proof of mutual exclusion.

Use Redlock only where the workload tolerates rare concurrent execution. For money, inventory, uniqueness or irreversible state, use a consensus-backed lease or a fencing token.

## Lease sizing

| Parameter | Basis |
|---|---|
| Lease duration | Measured p99 critical-section time plus network and scheduling margin, not an arbitrary 30 s. |
| Renewal interval | One third to one half of the lease; allow at least one retry before expiry. |
| Retry on acquisition | Bounded attempts with randomized delay; release partial acquisition immediately. |
| Release timeout | Short; a failed release leaves the key to expire, which is safe but delays the next owner. |
| Maximum hold | A hard cap after which the worker aborts even if renewal still succeeds. |

A lease shorter than the normal p99 creates duplicate work; one much longer than needed delays recovery after a crash.

## Key design and Cluster

- Use a dedicated namespace such as `lock:{resource}`; keep it out of cache and session patterns.
- In Cluster, the lock and any keys the critical section touches in one script or transaction must share a slot. Put the resource in a hash tag: `lock:{invoice:42}`.
- ACLs should allow only the lock key pattern and required commands; a lock user does not need `FLUSHALL`, `CONFIG` or `KEYS`.

## Alternatives to a lock

- **Idempotent write:** a unique constraint or compare-and-set at the resource removes the need to exclude.
- **Partitioned work:** shard by tenant or key so two workers never touch the same item.
- **Queue claim:** `XREADGROUP`/`XAUTOCLAIM` or `FOR UPDATE SKIP LOCKED` gives a visibility timeout and a durable pending record.
- **Optimistic concurrency:** `WATCH` or `SET ... IFEQ` for a short compare-and-set, with a bounded retry.

## Test checklist

| Test | Expected evidence |
|---|---|
| Two clients acquire concurrently | Exactly one gets `OK`; the other gets null. |
| Owner pauses past the lease, successor acquires | Old owner's release returns `0`; successor's lock remains. |
| Renewal after ownership loss | Renewal returns `0`; worker stops before the next write. |
| Primary fails after acquisition | Record whether the lock survived; verify fencing rejects the stale owner. |
| Release races with expiry | No successor lock is deleted; the script result is recorded. |
| Protected resource receives stale token | Write rejected; alert and no side effect. |

## Sources

- Redis, *Distributed Locks with Redis* (checked 2026-12-07): https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
- Redis, *SET* command reference, `NX`/`PX`/`IFEQ` options (checked 2026-12-07): https://redis.io/docs/latest/commands/set/
- Redis, *DELEX* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/delex/
- Redis, *WAIT* and *WAITAOF* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/wait/ and https://redis.io/docs/latest/commands/waitaof/
- Redis, *Replication* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: `DELEX` and `SET ... IFEQ` are Redis 8.4+; `WAITAOF` is 7.2+. Verify managed-service support.
