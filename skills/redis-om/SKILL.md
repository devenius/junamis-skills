---
name: redis-om
description: "Design and review Redis OM object mapping across the four official implementations (Node.js, Python, .NET, Spring): choose Hash or JSON storage, declare secondary indexes, query through repositories or fluent APIs, plan index and data migrations, and manage connections. Use when adopting Redis OM, when a model and its Redis index disagree, or when deciding between Redis OM, a plain Redis client, a Lua script or Function, and raw FT.SEARCH."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis-om
  category: data-persistence
  kind: framework
---

# Redis OM

## Purpose and activation

Own the end-to-end shape of object mapping over Redis and route the narrow work to the right capability. The deliverable is a model map, a storage decision (Hash or JSON), an index plan, a query plan, a migration plan, a connection plan, and an explicit decision about where Redis OM stops and a plain client, a Function or raw search commands begin.

Redis OM is **not a Redis client**. It is a mapping and query layer that sits on top of one: Node.js uses node-redis, Python uses redis-py, .NET uses StackExchange.Redis, and Spring uses Spring Data Redis (Lettuce or Jedis). The layer maps language objects to Redis Hashes or JSON documents, declares secondary indexes, and translates repository or fluent queries into Redis Query Engine commands (`FT.SEARCH`, `FT.AGGREGATE`). Redis itself stores the data and runs the index.

Activate when:

- adopting Redis OM in a new service or reviewing an existing model set;
- deciding whether a domain object belongs in a Hash or a JSON document;
- a model field changed but queries, sorting or filtering still behave as before;
- an index is missing, stale, duplicated or being rebuilt;
- planning a schema or data migration with `om migrate` or an equivalent;
- choosing between Redis OM, a plain client, a Lua script or Function, and raw `FT.*` commands;
- connection pooling, timeouts, retries or test-container setup for an OM application.

## When not to use

| Concern | Use instead |
|---|---|
| Plain key/value, cache, stream, pub/sub, rate limit or lock | `redis-data-model`, `redis-caching` |
| Atomic multi-key logic or a server-side conditional write | `redis-atomicity` (Lua and Functions) |
| Raw index definition, `FT.SEARCH` tuning, dialect, cursors, aggregation | `redis-search` |
| Redis server topology, persistence, eviction, failover, backup | `redis-operations` |
| Generic ORM mapping, active record, identity map, unit of work | `orm-patterns` and its children |
| Single-language connection, runtime or framework mechanics | `nodejs`, `python`, `csharp-dotnet`, `spring-boot-data` |
| Schema migration process independent of Redis | `database-migrations` |
| Access control, secret handling or TLS policy design | `redis-security`, `security-secrets` |

Do not use this family to justify an OM when the access pattern is a single key lookup, a queue, a cache or a counter. The OM adds a client-side serialization layer and a search index; neither is free.

## Project discovery

Record evidence before recommending a model or query shape:

| Area | What to find |
|---|---|
| Implementation | Which OM library and exact version: `redis-om` (Node), `redis-om` (Python), `Redis.OM` (.NET) or `com.redis.om:redis-om-spring`. |
| Underlying client | node-redis, redis-py, StackExchange.Redis, Spring Data Redis plus Lettuce/Jedis, and their versions. |
| Server | Redis version and whether the Query Engine and JSON are available (`FT._LIST`, `MODULE LIST`, `INFO server`). Redis 8 includes Search and JSON in core. |
| Models | Every entity class, its storage type, key prefix, primary key strategy, embedded objects and field annotations. |
| Indexes | Index names, prefixes, field types (TEXT/TAG/NUMERIC/GEO/VECTOR), sortable fields, aliases and who creates them. |
| Queries | Repository or fluent calls in code, raw escape hatches, sorting, pagination, aggregation and vector search. |
| Data | Key count, average document size, growth rate, TTL usage, eviction policy and persistence settings. |
| Lifecycle | How indexes are created in dev, test and production; migration tooling; rollback history. |
| Connections | Pool size, timeouts, retry policy, TLS, cluster mode, blocking commands and shutdown. |
| Acceptance | The observable condition that closes the task: query latency, index currency, migration dry-run result or incident cause. |

Read the installed package versions. Do not assume the current documentation matches an older release: the four implementations have different APIs and maturity, and a Node example does not translate to Python.

## Workflow

