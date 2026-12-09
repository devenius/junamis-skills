# TTL and expiry

## When to load this reference

Load when setting or reviewing key lifetimes, choosing absolute versus sliding expiry, debugging keys that disappear or never expire, adding jitter, or relying on expiry on replicas, during failover or across a restore. This reference owns key-level expiry semantics; per-field and per-member expiry are noted as version-gated extras.

## Command map

| Command | Effect | Notes |
|---|---|---|
| `EXPIRE key seconds` | Set relative TTL in seconds | Replaces an existing TTL; non-positive deletes the key |
| `PEXPIRE key milliseconds` | Relative TTL in milliseconds | Same semantics, finer unit |
| `EXPIREAT key unix-seconds` | Absolute expiry | Past time deletes the key |
| `PEXPIREAT key unix-milliseconds` | Absolute expiry | Past time deletes the key |
| `TTL key` / `PTTL key` | Remaining time | `-1` no expiry, `-2` key does not exist |
| `EXPIRETIME key` / `PEXPIRETIME key` | Absolute expiry timestamp | Same `-1`/`-2` convention |
| `PERSIST key` | Remove the TTL | Key becomes permanent |
| `SET key value EX seconds` | Set value and TTL atomically | `PX`, `EXAT`, `PXAT` variants |
| `SET key value KEEPTTL` | Overwrite value, keep TTL | Without it, `SET` clears the TTL |
| `GETEX key EX seconds` | Read and update TTL | `PERSIST` option clears it |
| `GETDEL key` | Read and delete | Removes value and TTL |

Since Redis 7.0, `EXPIRE` and friends accept `NX`, `XX`, `GT` and `LT`: set only when no TTL exists, a TTL exists, the new expiry is greater, or the new expiry is less. `GT`/`LT` treat a non-volatile key as infinite TTL.

## Semantics that surprise people

- **Overwrite clears the TTL.** `SET`, `GETSET` and `*STORE` commands replace the value and drop the expiry unless `KEEPTTL` is used.
- **Mutation keeps the TTL.** `INCR`, `LPUSH`, `HSET`, `HINCRBY` and similar in-place mutations leave the expiry untouched.
- **Rename carries the TTL.** `RENAME` moves the expiry to the new name; if it overwrites a key, the destination inherits the source's characteristics.
- **Non-positive expiry deletes.** `EXPIRE key 0` or an `EXPIREAT` in the past deletes the key and emits a `del` event, not an `expired` event.
- **TTL is not exact.** Expiry is passive on access plus active sampling. Since Redis 2.6 the expiry error is documented as 0–1 milliseconds, but sampling means an untouched key can persist in memory past its logical expiry until the active cycle reaches it.
- **A missing key is ambiguous.** `TTL` `-2` does not say whether the key expired, was evicted, was deleted or was never written.

## Absolute versus sliding

| Policy | Use when | Risk |
|---|---|---|
| Absolute (`EXPIREAT`) | A business deadline, token expiry, or a window that must not extend | A hot key can expire mid-workflow |
| Relative (`EXPIRE`) set once | A cache entry with a fixed freshness budget | Cannot express a deadline across restarts or replicas |
| Sliding (`EXPIRE` on every access) | An idle session or presence key | A continuously accessed key never expires; write amplification |
| Sliding with a hard cap | Session absolute lifetime plus idle timeout | Requires two timestamps or a separate cap key |
| No TTL | Durable state that must not disappear | Permanent growth; must be deliberate and monitored |

For sessions, store both `createdAt` and `lastSeenAt` in the value and enforce the absolute cap in the application even if Redis extends the TTL. Redis expiry is a cleanup mechanism, not an authorization clock.

## Jitter and mass expiry

If thousands of keys are written with the same TTL, they expire in the same window and the origin or Redis sees a spike. Add bounded jitter:

```text
ttl = base_ttl + random(0, jitter_window)
```

Choose the jitter window from the acceptable freshness range, not from a fixed constant. For a 60-second freshness budget, a few seconds of jitter may be enough; for a 24-hour cache, minutes are usually harmless. Document the maximum effective staleness, because jitter extends the nominal TTL.

Do not add jitter to a hard business deadline. Use an absolute expiry plus an application check instead.

## Replication, persistence and failover

- Expiry times are stored as absolute Unix timestamps, so time continues to flow while the instance is down. A large clock difference between hosts can expire keys immediately after loading an RDB file or keep them longer than intended.
- Replicas do not expire keys independently while attached. The master synthesizes a `DEL` and propagates it; a replica hides a logically expired key from reads in the meantime.
- A promoted replica starts expiring independently, using the absolute timestamps in its dataset.
- A restore from RDB or AOF replays the state and absolute expiries; keys whose time has passed are gone. A restore is not a way to recover expired data.
- `WAIT` does not extend TTL or make expiry synchronous across replicas.

