# Transactions, scripts and pipelines

## When to load this reference

Load when you have written the invariant and need to choose or implement the mechanism: a single command, `WATCH`/`MULTI`, Lua, a Redis Function or a pipeline. Also load when a transaction does not behave like a rollback, a script blocks the server, or `NOSCRIPT` appears after a restart or failover.

## What "atomic" means in Redis

- **Atomic** means no other command runs between the first and last effect. It does not mean undo on error; Redis has no rollback.
- **Isolated** means others see before or after, not the middle. It does not mean serializable isolation across stores.
- **Durable** is a separate property of AOF and replication. A lease is time-bounded exclusion, not guaranteed mutual exclusion.

## Decision table

| Situation | Mechanism | Reason |
|---|---|---|
| Increment, decrement, set-if-absent, add-if-absent | One command: `INCR`, `DECRBY`, `SET NX`, `HSETNX`, `ZADD NX`, `LPUSH` | Already atomic, no script cache, no blocking. |
| Compare a string and set/delete only if unchanged | `SET key value IFEQ expected` or `DELEX key IFEQ expected` (Redis 8.4+) | One round trip and no script; gate on version. |
| Read two keys, compute, write one or both | Lua or Function, all keys in one hash slot | The read and write must not interleave. |
| Conditional update with retry acceptable | `WATCH` + `MULTI`/`EXEC` | Optimistic; no server-side blocking. |
| Independent writes, only latency matters | Pipeline | Batches I/O; no atomicity or isolation. |
| Critical section across services | `SET NX PX` lease plus fencing | Best-effort; the resource must enforce the token. |
| Cross-store invariant | Database transaction/outbox | Redis cannot join another store's commit. |

## MULTI and EXEC

```text
MULTI
SET stock:42 10
DECRBY stock:42 2
EXEC
```

`EXEC` returns one reply per queued command, in order. `DISCARD` abandons the queue. The transaction is isolated, but it is not a rollback unit:

- **Queue-time error:** wrong arity, unknown command or an out-of-memory rejection. Redis aborts with `EXECABORT`; nothing executes.
- **Runtime error:** wrong type or command-specific failure. Redis returns an error element and continues executing the rest. Earlier writes remain.

For example, `SET a abc` then `LPOP a` inside one transaction returns `OK` and `WRONGTYPE`, but the `SET` is still applied. Design for compensation or validate types first; never tell callers the transaction rolled back. On AOF, Redis writes a transaction with a single `write(2)` where possible and detects a partial transaction at restart; `redis-check-aof --fix` removes the incomplete tail. That is crash consistency of the log, not application rollback.

## WATCH as compare-and-set

`WATCH` records versions for the connection. `EXEC` runs only if none of the watched keys changed. A change by another client, by expiry or by eviction aborts the transaction on Redis 6.0.9 and later; older versions did not treat expiry as a modification, so gate on version.

```text
WATCH stock:42
GET stock:42
MULTI
DECRBY stock:42 1
EXEC
```

If `EXEC` returns null (RESP2 null array, RESP3 null), retry from `WATCH`. Bound the loop: at most a few attempts, jitter between them, and a clear contended/error result. `WATCH` and `EXEC` must use the same connection; a pool checkout/checkin between them silently breaks the guarantee. `EXEC`, `UNWATCH` and connection close clear watches. In Redis Cluster, all watched and transaction keys must share a slot. A hot key makes retries expensive; redesign the key or use one server-side operation instead.

## Lua scripts

`EVAL` takes the script, the number of key arguments, then keys and arguments:

```text
EVAL "return redis.call('SET', KEYS[1], ARGV[1])" 1 cache:key value
```

A stock reservation script with an explicit error result:

```lua
-- KEYS[1] stock, KEYS[2] reservation
-- ARGV[1] quantity, ARGV[2] token, ARGV[3] ttl-ms
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local qty = tonumber(ARGV[1])
if not stock or not qty or qty <= 0 then
  return redis.error_reply('invalid stock or quantity')
end
if stock < qty then return -1 end
redis.call('DECRBY', KEYS[1], qty)
redis.call('SET', KEYS[2], ARGV[2], 'PX', ARGV[3])
return stock - qty
```

Rules:

- **Declare every key in `KEYS`.** Never build a key from `ARGV` or from a value read inside the script. Cluster routing and ACL key checks rely on declared keys.
- **Use `redis.call` for fail-fast and `redis.pcall` only where you handle the error table.** A script that ignores a failed call can return a misleading success.
- **Bound the work.** No `KEYS`, no unbounded `SCAN`, no large `SMEMBERS`/`LRANGE`, no nested loops over user-sized data. The script blocks the whole server.
- **Return explicit errors.** `redis.error_reply('message')` is clearer than a sentinel a caller may mistake for data.
- **Keep script bodies stable.** Load with `SCRIPT LOAD`, execute with `EVALSHA`, fall back to `EVAL` on `NOSCRIPT`. Generating a new body per request fills the cache with near-duplicates.