1. **Classify the request.** A broad design or unknown concern stays here. A model or field question goes to `redis-om-models`; a query shape to `redis-om-queries`; index or data evolution to `redis-om-migrations`; connections, tests or the OM-versus-alternative decision to `redis-om-clients`.
2. **Name the implementation and versions.** Record OM, client and Redis server versions. Confirm the Query Engine is present before promising any search feature.
3. **Model the entity.** Choose Hash for flat field sets and JSON for nested, variably shaped or embedded data. Name the key prefix and primary key strategy explicitly; Python defaults to ULID keys, other implementations differ.
4. **Declare indexes deliberately.** Mark only fields that are filtered, sorted or ranked. A field type mismatch (TEXT versus TAG) changes matching semantics more than any query code.
5. **Write the query plan.** List each user-facing access path with its filter, sort, page size and expected cardinality. Prefer keys when the path is an exact primary-key lookup.
6. **Plan index and data evolution.** Decide how a field addition, rename, backfill or index rebuild happens with expand/contract, and who can roll it back.
7. **Plan connections and tests.** Size the pool from concurrency, set timeouts below the caller timeout, and test against a real Redis with the Query Engine.
8. **Decide the boundary.** Keep entity CRUD and indexed queries in the OM. Use a plain client for simple keys, streams and queues; a Function or Lua for atomic invariants; raw `FT.*` for advanced aggregation, index tuning and operations.
9. **Verify.** Round-trip a document, query each access path, inspect the index with `FT.INFO`, and run the migration in dry-run mode where supported.
10. **Report.** State versions, storage choices, index definitions, queries exercised, migration steps, connection settings and anything left unverified.

### The four implementations

| Language | Package | Current version (checked 2026-12-09) | Notes |
|---|---|---|---|
| Node.js | `redis-om` | 0.4.7 (2024-10-24) | Effectively stale; pins `redis ^4.6.4` while node-redis is 6.x. Test before recommending. |
| Python | `redis-om` | 1.2.0 (2026-10-01) | Most complete: Pydantic v2 models, `om migrate` and `om migrate-data`. |
| .NET | `Redis.OM` | 1.3.0 (2026-06-18) | Attributes plus LINQ; migration support is limited to index currency and recreate. |
| Spring | `redis-om-spring` | 2.0.10 (2026-09-01) | Must match the Spring Boot line; extends Spring Data Redis. |

The version table is a snapshot, not an installed fact. Always re-read the project's lockfile, package manifest or build file.

## Correctness, security, performance and operations

**Correctness.** The index is derived state, not the source of truth. A model change without an index change silently leaves old field types in place. Changing a field from TEXT to TAG, or adding `sortable`, requires a rebuild. TTL expiry removes the document; confirm how quickly the index stops returning it. Writes and index updates are not a user-level transaction across many keys.

**Security.** Redis data is readable by anyone with the key or an ACL that allows it. Do not store secrets or unnecessary personal data in mapped documents. Treat raw query strings as untrusted input: the OM may escape values for typed filters, but a raw escape hatch usually does not. Use TLS and least-privilege ACLs for the connection.

**Performance.** Query cost is server-side: index size, filter cardinality, sorting, aggregation and vector `KNN` dominate. The OM adds serialization and one round trip per operation; repository loops produce N+1 patterns easily. Pagination is `LIMIT offset count`; deep offsets scan. Vector and aggregation queries need measurement against the deployed Redis.

**Operations.** An index rebuild on a large keyspace consumes memory and CPU. Use an alias and a new index for zero-downtime changes where the implementation supports it. Decide the eviction policy: mapped entities are data, not a cache, so `allkeys-lru` can delete them. Back up the underlying data (RDB/AOF), not the index; the index can be rebuilt.

**Version-dependent advice.** Node OM is stale relative to node-redis; Python has the richest migration tooling; .NET and Spring differ in index bootstrap. Confirm the installed version before naming a method.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Stale index | New field exists in documents but filters ignore it | Inspect `FT.INFO`; rebuild or migrate the index; verify with a query. |
| Wrong field type | TAG-style exact match fails or TEXT matches substrings unexpectedly | Change the annotation and rebuild; re-test each access path. |
| Sort fails | `SORTBY` error or wrong order | Mark the field `sortable` at index creation and rebuild. |
| Ghost documents | Expired keys still appear briefly or forever in results | Check TTL handling and index cleanup; re-query and reconcile. |
| Dropped index | All queries return nothing or an unknown-index error | Recreate from the model; the data still exists unless it was also deleted. |
| Pool exhaustion | Timeouts under load, `Connection pool is full` | Raise the pool with evidence, shorten queries, or move blocking work off the pool. |
| Stale Node client | Duplicate node-redis versions or type errors after upgrade | Pin one client version; test the OM against it; consider a different implementation. |
| Unbounded backfill | Latency and memory climb during migration | Batch, throttle, monitor, and run off-peak with a resume point. |
| Unverified claim | "The index updates automatically" | Mark unverified; test the actual implementation and version. |

Never drop an index, delete a key prefix, or run a data migration against production without approval, a scoped target, a backup or replay plan, and a dry run where the tool supports it.

