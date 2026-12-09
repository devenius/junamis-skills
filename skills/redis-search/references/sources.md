# Sources and version register

## When to load this reference

Load when a search claim depends on a Redis or Query Engine version, a command page, a field option or a compatibility question, or when you need the dated source register for a report.

## Version gates used by this skill

| Capability | Minimum version | Consequence if absent |
|---|---|---|
| Query Engine in the server | Redis 8.0+ (earlier: Redis Stack module / RedisJSON) | Use the module install or a managed offering that includes it. |
| `VECTOR` field queries, `PARAMS` | Dialect 2, RediSearch 2.4+ | No KNN or parameter binding; embed values into the query string. |
| `INDEXALL` option | Redis 8.0 | Wildcard queries scan all IDs, including deleted ones. |
| `INDEXEMPTY`, `INDEXMISSING` | Module 2.10 | Empty and missing values cannot be queried. |
| `GEOSHAPE` | Newer module | Polygon queries unavailable; verify before designing around them. |
| `WITHSUFFIXTRIE` | Module 2.6 | Contains/suffix queries fall back to a slower scan. |
| `FT.PROFILE` | Module 2.2 | Use `FT.EXPLAIN` and slow log only. |

Redis 8.12.2 was published 2026-12-08. This is a reference point, not a claim about the installed server. Query Engine version numbers lock-step with the server from Redis 8; older installs report a separate module version.

## Discovery commands

```text
INFO server
MODULE LIST
FT._LIST
FT.INFO <index>
CONFIG GET search-*
```

`MODULE LIST` may or may not name the Query Engine on a given build; `FT._LIST` succeeding is the practical check. `CONFIG GET search-*` names may differ across versions and managed services.

## Claims that need a version check

| Claim | Check before saying it |
|---|---|
| "KNN works" | Dialect 2, vector field type, metric and dimension, module version. |
| "This field option is supported" | The command page for the installed version and a live `FT.CREATE` on a copy. |
| "The index spans the cluster" | The deployment's coordinator support, not the OSS single-shard assumption. |
| "Deep pagination is fine" | The deployed result cap and query timeout, measured. |
| "The fork supports it" | The fork's own compatibility page; `FT.*` coverage is partial. |
| "The upgrade keeps the index" | Index definitions are code; verify restore and reindex behavior. |

## Evidence standard

For a search change report, record:

1. server and Query Engine version, deployment type, and node/shards;
2. the exact `FT.CREATE` and query commands with dialect and parameters;
3. fixture size and the expected document IDs;
4. `FT.INFO` summary and `FT.PROFILE` before and after;
5. result counts, latency and anything not exercised;
6. the owner of each residual risk.

## Sources

| Source | URL | Supports | Checked |
|---|---|---|---|
| Redis, *Search and query* | https://redis.io/docs/latest/develop/ai/search-and-query/ | Query Engine concepts, index and query workflow | 2026-12-09 |
| Redis, *FT.CREATE* | https://redis.io/docs/latest/commands/ft.create/ | Schema syntax, field types, options, prefix/filter, cluster note | 2026-12-09 |
| Redis, *FT.SEARCH* / *FT.AGGREGATE* / *FT.PROFILE* / *FT.EXPLAIN* command pages | https://redis.io/docs/latest/commands/ | Exact syntax and options | 2026-12-09 |
| Redis, *Redis 8.0 what's new* | https://redis.io/docs/latest/develop/whats-new/8-0 | Query Engine, JSON and vector as core in Redis 8 | 2026-12-09 |
| Redis releases API | https://api.github.com/repos/redis/redis/releases | 8.12.2 published 2026-12-08 | 2026-12-09 |
| Redis, *Licenses* | https://redis.io/legal/licenses | Tri-license (RSALv2, SSPLv1, AGPLv3) for Redis 8+ | 2026-12-09 |

Version note: official documentation tracks the latest release and may describe features the installed server lacks. The command page's `since` value and a live probe on the deployed instance take precedence. Redis-compatible forks are not authoritative for Query Engine semantics.
