# Key and type selection

## When to load this reference

Load when choosing a Redis type for an access pattern, estimating cardinality or memory, deciding between one key per entity and one key per field, or explaining why an encoding changed. TTL mechanics are in `ttl-and-expiry.md`; Cluster placement is in `cluster-key-design.md`.

## Start from the access pattern

Fill this row before selecting a type. If a cell is unknown, measure or ask; do not guess.

| Field | Example |
|---|---|
| Operation | "Read cart on every page; update one item quantity" |
| Key | `prod:t42:cart:u987:v1` |
| Fields / members | 0–50 item ids, quantity integer |
| Read/write ratio | 20:1 |
| Ordering | None; display order comes from the product service |
| Atomicity | One item update is independent; checkout reads all items |
| Cardinality | 50 items maximum per cart, 30-day retention |
| Staleness | 0 for the owner; a shared cart can tolerate seconds |
| Growth bound | 50 fields, 2 KB serialized per field maximum |

## Decision table

| Need | Type | Core commands | Watch |
|---|---|---|---|
| Single value, counter, flag, opaque blob | String | `SET`, `GET`, `INCR`, `SET NX`, `GETEX`, `GETDEL` | Whole-value overwrite; no field-level update |
| Object with fields read or written independently | Hash | `HSET`, `HGET`, `HDEL`, `HGETALL`, `HSCAN`, `HINCRBY` | Wide hashes block; field TTL needs 7.4+ |
| Unique membership and set algebra | Set | `SADD`, `SREM`, `SISMEMBER`, `SINTER`, `SUNION`, `SSCAN` | Unbounded growth; no per-member score |
| Ranking or score-ordered range | Sorted set | `ZADD`, `ZRANGE`, `ZRANGEBYSCORE`, `ZRANK`, `ZREM`, `ZPOPMIN` | Large sets cost memory; prune old members |
| Bounded FIFO/LIFO queue | List | `LPUSH`, `RPUSH`, `LPOP`, `BRPOP`, `LTRIM`, `LMOVE` | No acknowledgement or replay |
| Event log with consumer groups | Stream | `XADD`, `XREADGROUP`, `XACK`, `XPENDING`, `XAUTOCLAIM`, `XTRIM` | Pending entries and trimming policy |
| Dense bits or packed counters | Bitmap / bitfield | `SETBIT`, `GETBIT`, `BITCOUNT`, `BITFIELD`, `BITOP` | Sparse high indexes allocate the whole range |
| Approximate distinct count | HyperLogLog | `PFADD`, `PFCOUNT`, `PFMERGE` | Approximate; cannot enumerate members |
| Radius or box query | Geospatial | `GEOADD`, `GEOSEARCH`, `GEODIST` | Backed by a sorted set; members are points |
| Structured document with path access | JSON (if available) | `JSON.SET`, `JSON.GET`, `JSON.NUMINCRBY` | Module availability varies by distribution |

Choose the type whose native commands match the reads. A hash is usually better than a serialized JSON string when one field changes often. A sorted set is better than a hash plus application sorting when ranking is the primary read. A stream is better than a list when consumers need acknowledgement and replay.

## JSON documents versus hashes

| Need | Hash | JSON |
|---|---|---|
| Flat object, field-level reads and writes | Native `HGET`/`HSET`/`HINCRBY` | Possible, but more overhead |
| Nested objects or arrays | Not supported; flatten or serialize | Native nesting and paths |
| Update one field | `HSET` one field | `JSON.SET key $.path value` |
| Per-field lifetime | `HEXPIRE` family on 7.4+ | No per-path TTL; the key expires as a whole |
| Query by field value | Application-side, or a separate index | Path/JSONPath reads; the Query Engine can index JSON |

Use a hash when the object is flat and fields change independently. Use JSON when the document is nested, callers need path queries, or the Query Engine indexes JSON fields. Both are one key: a huge document of either type is still a big key, and neither gives you a per-element index for free.

## Time series, vector sets and probabilistic structures

- **Time series** (`TS.CREATE`, `TS.ADD`, `TS.RANGE`, `TS.CREATERULE`, `TS.ALTER`): numeric samples with labels, range aggregation and compaction rules. Use it for metrics, not arbitrary event payloads (use a stream). `RETENTION` trims samples but does not expire the key; key TTL and retention are separate controls.
- **Vector set** (`VADD`, `VSIM`): a standalone type for embedding similarity. The Query Engine's vector index is the alternative when vectors live inside hash or JSON documents and must combine with filters. Choose by whether the vector is the whole object or one field of a document.
- **Probabilistic structures** (Bloom and Cuckoo filters, count-min sketch, Top-K, t-digest): fixed-memory approximations for membership, frequency, ranking and quantiles. They cannot enumerate members, and a filter's false-positive rate rises as it fills past its configured capacity. Confirm the deployed distribution includes them before modeling around them.

## Key shape rules

1. **Namespace every key.** Use a consistent delimiter and include environment, tenant, entity, identifier and value version. Example: `prod:t42:order:o-9182:v3`.
2. **Use one key per aggregate, not per field.** Many tiny keys multiply overhead and make multi-key reads expensive; one huge key blocks. Split by access pattern, not by normalization dogma.
3. **Version serialized values.** A schema change can then roll out with dual reads instead of a flag-day flush.
4. **Keep user input out of key structure.** Hash or validate identifiers; never put raw email addresses, tokens or free text in a key.
5. **Document the delimiter.** Mixing `:`, `/` and `|` across services makes ACL patterns and `SCAN` cleanup unreliable.
6. **Do not encode state in the key name that must change.** A key named after a mutable status requires a rename/migration on every transition.