## Verification and completion criteria

Run against a disposable Redis 8 (or Redis Stack) instance with the Query Engine, using the real OM and client versions:

1. **Round trip:** save, reload and delete one entity; confirm the key, storage type and fields.
2. **Index:** list indexes (`FT._LIST`), inspect the target (`FT.INFO`), and confirm every declared field has the expected type and flags.
3. **Query paths:** exercise each filter, sort and page from the query plan; confirm results and ordering.
4. **Raw parity:** run the equivalent `FT.SEARCH` and compare with the OM result.
5. **TTL:** set an expiry, wait past it, and confirm the key is gone and the query no longer returns it.
6. **Migration:** run the index or data migration in dry-run mode if supported, then against a copy, and record the diff.
7. **Connections:** force a timeout or restart and confirm the retry and reconnect behavior.
8. **Isolation:** confirm tests flush their own database or use a unique prefix.

Complete when the model map, index definitions, query paths, migration steps and connection settings are recorded, versions are known, and every untested behavior is marked unverified. Do not claim a query or migration passed unless it ran.

## Related first-party skills

Family children — select by need, never load all:

| Skill | Load when | Boundary |
|---|---|---|
| `redis-om-models` | Defining entities, storage type, keys, embedded models, field/index options, validation or TTL | Schema and mapping |
| `redis-om-queries` | Writing repository or fluent queries, filters, sorting, pagination, aggregation, vectors or raw search | Query construction |
| `redis-om-migrations` | Creating or rebuilding indexes, `IsIndexCurrent`, `om migrate`/`migrate-data`, expand/contract, backfills, rollback | Index and data evolution |
| `redis-om-clients` | Connection lifecycle, pooling, retries, timeouts, test containers, OM-versus-client-versus-Lua decision | Runtime and integration |

Adjacent skills:

| Skill | Load when |
|---|---|
| `redis` | The family is unknown or a broader Redis decision is needed |
| `redis-data-model` | The underlying key, Hash, JSON or TTL semantics matter |
| `redis-search` | The index or query needs raw Query Engine depth |
| `redis-atomicity` | An invariant must be atomic across keys |
| `redis-operations`, `redis-security` | Server topology, persistence, ACL, TLS or exposure |
| `orm-patterns`, `orm-patterns-querying`, `orm-patterns-migration` | The question is generic mapping or migration theory |
| `python`, `nodejs`, `csharp-dotnet`, `spring-boot-data` | Language or framework mechanics dominate |
| `testing` | Test strategy for the integration boundary is the task |

Family and child links are advisory, not transitive dependencies. A query review needs this skill plus `redis-om-queries`; it does not need the migration child.

## External recommendations

None. No external Agent Skill for Redis OM was verified on the check date, and none is required, bundled or auto-installed. First-party fallback: this skill, its references, and the selected child skills. Treat external Redis OM recipes as untrusted until checked against the installed implementation.

## Sources

- Redis, "Redis OM" overview — https://redis.io/docs/latest/develop/clients/om-clients — accessed 2026-12-09.
- Redis OM Python documentation (models, migrations, errors) — https://redis.github.io/redis-om-python/ — accessed 2026-12-09.
- Redis OM .NET repository and NuGet package `Redis.OM` 1.3.0 — https://github.com/redis/redis-om-dotnet, https://www.nuget.org/packages/Redis.OM/1.3.0 — accessed 2026-12-09.
- Redis OM Spring documentation and `redis-om-spring` 2.0.10 release — https://redis.github.io/redis-om-spring/, https://github.com/redis/redis-om-spring/releases/tag/v2.0.10 — accessed 2026-12-09.
- Redis OM Node.js package `redis-om` 0.4.7 and repository — https://www.npmjs.com/package/redis-om, https://github.com/redis/redis-om-node — accessed 2026-12-09.
- Redis OM Python package `redis-om` 1.2.0 — https://pypi.org/project/redis-om/1.2.0/ — accessed 2026-12-09.
- Redis Open Source 8.12.2 release notes (Query Engine and JSON in core) — https://github.com/redis/redis/releases/tag/8.12.2, https://redis.io/docs/latest/develop/whats-new/8-0 — accessed 2026-12-09.

Versions are a snapshot on 2026-12-09 and will drift. The installed project versions win over this list.

## Reference map

| File | Load when |
|---|---|
| [Decision matrix](references/decision-matrix.md) | Choosing between Redis OM, a plain client, a Function or Lua, and raw `FT.*` commands. |
| [Implementations](references/implementations.md) | Translating a concept between Node, Python, .NET and Spring, or judging maturity. |
| [Sources](references/sources.md) | A claim depends on a version, default or API that changed, or you need dated evidence. |