The Eval cache is volatile: restart, failover and `SCRIPT FLUSH` empty it, and `EVALSHA` then returns `NOSCRIPT`. In a pipeline, `NOSCRIPT` cannot be handled mid-batch; preload first or use `EVAL` in that batch.

## Redis Functions

Functions require Redis 7.0. A library is a named, persisted artifact:

```lua
#!lua name=inventory
local function reserve(keys, args)
  local stock = tonumber(redis.call('GET', keys[1]) or '0')
  local qty = tonumber(args[1])
  if stock < qty then return -1 end
  redis.call('DECRBY', keys[1], qty)
  redis.call('SET', keys[2], args[2], 'PX', args[3])
  return stock - qty
end
redis.register_function('reserve', reserve)
```

```bash
redis-cli -x FUNCTION LOAD REPLACE < inventory.lua
redis-cli FCALL reserve 2 stock:42 reservation:42 2 token 30000
```

- Functions are stored with the dataset, included in RDB/AOF and replicated, so they survive restart and failover. There is no `NOSCRIPT` fallback.
- A library is replaced as a whole; individual functions are not independently updated. `FUNCTION LIST`, `DUMP`, `RESTORE`, `STATS` and `KILL` manage libraries and execution.
- In Cluster, load a library on every master: `redis-cli --cluster-only-masters --cluster call <host:port> FUNCTION LOAD ...`. Replicas receive the library by replication; verify with `FUNCTION LIST` on each node. Preload ephemeral instances with `redis-cli --functions-rdb`.
- `FCALL` may write and must run on a master. `FCALL_RO` is read-only, requires the function to be registered with `no-writes`, and may run on a replica. Do not use `FCALL_RO` for a function that writes just because the call is on the read path.
- Functions and scripts are for invariants, not for entity mapping or query building. If the work is mapping objects, declaring indexes or composing queries, use `redis-om`; if it is a multi-key invariant the mapper cannot express, keep it here.

## Pipelines

A pipeline sends several commands before reading replies. It reduces round-trip and syscall overhead, but another client's commands can run between the pipelined commands; it is not a transaction and provides no rollback. Reply buffers grow with batch size, so send bounded batches and inspect every reply. Pipelining a `MULTI`/`EXEC` block is valid, but the transaction is still the atomic unit.

## Rate limiting and idempotency patterns

**Fixed window.** Keep the increment and TTL in one script so a crash cannot leave a permanent counter:

```lua
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return n
```

**Token bucket.** Store `tokens` and `last_refill` in a hash, refill from a server-provided time, and write back only if a token is available. Bound the bucket size and reject rather than queue.

**Idempotency claim.** `SET idem:{business-key} <token> NX PX <retention>` claims the work. On failure, read the stored outcome; if incomplete, do not run the effect twice. Complete with compare-and-set so an expired claim's new owner is not overwritten.

## Expiry interactions

- `SET` without `KEEPTTL` clears an existing TTL; `GETSET` also clears it. `RENAME` carries the TTL; `PERSIST` removes it; a non-positive `EXPIRE` deletes the key.
- Replicas do not expire independently; they receive the primary's `DEL`, and reads hide logically expired keys. A replica can still hold expired keys in memory.
- Inside a script, expiry is frozen for the script's duration, keeping its view consistent.

## Test matrix

| Test | Expected evidence |
|---|---|
| N parallel workers run the invariant | No lost update; final state matches the model. |
| Wrong type, pause past lease, primary failover | Explicit error and repairable write; old owner cannot commit; surviving effect recorded. |
| `SCRIPT FLUSH`, cross-slot, slow script | Reload fallback, `CROSSSLOT`, and blocking evidence recorded. |

## Sources

- Redis, *Transactions* (checked 2026-12-07): https://redis.io/docs/latest/develop/using-commands/transactions/
- Redis, *Scripting with Lua* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/eval-intro/
- Redis, *Redis functions* (checked 2026-12-07): https://redis.io/docs/latest/develop/programmability/functions-intro/
- Redis, *Redis pipelining* (checked 2026-12-07): https://redis.io/docs/latest/develop/using-commands/pipelining/
- Redis, *EVAL*, *FCALL*, *SET* and *DELEX* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/

Version note: `SET ... IFEQ`/`IFNE`/`IFDEQ`/`IFDNE` and `DELEX` are Redis 8.4+; Functions are 7.0+. The kill commands only stop work that has not written.