## Worked models

**Session.** `sess:{sessionId}` as a hash: `userId`, `createdAt`, `roles`, `csrfSecret`. TTL is the session idle timeout; refresh it on write if the product uses sliding sessions. Do not put the raw session token in the key if logs or backups may expose it; store a hash of the token or a random opaque id.

**Cart.** `prod:{tenant}:cart:{userId}:v1` as a hash of `itemId -> quantity`. TTL 30 days. Bound the field count and reject writes beyond it. If checkout must read item details, fetch those from the product service rather than duplicating mutable product data in the cart.

**Rate limit.** `rl:{scope}:{subject}:{windowStart}` as a string counter with an expiry equal to the window. `INCR` then set the expiry on first increment, preferably atomically (see `redis-atomicity`). A sorted set of timestamps supports a true sliding window but costs one member per request; bound the window and prune.

**Leaderboard.** `lb:{board}:{period}` as a sorted set of `member -> score`. Read with `ZREVRANGE`/`ZREVRANGE ... WITHSCORES`; update with `ZINCRBY`. Prune with `ZREMRANGEBYRANK` if only the top N is retained. A board with millions of members is a big key; measure memory and range cost before launch.

**Feed.** `feed:{userId}` as a sorted set scored by timestamp, trimmed by rank or score. A two-million-member feed is a big key: define retention, trim on write, and page with `ZREVRANGEBYSCORE` rather than fetching the whole set. Consider fan-out-on-read if the write amplification is worse than the read cost.

**Job stream.** `jobs:{queue}:v1` as a stream. `XADD` with `MAXLEN ~` or `MINID` retention, a consumer group per worker pool, `XREADGROUP` with `BLOCK`, `XACK` after success and `XAUTOCLAIM` for crashed consumers. Bound pending entries and alert on growth; a stream is not a durable database without a retention and recovery design.

**Presence.** Prefer `presence:{userId}` with a short TTL and heartbeat over one giant set of online users. A set of millions of members is a big key and cannot expire individual members before 8.12; per-user keys expire naturally.

**Unique visitors.** `uv:{page}:{day}` as a HyperLogLog when an approximate count is acceptable and the exact set would be huge. Merge daily sketches with `PFMERGE` if a weekly count is needed.

## Cardinality and encoding

Redis uses compact encodings for small values and converts to a larger representation at configured thresholds. The conversion is one-way for an existing value and can increase memory sharply.

| Type | Compact encodings you may see | Larger encoding |
|---|---|---|
| String | `int`, `embstr` | `raw` |
| Hash | `listpack` | `hashtable` |
| Set | `intset`, `listpack` | `hashtable` |
| Sorted set | `listpack` | `skiplist` (or newer version-specific structures) |
| List | `listpack` / `quicklist` nodes | Quicklist with more/larger nodes |

```bash
redis-cli OBJECT ENCODING <key>
redis-cli MEMORY USAGE <key>
redis-cli CONFIG GET hash-max-listpack-entries hash-max-listpack-value \
  zset-max-listpack-entries zset-max-listpack-value \
  set-max-listpack-entries set-max-listpack-value \
  list-max-listpack-size
```

Thresholds are configuration, not universal constants; the deployed config and version decide. Measure with a fixture that matches production cardinality and value size.

## Anti-patterns

| Anti-pattern | Problem | Better |
|---|---|---|
| One key per user field (`user:1:name`, `user:1:email`) | Key overhead, cross-key reads, no atomic object read | One hash per user |
| One giant hash for the whole tenant | Big key, blocking `HGETALL`, hot shard | Key per entity or per bounded partition |
| JSON blob for a mutable counter | Read-modify-write lost updates | Hash field or string counter with `HINCRBY`/`INCR` |
| Unbounded list as an event log | Memory growth, no acknowledgement | Stream with retention and consumer group |
| `SMEMBERS` on a huge set | Blocks and allocates a large reply | `SSCAN` with a bounded count, or a different model |
| Sorted set with no pruning | Grows forever and costs memory | Trim by rank/score/time |
| Key includes free-form input | Injection, unbounded length, PII leakage | Validate and hash the identifier |
| Schema version only in code | Old and new values silently misread | Version the key or the value |

## Sources

- Redis documentation, "Redis data types" — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-07.
- Redis documentation, "Strings" — https://redis.io/docs/latest/develop/data-types/strings/ — accessed 2026-12-07.
- Redis documentation, "Hashes" — https://redis.io/docs/latest/develop/data-types/hashes/ — accessed 2026-12-07.
- Redis documentation, "Sets" — https://redis.io/docs/latest/develop/data-types/sets/ — accessed 2026-12-07.
- Redis documentation, "Sorted sets" — https://redis.io/docs/latest/develop/data-types/sorted-sets/ — accessed 2026-12-07.
- Redis documentation, "Streams" — https://redis.io/docs/latest/develop/data-types/streams/ — accessed 2026-12-07.
- Redis documentation, "OBJECT ENCODING" — https://redis.io/docs/latest/commands/object-encoding/ — accessed 2026-12-07.
- Redis documentation, "MEMORY USAGE" — https://redis.io/docs/latest/commands/memory-usage/ — accessed 2026-12-07.
