# Redis OM sources and version notes

## When to load this reference

Load when a recommendation depends on a Redis OM version, a client version, an API name or a documented default, or when you need dated evidence for a decision. Also load it when current documentation and the installed package disagree.

## Verified facts (checked 2026-12-09)

| Fact | Value checked | Source |
|---|---|---|
| Redis Open Source latest release | 8.12.2, published 2026-12-08 | GitHub releases API |
| Redis 8 composition | Query Engine, JSON, time series, probabilistic structures and vector sets are in core | Redis 8.0 release notes |
| Redis licensing | Tri-licensed RSALv2, SSPLv1 or AGPLv3 from Redis 8 | redis.io/legal/licenses |
| Node Redis OM | `redis-om` 0.4.7, published 2024-10-24; pins `redis ^4.6.4` | npm registry |
| Node OM maintenance | Repository last push 2025-04-09; Snyk marks it inactive | GitHub API, Snyk |
| Python Redis OM | `redis-om` 1.2.0, published 2026-10-01 | PyPI |
| Python OM dependencies | redis-py `>=6.3.0,!=8.0.0,<9.0.0`; redisvl `>=0.27.0`; Pydantic v2 | PyPI 1.2.0 metadata |
| Python OM license metadata | PyPI says BSD-3-Clause; GitHub repository says MIT | PyPI, GitHub |
| .NET Redis OM | `Redis.OM` 1.3.0, NuGet 2026-06-18, GitHub release 2026-06-24 | NuGet, GitHub releases |
| Spring Redis OM | `redis-om-spring` 2.0.10, Maven Central 2026-09-01 | Maven Central, GitHub release |
| Spring Boot mapping | 2.0.x → Spring Boot 4.0.x; 1.1.x → 3.5.x; 1.0.x → 3.4.x | redis-om-spring README |
| Plain client versions | node-redis 6.4.0; redis-py 8.2.0; StackExchange.Redis 3.5.0; Spring Data Redis 4.2.0 | Registries |

The check date is when the metadata was read, not when the behavior shipped. The installed package and server contract win over public documentation.

## Version gates

| Version | Relevant behavior | Guard |
|---|---|---|
| Redis < 8 | Query Engine and JSON may be separate modules (RedisJSON/RediSearch or Redis Stack) | Confirm `MODULE LIST` and `FT._LIST` before using JSON or search |
| Redis 8+ | Search and JSON in core, lock-step with the server | Do not install duplicate modules over core |
| Node OM 0.4.x | Pinned to node-redis 4.x; no newer major | Test against the actual client; do not assume node-redis 6 APIs |
| Python OM 1.x | Pydantic v2, ULID keys, `om migrate` and `om migrate-data` | Read the installed CLI help |
| Python OM 1.2 | Supports redis-py 8.1 map-shaped replies, excludes 8.0.0 | Pin redis-py accordingly |
| .NET OM 1.3 | RESP3 map parsing fixes | Re-verify custom serializers |
| Spring OM 2.0 | Spring Boot 4.0 line | Match versions before debugging |

## Discovery commands

```bash
# server and modules
redis-cli INFO server | grep -E 'redis_version|valkey_version'
redis-cli MODULE LIST
redis-cli FT._LIST

# node
node -p "require('redis-om/package.json').version"
node -p "require('redis/package.json').version"

# python
pip show redis-om redis pydantic
python -m om --help

# .NET
dotnet list package | grep -i -E 'Redis.OM|StackExchange.Redis'

# spring
./mvnw dependency:list | grep -i -E 'redis-om|spring-data-redis|lettuce|jedis'
```

For other runtimes, read the lockfile or build manifest with that ecosystem's tool. Record the client adapter and server mode (standalone, Sentinel, Cluster, managed) as well as the OM version.

## Interpreting a claim

1. Name the implementation: Node, Python, .NET or Spring.
2. Name the OM version and the underlying client version.
3. Name the Redis server version and whether the Query Engine and JSON are present.
4. Name the storage type (Hash or JSON) and the index definition.
5. Distinguish a documented default from a project value.
6. Mark query, migration and failure drills as **not run** when they were not executed.

## Claims to avoid

- "Redis OM is a Redis client." It is a mapping layer over one.
- "All four implementations have the same API." They differ materially.
- "The index updates when the model changes." It does not; it must be rebuilt or migrated.
- "Redis OM Node is current." 0.4.7 is from 2024 and pins an old client.
- "Redis OM Python is MIT on PyPI." PyPI metadata says BSD-3-Clause; the repository says MIT. Confirm with maintainers.
- "TTL removes the document from the index immediately." Verify against the deployed version.
- "Vector search works everywhere the OM does." It depends on the implementation and the Query Engine version.

## Sources

- Redis OM overview — https://redis.io/docs/latest/develop/clients/om-clients
- Redis OM Python docs — https://redis.github.io/redis-om-python/
- Redis OM Python 1.2.0 on PyPI — https://pypi.org/project/redis-om/1.2.0/
- Redis OM Python repository and releases — https://github.com/redis/redis-om-python
- Redis OM Node package — https://www.npmjs.com/package/redis-om
- Redis OM Node repository — https://github.com/redis/redis-om-node
- Redis OM .NET package 1.3.0 — https://www.nuget.org/packages/Redis.OM/1.3.0
- Redis OM .NET repository and releases — https://github.com/redis/redis-om-dotnet
- Redis OM Spring documentation — https://redis.github.io/redis-om-spring/
- Redis OM Spring 2.0.10 release — https://github.com/redis/redis-om-spring/releases/tag/v2.0.10
- Redis 8.12.2 release — https://github.com/redis/redis/releases/tag/8.12.2
- Redis licensing — https://redis.io/legal/licenses

All sources accessed 2026-12-09.
