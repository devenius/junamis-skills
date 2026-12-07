# Cluster key design

## When to load this reference

Load when the deployment is Redis Cluster or may become Cluster, when a multi-key command returns `CROSSSLOT`, when choosing hash tags, or when changing a key shape that is already sharded. This reference owns slotting and key migration. Cluster operations, resharding procedure and failover belong to `redis-operations`.

## How a key maps to a slot

Cluster divides the keyspace into 16,384 hash slots:

```text
HASH_SLOT = CRC16(key) mod 16384
```

CRC16 is XMODEM (poly `0x1021`, init `0x0000`, no reflection, xorout `0x0000`). Each master owns a subset of slots; the client is redirected with `MOVED` (permanent) or `ASK` (during migration).

A **hash tag** changes the input to the CRC:

- If the key contains `{` and a later `}`, and there is at least one character between them, only that substring is hashed.
- The first valid `{...}` wins. `foo{bar}{zap}` hashes `bar`.
- `foo{}{bar}` hashes the whole key because the first `{}` is empty.
- `foo{{bar}}zap` hashes `{bar` because it takes the first `{` and the first `}` after it.
- A key starting with `{}` is hashed whole, which is useful for binary keys.

Examples:

| Key | Hashed part | Same slot as |
|---|---|---|
| `{user:1000}.cart` | `user:1000` | `{user:1000}.orders` |
| `{tenant:42}:product:9` | `tenant:42` | `{tenant:42}:product:10` |
| `user:1000:cart` | whole key | Nothing by construction |
| `foo{}{bar}` | whole key | Nothing by construction |

## Multi-key command matrix

| Command family | Same slot required? | Notes |
|---|---|---|
| `GET`, `SET`, `HGET`, `ZADD`, `XADD` | No | Single-key commands work anywhere |
| `MGET`, `MSET`, `DEL` with several keys | Yes | Split into per-key calls if slots differ |
| `SINTER`, `SUNION`, `SDIFF`, `SINTERSTORE` | Yes | All input and destination keys |
| `ZUNION`, `ZINTER`, `ZDIFF`, `ZRANGESTORE` | Yes | All input and destination keys |
| `RENAME`, `COPY`, `LMOVE`, `SMOVE` | Yes | Source and destination |
| `MULTI`/`EXEC`, Lua `EVAL`, Functions `FCALL` | Yes | Every key declared or touched |
| `SCAN` with `MATCH` | No | Scans the contacted node only; iterate all masters for a full keyspace view |
| `KEYS` | No | Still blocks the contacted node; do not use in production |

When slots differ, choose one: add a shared hash tag, split into independent single-key operations, or move the aggregation to the application or a database query. Do not assume a client library will silently split a transaction; many will error.

## Choosing the hash tag

Tag around the invariant that must be atomic, not around the entity hierarchy by default.

| Model | Tag | Why |
|---|---|---|
| User cart and checkout lock | `{user:<id>}` | Cart and lock change together |
| Tenant configuration and feature flags | `{tenant:<id>}` | A tenant update may touch several keys atomically |
| Session and CSRF token | `{session:<id>}` | Read and rotate together |
| Order and its line items | `{order:<id>}` | One order is the atomic aggregate |
| Global leaderboard | no tag, or `{board:<id>}` if multiple keys | Ranking is one key; a tag only groups related keys |
| Time-series buckets | `{series:<id>}:<bucket>` | Bucket and metadata can move together |

Do not tag every key with the same constant (`{app}:...`): that puts the whole dataset in one slot and defeats sharding. Do not tag by tenant when one tenant is much larger than the rest: it creates a hot slot. For a very large tenant, partition within the tenant by aggregate id and accept that cross-partition operations are not atomic.

## Design process

1. **List the invariants.** Which keys must be read or written together in one command, transaction or script?
2. **Pick the smallest common tag.** The aggregate id is usually better than the tenant or the user.
3. **Check cardinality.** The tag determines the slot distribution; a low-cardinality tag creates hot slots.
4. **Verify every multi-key command.** Compute `CLUSTER KEYSLOT` for every key in the command, including destinations.
5. **Plan resharding.** Multi-key operations on a migrating slot can fail with `TRYAGAIN`; the client must retry with a bound.
6. **Write the migration before production data.** A tag change after the fact requires moving keys.

