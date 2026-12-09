# Redis data model sources

## When to load this reference

Load when a key or type recommendation depends on command availability, encoding behavior, TTL semantics or Cluster rules, or when recording dated evidence for a data-model decision. Also load it when the deployed Redis distribution differs from the public documentation.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest stable release | Redis Open Source 8.12.1, published 2026-12-04 | https://github.com/redis/redis/releases |
| Core data types | Strings, hashes, sets, sorted sets, lists, streams, bitmaps/bitfields, HyperLogLog, geospatial, JSON, time series, vector sets, probabilistic structures | https://redis.io/docs/latest/develop/data-types/ |
| JSON versus hash | JSON supports nested paths and whole-key TTL; a hash supports field-level access and field TTL on 7.4+; module availability varies by distribution | https://redis.io/docs/latest/develop/data-types/ |
| Per-type expiry | Key TTL applies to every type; field TTL is 7.4+, member TTL is 8.12+, and time-series retention is separate from TTL | https://redis.io/docs/latest/commands/expire/ , https://redis.io/docs/latest/commands/hexpire/ |
| Hash-field expiration | `HEXPIRE` family since 7.4.0; `FIELDS numfields field ...` syntax | https://redis.io/docs/latest/commands/hexpire/ |
| Set-member expiration | `SEXPIRE` family introduced in 8.12 | https://github.com/redis/redis/releases |
| `EXPIRE` conditions | `NX`, `XX`, `GT`, `LT` since 7.0.0 | https://redis.io/docs/latest/commands/expire/ |
| TTL return values | `-1` no expiry; `-2` key does not exist | https://redis.io/docs/latest/commands/ttl/ |
| Overwrite and TTL | `SET` clears the TTL unless `KEEPTTL`; in-place mutations keep it | https://redis.io/docs/latest/commands/expire/ |
| Expiry accuracy | Documented error 0–1 ms since Redis 2.6; passive plus active expiry | https://redis.io/docs/latest/commands/expire/ |
| Replica expiry | Replicas wait for the master's synthesized `DEL`; a promoted replica expires independently | https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ |
| Cluster slots | 16,384; `CRC16(key) mod 16384` | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Hash tag | First `{...}` with at least one character between braces is hashed | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Cluster databases | Database 0 only; `SELECT` not allowed | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Multi-key operations | Require all keys in the same slot; `TRYAGAIN` possible during resharding | https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ |
| Memory measurement | `MEMORY USAGE key` reports bytes for a key and its value | https://redis.io/docs/latest/commands/memory-usage/ |
| Encoding inspection | `OBJECT ENCODING key` reports the internal representation | https://redis.io/docs/latest/commands/object-encoding/ |
| Full keyspace iteration | `SCAN` is incremental and non-blocking per call; `KEYS` is O(N) and blocking | https://redis.io/docs/latest/commands/scan/ |

The check date is when the page was read, not when the feature shipped. A client type definition does not prove server support.

## Version gates

| Version | Data-model-relevant behavior | Guard |
|---|---|---|
| 6.x | ACL, TLS, client-side caching in later minors | Confirm exact minor |
| 7.0 | `EXPIRE` conditions; multi-part AOF; Functions | Earlier servers reject the syntax |
| 7.2+ | Listpack-based encodings for more small collections | Do not assume the same thresholds or encoding names |
| 7.4 | Hash-field expiration | Check server minor and client method |
| 8.x | JSON, time series, vector sets, probabilistic types and query capabilities may be bundled in Redis Open Source distributions | Managed providers can expose a different module set |
| 8.12 | Set-member expiration | Check server and client support |

Encoding thresholds are configuration, not protocol constants. Always read `CONFIG GET ...` and `OBJECT ENCODING` on the deployed server.

## Discovery commands

```bash
redis-server --version
redis-cli INFO server
redis-cli INFO cluster
redis-cli CONFIG GET hash-max-listpack-entries hash-max-listpack-value \
  zset-max-listpack-entries zset-max-listpack-value \
  set-max-listpack-entries set-max-listpack-value \
  list-max-listpack-size
redis-cli COMMAND INFO hexpire sexpire object memory scan
redis-cli OBJECT ENCODING <key>
redis-cli MEMORY USAGE <key>
redis-cli TYPE <key>
redis-cli TTL <key>
redis-cli CLUSTER KEYSLOT <key>
```

`COMMAND INFO` reports arity, flags and key positions for known commands; use it to confirm the server accepts a command family before modeling around it. On a managed service, also check the provider's supported-command and module lists.

## Interpreting a data-model claim

1. Name the server distribution, major and minor.
2. Name the topology and whether Cluster slotting applies.
3. Name the access pattern, cardinality and value size the model assumes.
4. Name the encoding observed on a realistic fixture, not a one-element test.
5. Name the TTL and what absence means.
6. Mark unrun expiry, cardinality, Cluster and migration tests **not run**.

A docs citation supports command semantics. It does not prove the project's values are small, that a hash stayed listpack-encoded, or that a multi-key command is same-slot.

## Claims to avoid

- "This encoding is always used below N entries." Thresholds are configurable and version-dependent.
- "One key per entity is always right." It depends on read/write patterns and atomicity.
- "Hash-field TTL is available on any Redis 7." It is 7.4+.
- "Set-member TTL is available on Redis 8." It is 8.12+; confirm the exact minor.
- "TTL deletes exactly at the deadline." Expiry is passive plus sampled.
- "A replica expires keys on its own." Attached replicas wait for the master's `DEL`.
- "`KEYS` is fine for a small production dataset." It blocks the server for the whole scan.
- "A large sorted set is cheap because it is ordered." Memory and range cost grow with cardinality; measure.
- "JSON is part of every Redis 8 deployment." Module availability depends on distribution and provider.
- "Cluster supports multi-key commands if the client retries." Only same-slot keys work.

## Sources

- Redis Open Source releases, 8.12.1 (2026-12-04) — https://github.com/redis/redis/releases — accessed 2026-12-07.
- Redis documentation, "Redis data types" — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "TTL" — https://redis.io/docs/latest/commands/ttl/ — accessed 2026-12-07.
- Redis documentation, "HEXPIRE" — https://redis.io/docs/latest/commands/hexpire/ — accessed 2026-12-07.
- Redis documentation, "MEMORY USAGE" — https://redis.io/docs/latest/commands/memory-usage/ — accessed 2026-12-07.
- Redis documentation, "OBJECT ENCODING" — https://redis.io/docs/latest/commands/object-encoding/ — accessed 2026-12-07.
- Redis documentation, "SCAN" — https://redis.io/docs/latest/commands/scan/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis documentation, node-redis client guide (command method availability) — https://redis.io/docs/latest/develop/clients/nodejs/ — accessed 2026-12-07.
- Redis documentation, "Redis data types" (JSON, time series, vector sets and probabilistic structures) — https://redis.io/docs/latest/develop/data-types/ — accessed 2026-12-09.
- Redis 8.0 release (GA 2025-05) and module lifecycle (bundled types in Redis 8; module versions follow the server version) — https://github.com/redis/redis/releases/tag/8.0.0 , https://redis.io/docs/latest/operate/oss_and_stack/stack-with-enterprise/modules-lifecycle/ — accessed 2026-12-09.
