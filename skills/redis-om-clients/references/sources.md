# Client and runtime sources

## When to load this reference

Load when a runtime claim depends on a client version, an option name, a default or a reply-shape change.

## Verified facts (checked 2026-12-09)

| Fact | Value checked | Source |
|---|---|---|
| Redis Open Source | 8.12.2, 2026-12-08 | GitHub releases |
| OM client dependencies | Node → node-redis; Python → redis-py; .NET → StackExchange.Redis; Spring → Spring Data Redis | OM docs, repos |
| Node OM | 0.4.7; pins `redis ^4.6.4` | npm |
| node-redis | 6.4.0 | npm |
| Python OM | 1.2.0; redis-py `>=6.3.0,!=8.0.0,<9.0.0`; redisvl `>=0.27.0` | PyPI |
| redis-py | 8.2.0 | PyPI |
| .NET OM | 1.3.0; RESP3 map parsing fixes | NuGet, releases |
| StackExchange.Redis | 3.5.0 | NuGet |
| Spring OM | 2.0.10; Spring Boot 4.0.x line | Maven Central, README |
| Spring Data Redis | 4.2.0 | Maven Central |
| Functions | Redis 7+; persistent, replicated, AOF-persisted; `FCALL`/`FCALL_RO` | Redis Functions docs |

## Version gates

| Version | Behavior | Guard |
|---|---|---|
| redis-py 8.0.0 | Excluded by Python OM 1.2 | Pin a supported version |
| redis-py 8.1 | Map-shaped search replies supported | Test the OM query |
| node-redis 5/6 | Newer APIs than Node OM 0.4.7 expects | Test or pin |
| .NET OM 1.3 | RESP3 parsing fixed | Re-test custom replies |
| Spring Boot 4.0 | Required by Spring OM 2.0.x | Match the line |
| Redis 7+ | Functions available | Use `FCALL` |
| Redis 8+ | Search/JSON in core | Do not add modules |

## Discovery commands

```bash
redis-cli INFO server | grep redis_version
redis-cli MODULE LIST
node -p "require('redis/package.json').version"
node -p "require('redis-om/package.json').version"
pip show redis redis-om redisvl
dotnet list package | grep -i -E 'Redis.OM|StackExchange'
./mvnw dependency:list | grep -i -E 'redis-om|spring-data-redis|lettuce|jedis'
```

## Claims to avoid

- "Redis OM manages the connection." It uses a client you configure.
- "Retrying is always safe." Non-idempotent writes can duplicate.
- "The pool can be shared with blocking commands." It can deadlock.
- "TLS verification can be skipped in dev." Keep it, use a dev CA.
- "Mocking search is a query test."
- "Redis Functions and Lua are the same operationally." Persistence and deployment differ.

## Sources

- Redis OM overview — https://redis.io/docs/latest/develop/clients/om-clients
- Redis OM Python docs and 1.2.0 release notes — https://redis.github.io/redis-om-python/, https://github.com/redis/redis-om-python/releases/tag/v1.2.0
- Redis OM .NET repository — https://github.com/redis/redis-om-dotnet
- Redis OM Spring documentation — https://redis.github.io/redis-om-spring/
- Redis OM Node repository — https://github.com/redis/redis-om-node
- Redis Functions introduction — https://redis.io/docs/latest/develop/programmability/functions-intro/
- Testcontainers documentation — https://testcontainers.com/
- Redis 8.12.2 release — https://github.com/redis/redis/releases/tag/8.12.2

All sources accessed 2026-12-09.
