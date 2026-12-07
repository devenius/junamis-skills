# Redis caching sources

## When to load this reference

Load when a caching recommendation depends on a Redis command, TTL or eviction behavior, a client capability, or a framework cache boundary, or when recording dated evidence for a freshness, invalidation or outage decision. Also load it when Redis docs, framework docs and the installed versions disagree.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest stable Redis release | 8.12.1, published 2026-12-04 | https://github.com/redis/redis/releases |
| `SET` with expiry | `EX`, `PX`, `EXAT`, `PXAT`, `KEEPTTL`, `NX`, `XX`, `GET` options | https://redis.io/docs/latest/commands/set/ |
| Plain `SET` and TTL | Overwriting with `SET` clears an existing TTL unless `KEEPTTL` | https://redis.io/docs/latest/commands/expire/ |
| `EXPIRE` conditions | `NX`, `XX`, `GT`, `LT` since 7.0.0 | https://redis.io/docs/latest/commands/expire/ |
| TTL return values | `-1` no expiry; `-2` missing key | https://redis.io/docs/latest/commands/ttl/ |
| Expiry model | Passive on access plus active sampling; replicas wait for the master's `DEL` | https://redis.io/docs/latest/commands/expire/ |
| Eviction policies | `noeviction`, `allkeys-lru/lfu/lrm/random`, `volatile-lru/lfu/lrm/random/ttl` | https://redis.io/docs/latest/develop/reference/eviction/ |
| Volatile fallback | `volatile-*` behaves like `noeviction` when no key has a TTL | https://redis.io/docs/latest/develop/reference/eviction/ |
| Replication mode | Asynchronous by default; `WAIT` does not provide CP semantics | https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ |
| Next.js caching model | Cache Components, `use cache`, `cacheLife`, `cacheTag`, remote/private variants | https://nextjs.org/docs/app/getting-started/caching (last updated 2026-12-03) |
| Next.js revalidation | `revalidateTag`, `updateTag`, `revalidatePath`, time-based `cacheLife` | https://nextjs.org/docs/app/getting-started/revalidating (last updated 2026-11-11) |
| HTTP cache contract | Freshness, validators, `Vary`, shared vs private caches | RFC 9111, June 2022 |

The check date is when the page was read, not when the behavior shipped. Next.js cache APIs changed across 15 and 16; verify the installed major and the enabled cache model before quoting a signature.

## Version and boundary gates

| Gate | What changes | Guard |
|---|---|---|
| Redis 7.0 | `EXPIRE` conditions; multi-part AOF | Earlier servers reject `NX/XX/GT/LT` |
| Redis 7.4 | Hash-field expiration | Not a general key-cache feature; confirm minor |
| Redis 8.12 | Set-member expiration | Client and server support required |
| Redis 8.6 / 8.12 | LRM eviction / `BLESS` | Managed providers may lag |
| Next.js 15 vs 16 | Cache Components, `use cache`, tag APIs and client cache behavior | Read `nextjs-caching`; confirm `cacheComponents` |
| Next.js deployment | In-memory vs remote handler; CDN cache | A tag purge is not a CDN purge |
| Client library | Read-through, pipeline, retry and serialization behavior | A method in the client does not prove server support |

## Discovery commands

```bash
redis-server --version
redis-cli INFO server
redis-cli INFO memory
redis-cli INFO stats
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync
redis-cli COMMAND INFO set get del expire ttl
redis-cli INFO keyspace
redis-cli TTL <key>
redis-cli MEMORY USAGE <key>
```

For the framework layer, inspect `next` in the lockfile, `cacheComponents` in `next.config.*`, the `use cache`/`cacheTag`/`cacheLife` call sites, and the revalidation calls. For the CDN, inspect `Cache-Control`, `Vary`, `Age` and the purge API. Do not infer one layer's behavior from another.

## Interpreting a caching claim

1. Name the layer: Redis, in-process, framework, CDN or browser.
2. Name the source of truth and the freshness contract.
3. Name the key scope: tenant, user, environment, schema version.
4. Name the exact Redis command and server version for invalidation and expiry.
5. Name the framework API and installed major when a tag/path purge is involved.
6. Name the outage behavior and the origin-protection mechanism.
7. Mark unrun stampede, outage, race and two-tenant tests **not run**.

A docs citation supports a command or framework contract. It does not prove the project's key scope, invalidation ordering, origin capacity or CDN variant keying.

## Claims to avoid

- "Cache-aside is consistent." It is eventually consistent within the TTL and invalidation path; the delete/repopulate race exists.
- "Delete after commit removes every stale value." A slow reader can repopulate; use a version or accept the TTL bound.
- "Write-through is atomic across Redis and the database." There is no distributed transaction by default.
- "Write-behind is a simple performance win." It adds a loss window and ordering requirements.
- "TTL deletes exactly at expiry." Expiry is passive plus sampled; replicas follow the master.
- "A framework `revalidateTag` clears Redis." It does not; the layers have separate keys.
- "A Redis `DEL` purges the CDN." It does not; purge or expire the CDN separately.
- "Fail-open is always safe." It can turn a cache outage into an origin outage.
- "The cache hit ratio proves correctness." It says nothing about staleness, isolation or origin load.
- "The client library's read-through is safe by default." Confirm loader timeout, error propagation and stampede behavior.

## Sources

- Redis Open Source releases, 8.12.1 (2026-12-04) — https://github.com/redis/redis/releases — accessed 2026-12-07.
- Redis documentation, "SET" — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "TTL" — https://redis.io/docs/latest/commands/ttl/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Next.js documentation, "Caching" (last updated 2026-12-03) — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Revalidating" (last updated 2026-11-11) — https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- RFC 9111, HTTP Caching, June 2022 — https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- Google SRE Book, "Handling Overload" — https://sre.google/sre-book/handling-overload/ — accessed 2026-12-07.
- Redis documentation, node-redis client guide (serialization, reconnect and command method availability) — https://redis.io/docs/latest/develop/clients/nodejs/ — accessed 2026-12-07.