Test expiry on the real topology. A single-node test proves the command, not the failover behavior.

## Absence semantics

Write down what a miss means for each key class:

| State | Observable | Application meaning |
|---|---|---|
| Never written | Miss | Cold start or invalid identifier |
| Expired | Miss | Freshness budget elapsed; rebuild allowed |
| Evicted | Miss | Memory pressure; rebuild or degrade |
| Deleted by writer | Miss | Invalidation; rebuild from origin |
| Wrong type | `WRONGTYPE` | Model bug or key collision |

If the difference matters, store a tombstone, a version, or a separate existence marker with its own lifetime. Do not infer "not found in the source of truth" from a cache miss.

## Field and member expiry

Redis 7.4 added hash-field expiration: `HEXPIRE`, `HPEXPIRE`, `HEXPIREAT`, `HPEXPIREAT`, `HTTL`, `HPTTL`, `HEXPIRETIME`, `HPEXPIRETIME` and `HPERSIST`, using the `FIELDS numfields field ...` form. Redis 8.12 added set-member expiration (`SEXPIRE` family and `STTL`/`SPTTL`). These are version-gated and are not a substitute for key-level design:

- A hash with millions of fields remains a big key even if fields expire individually.
- Field TTL does not create a per-field index; scans still traverse the hash.
- Client libraries may lag the server command support.
- A managed service may disable the command family.

Prefer key-level TTL unless per-field lifetime is the actual requirement. Confirm with `COMMAND INFO HEXPIRE` or `COMMAND INFO SEXPIRE` on the deployed server.

## Per-type expiry

Key-level TTL applies to every type, but each type has extra lifetime controls and caveats:

| Type | Key TTL | Extra lifetime control or caveat |
|---|---|---|
| String, list, set, sorted set, stream | Yes | In-place writes keep the TTL; `SET` and `*STORE` clear it unless `KEEPTTL`. `XTRIM`/`MAXLEN` is retention, not expiry. |
| Hash | Yes | Field TTL on 7.4+ (`HEXPIRE` family); the key TTL still covers the whole hash. |
| Set | Yes | Member TTL on 8.12+ (`SEXPIRE` family); the key TTL covers the whole set. |
| JSON | Yes | No per-path TTL; the whole document expires together. |
| Time series | Yes | `RETENTION` deletes old samples independently; the key persists until its TTL. |
| Vector set | Yes | Key-level TTL; confirm whether the deployed version offers per-element expiry. |
| Probabilistic (HLL, Bloom, CMS, Top-K, t-digest) | Yes | Key-level only; sketches have no per-element expiry. |
| Bitmap / bitfield | Yes | Key-level only; bit offsets do not expire. |

Rules that hold across types:

- A TTL is attached to the key, not to a field, member, sample or vector, unless the type has an explicit field/member TTL.
- Overwriting the key clears the TTL unless the command keeps it; mutating the value in place keeps it.
- Replicas do not expire independently; the primary's `DEL` propagates, and reads hide expired keys.
- Retention (stream trimming, time-series retention) is not a substitute for TTL, and TTL is not a substitute for retention.

## Inspection commands

```bash
redis-cli TTL <key>
redis-cli PTTL <key>
redis-cli EXPIRETIME <key>
redis-cli PEXPIRETIME <key>
redis-cli TYPE <key>
redis-cli OBJECT ENCODING <key>
redis-cli --scan --pattern '<prefix>:*' --count 100
redis-cli INFO keyspace
redis-cli INFO stats
```

`INFO keyspace` shows keys and `expires` per database; `INFO stats` shows `expired_keys` and `evicted_keys`. A large `expired_keys` count with correct hit ratio may be normal churn; a large `evicted_keys` count means memory pressure, not expiry policy.

## Sources

- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "TTL" — https://redis.io/docs/latest/commands/ttl/ — accessed 2026-12-07.
- Redis documentation, "SET" — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Redis documentation, "PERSIST" — https://redis.io/docs/latest/commands/persist/ — accessed 2026-12-07.
- Redis documentation, "HEXPIRE" (since 7.4.0) — https://redis.io/docs/latest/commands/hexpire/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" (expires on replicas) — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis Open Source 8.12.1 release (2026-12-04; set-member expiration in 8.12) — https://github.com/redis/redis/releases — accessed 2026-12-07.
