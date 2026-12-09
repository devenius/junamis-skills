# Model sources and version notes

## When to load this reference

Load when a modeling claim depends on a version, an annotation name, a default or a Query Engine field behavior, or when you need dated evidence.

## Verified facts (checked 2026-12-09)

| Fact | Value checked | Source |
|---|---|---|
| Redis Open Source | 8.12.2, 2026-12-08 | GitHub releases |
| Search and JSON | In Redis 8 core; separate modules in older deployments | Redis 8.0 notes |
| Redis OM Python | 1.2.0, 2026-10-01; Pydantic v2; ULID default keys | PyPI, docs |
| Python model classes | `HashModel`, `JsonModel`, `Meta` configuration | redis-om-python docs |
| Redis OM .NET | 1.3.0; `Document(StorageType)`, `Indexed`, `Searchable`, `RedisIdField` | NuGet, repo |
| Redis OM Spring | 2.0.10; annotation-driven; `@Vectorize` | Maven Central, docs |
| Redis OM Node | 0.4.7; `Schema`, `Repository`, JSON and Hash sections | npm, repo |
| Hash field expiry | Redis 7.4+; server-checked by Python OM 1.2 | Redis docs, release notes |

## Version gates

| Version | Behavior | Guard |
|---|---|---|
| Redis < 7.4 | No hash field expiration | Use key TTL |
| Redis < 8 | JSON/Search may be modules (RedisJSON/RediSearch or Redis Stack) | Check `MODULE LIST` |
| Python OM 1.2 | redis-py 8.1 supported, 8.0.0 excluded | Pin redis-py |
| Spring OM 2.0.x | Spring Boot 4.0.x | Match the Boot line |
| Node OM 0.4.x | node-redis 4.x pin | Test against the installed client |

## Discovery commands

```bash
redis-cli INFO server | grep redis_version
redis-cli MODULE LIST
redis-cli FT._LIST
redis-cli FT.INFO <index>
redis-cli TYPE <key>
redis-cli TTL <key>
pip show redis-om pydantic redis
dotnet list package | grep -i -E 'Redis.OM|StackExchange'
```

## Claims to avoid

- "Hash and JSON are interchangeable." They differ in nesting, typing, update granularity and index paths.
- "The index follows the model automatically."
- "TTL is immediate everywhere." Expiry is lazy plus active; verify.
- "The primary key is always a ULID." Only Python defaults that way.
- "Embedded objects are separate entities." They are part of the parent document.
- "Validation on read is enough." Invalid stored data is an outage waiting to happen.

## Sources

- Redis OM overview — https://redis.io/docs/latest/develop/clients/om-clients
- Redis OM Python models — https://redis.github.io/redis-om-python/models/
- Redis OM Python package 1.2.0 — https://pypi.org/project/redis-om/1.2.0/
- Redis OM .NET repository — https://github.com/redis/redis-om-dotnet
- Redis OM Spring documentation — https://redis.github.io/redis-om-spring/
- Redis OM Node repository — https://github.com/redis/redis-om-node
- Redis Query Engine documentation — https://redis.io/docs/latest/develop/ai/search-and-query/
- Redis 8.12.2 release — https://github.com/redis/redis/releases/tag/8.12.2
- Redis 8.0 release notes — https://github.com/redis/redis/releases/tag/8.0.0

All sources accessed 2026-12-09.