## Diagnostics

```bash
redis-cli CLUSTER KEYSLOT '{user:1000}.cart'
redis-cli CLUSTER KEYSLOT '{user:1000}.orders'
redis-cli CLUSTER INFO
redis-cli CLUSTER SHARDS
redis-cli CLUSTER NODES
redis-cli CLUSTER COUNTKEYSINSLOT <slot>
redis-cli CLUSTER GETKEYSINSLOT <slot> 10
redis-cli -c MGET '{user:1000}.cart' '{user:1000}.orders'
```

`CLUSTER KEYSLOT` is the fastest way to settle an argument. `CLUSTER COUNTKEYSINSLOT` and `GETKEYSINSLOT` inspect a slot during migration. `CLUSTER SHARDS` is the modern topology view; `CLUSTER SLOTS` is older and still useful for compatibility checks.

## Resharding behavior

During a live slot migration:

- Existing keys on the source are served by the source.
- A request for a missing key on the source is redirected to the destination with `ASK`; the client sends `ASKING` before the next command and does not update its slot map yet.
- After the slot moves, the client receives `MOVED` and refreshes its topology.
- Multi-key operations on keys split between source and destination can return `TRYAGAIN`; retry after a short bounded delay.
- Big keys make `MIGRATE` slow and can block both ends; avoid resharding a slot with a multi-megabyte key at peak.

A correct Cluster client handles `MOVED`, `ASK`, `TRYAGAIN`, topology refresh and reconnect. A client that only retries `MOVED` will fail during active migration.

## Migrating a key model

A hash-tag or key-shape change cannot be done by `RENAME` across slots. Use a versioned migration:

1. **Inventory.** `SCAN` the old pattern on every master; record counts, sizes and TTLs.
2. **Dual-write.** Write both old and new keys, with the new key carrying the new tag/version. Keep the old key readable.
3. **Read fallback.** Read the new key; on miss, read the old key and populate the new one. Bound the fallback window.
4. **Backfill.** Copy remaining old keys in bounded batches with `SCAN` + `RESTORE`/writes, not `KEYS`.
5. **Switch reads.** Move read traffic to the new model and monitor misses.
6. **Stop dual-write.** Keep the old keys for a rollback window, then delete them in scoped batches.
7. **Verify.** Check slot distribution, cardinality, TTLs and that every multi-key command is same-slot.

For a pure tag change, a temporary dual-tag key (`{old}:...` and `{new}:...`) is often simpler than an in-place move. Do not delete the old keys until the new model has survived a full deploy and rollback window.

## Cluster limitations to design around

- Only database 0 is available; `SELECT` is not allowed.
- Cross-slot transactions and Lua/Functions are rejected; a transaction cannot span shards.
- `SCAN` is per node; a full inventory must iterate every master.
- Pub/Sub is global but sharded Pub/Sub (`SSUBSCRIBE`) is slot-aware; check client support.
- Replication is asynchronous; a failover can lose recent writes even with same-slot design.
- Client-side multi-key helpers may hide or reject cross-slot operations; verify the actual behavior.

## Sources

- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "CLUSTER KEYSLOT" — https://redis.io/docs/latest/commands/cluster-keyslot/ — accessed 2026-12-07.
- Redis documentation, "CLUSTER SHARDS" — https://redis.io/docs/latest/commands/cluster-shards/ — accessed 2026-12-07.
- Redis documentation, "CLUSTER GETKEYSINSLOT" — https://redis.io/docs/latest/commands/cluster-getkeysinslot/ — accessed 2026-12-07.
- Redis documentation, "MIGRATE" — https://redis.io/docs/latest/commands/migrate/ — accessed 2026-12-07.
- Redis documentation, "SCAN" — https://redis.io/docs/latest/commands/scan/ — accessed 2026-12-07.
