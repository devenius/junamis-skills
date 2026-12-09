---
name: redis-om-clients
description: "Wire Redis OM into an application: own the underlying client lifecycle, connection pooling, timeouts and retries, TLS and cluster modes, graceful shutdown, and integration testing with Testcontainers. Use when setting up a Redis OM service, when connections time out or exhaust under load, when tests need the Query Engine, or when deciding between Redis OM, a plain client, and a Lua script or Redis Function."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis-om
  category: data-persistence
  kind: capability
---

# Redis OM clients and runtime

## Purpose and activation

Own everything between the OM and the Redis server: the client it wraps, the pool, the timeouts, the retry stance, the shutdown path, the test harness, and the decision about which layer an operation belongs to. The deliverable is a connection configuration with evidence, a test that runs against a real Query Engine, and a written decision for each operation that leaves the OM.

Redis OM never owns its own transport. Node OM uses node-redis, Python uses redis-py, .NET uses StackExchange.Redis, Spring uses Spring Data Redis (Lettuce or Jedis). You configure the client; the OM borrows it.

Activate when:

- setting up Redis OM in a new service;
- connections time out, pool out or fail over badly;
- deciding retry, timeout and pool settings;
- writing integration tests that need search and JSON;
- choosing between the OM, a plain client, a Lua script, a Function or a raw command;
- shutting a service down without losing in-flight work.

## When not to use

| Concern | Use instead |
|---|---|
| Entity shape, fields, validation or TTL | `redis-om-models` |
| Query filters, sorting, aggregation or vectors | `redis-om-queries` |
| Index rebuild or data backfill | `redis-om-migrations` |
| Redis topology, persistence, eviction, failover | `redis-operations` |
| ACL, TLS policy, secret storage or exposure | `redis-security`, `security-secrets` |
| Server-side atomic logic design | `redis-atomicity` |
| Language runtime or framework mechanics | `nodejs`, `python`, `csharp-dotnet`, `spring-boot-data` |
| Test strategy independent of Redis | `testing` |

Do not use this skill to redesign the model or the index. It is about the runtime boundary.

## Project discovery

| Area | What to find |
|---|---|
| Implementation | OM library and version; the client class it expects. |
| Client | node-redis, redis-py, StackExchange.Redis, Spring Data Redis plus Lettuce or Jedis, and exact versions. |
| Server | Redis version, deployment (standalone, Sentinel, Cluster, managed), TLS requirement, auth method. |
| Topology | Primary/replica endpoints, failover mechanism, read preference, cluster slots. |
| Pool | Max connections, min idle, acquisition timeout, per-command timeout, blocking vs non-blocking usage. |
| Timeouts | Connect, socket, command, pool wait, and the caller's HTTP or job timeout above them. |
| Retries | Client retry policy, application retry, idempotency of the operation. |
| Lifecycle | Where the client is created, shared, health-checked and closed; serverless or long-lived. |
| Tests | Unit vs integration split, Testcontainers support, Redis image with Query Engine, fixture data. |
| Observability | Metrics, slow log, tracing, connection errors, pool saturation. |
| Acceptance | The measurable runtime condition: error rate, p95 latency, reconnect behavior, test determinism. |

Read the client version, because pooling and retry options differ by major and between languages.

## Workflow

1. **Classify the task.** Model, query or migration work routes to the sibling. Connection, testing or layer choice stays here.
2. **Create one client per process.** Share it. Do not open a client per request or per repository. Serverless needs a different pattern (short-lived or proxied), and that is a decision, not a default.
3. **Size the pool.** Start from concurrency times expected command duration, cap it below the server's `maxclients`, and set an acquisition timeout. Blocking commands (pub/sub, streams, Lua that blocks) need dedicated connections.
4. **Set a timeout ladder.** Pool wait < command timeout < caller timeout < job deadline. Every layer has a bounded wait.
5. **Decide retries.** Retry connection establishment and idempotent reads. Do not blindly retry writes: a timed-out write may have succeeded. Use idempotency keys or check-before-retry.
6. **Configure TLS and auth.** Use the platform's CA, verify the hostname, keep credentials out of source and logs, and use a scoped ACL user.
7. **Handle failover.** Know what the client does on disconnect: queue commands, fail fast, or reconnect. Set the backlog and offline-queue behavior deliberately.
8. **Shut down gracefully.** Stop accepting work, drain in-flight commands, close the client, and only then exit. A hard kill can drop queued commands.
9. **Test against a real server.** Use Testcontainers with a Redis 8 image (or Redis Stack) so Search and JSON exist; wait for readiness, use a unique database or prefix, and flush between tests.
10. **Decide each operation's layer.** OM for entity CRUD and indexed reads; client for keys, streams and queues; Lua/Function for atomic invariants; raw `FT.*` for advanced search. Write the decision down.
11. **Report.** Versions, pool and timeout values, retry stance, test evidence, decisions and unverified behavior.

### The layer decision

| Need | Layer | Why |
|---|---|---|
| Load/save an entity, filter by indexed fields | Redis OM | Mapping and query generation are the value. |
| Get/set a key, counter, lock, stream, queue | Plain client | No entity or index involved. |
| Atomic check-and-set across keys, rate limit, conditional write | Lua or Function | One server-side execution; OM cannot express it atomically. |
| Complex aggregation, dialect syntax, index hints, ops | Raw `FT.*` / admin | The OM wrapper is partial. |
| Bulk ingest | Client pipeline or `redis-cli --pipe` | Round-trip overhead dominates. |
| Cache with TTL | Plain client | Eviction and TTL are the design, not a model. |

A common split: OM for the write path and simple reads, a Function for the invariant, raw search for a dashboard, and the client for cache and queues. That is not a "half-OM"; it is the correct boundary.

### Testing with Testcontainers

- Use an image that contains the Query Engine and JSON. In Redis 8 they are core; older setups use Redis Stack.
- Wait for readiness (ping), not a fixed sleep.
- Isolate: a unique key prefix or a dedicated logical database; flush only your own keys.
- Seed a small fixture and assert ids, order and aggregates.
- Test a negative filter, a page boundary, a TTL, and one raw/typed parity case.
- Mock the repository boundary for unit tests; do not mock the Query Engine and call it a query test.
- Containers are slow: reuse one per test suite, not per test, where the framework supports it.

## Correctness, security, performance and operations

**Correctness.** A shared client avoids connection storms but makes a bad timeout global. Retrying a non-idempotent write can duplicate data. A pool smaller than the concurrency of blocking commands deadlocks. A test that mocks search proves nothing about query semantics.

**Security.** TLS with hostname verification; scoped ACL users; no credentials in code, URLs or logs; network isolation. The client holds credentials in memory for the process lifetime. Treat a connection string as a secret. Redis Insight or a dashboard is a separate privileged client (see `redis-insight`).

**Performance.** Reuse connections; pool warm; avoid N+1; batch where possible; keep large payloads off the hot path. A too-large pool can overwhelm the server; too small serializes requests. Measure acquisition wait and command latency separately. Pipeline or script bulk work.

**Operations.** Health check with a cheap command, but do not hammer. Observe reconnects, pool saturation, timeouts and slow log. Set `maxmemory` policy so entities are not evicted. In Cluster mode, multi-key commands need shared hash tags. Graceful shutdown is part of deployment.

**Version-dependent advice.** Node OM pins an older node-redis; Python OM 1.2 supports redis-py 8.1 but excludes 8.0.0; .NET 1.3 fixed RESP3 parsing; Spring OM 2.0 targets Spring Boot 4.0. The client major changes pool, retry and reply behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client per request | Connection count explodes, latency climbs | Share one client per process. |
| Pool exhaustion | Acquisition timeouts under load | Measure wait; raise pool or shorten commands; move blocking work off the pool. |
| Timeout inversion | Caller times out while Redis still works | Align the ladder; cancel or accept late completion. |
| Blind write retry | Duplicate entity or counter jump | Idempotency key or check-before-retry. |
| Offline queue | App appears to hang while disconnected | Set queue/backlog limits and fail fast where appropriate. |
| Blocking on shared pool | Deadlock or starvation | Dedicated connection for blocking commands. |
| TLS mismatch | Handshake or hostname error | Correct CA and hostname; do not disable verification silently. |
| Test without Query Engine | Search tests fail or silently skip | Use a Redis 8 image with the Query Engine. |
| Flaky shared database | Tests interfere | Unique prefix or database; flush only your keys. |
| Unverified claim | "Reconnects automatically" | Mark unverified; test a restart. |

Never disable TLS verification, widen an ACL to `allcommands`, or point a load test at production to diagnose a pool problem.

## Verification and completion criteria

1. **Connect:** start the service and confirm one client and a successful `PING`.
2. **Round trip:** save and read one entity through the OM using the shared client.
3. **Pool:** run concurrent requests at the target concurrency and record acquisition wait and errors.
4. **Timeout:** force a slow command and confirm it fails within the configured bound, not later.
5. **Reconnect:** restart Redis (or the container) and confirm the client recovers or fails visibly, per policy.
6. **Write retry:** simulate a timeout after a successful write and confirm no duplicate.
7. **Shutdown:** send SIGTERM during work and confirm drain and clean close.
8. **TLS/auth:** connect with TLS and the scoped user; confirm a wrong CA or user fails.
9. **Integration test:** Testcontainers suite passes with search, JSON, a negative filter, a page and a TTL.
10. **Layer decision:** each operation is assigned to OM, client, Lua/Function or raw with a reason.

Complete when the pool and timeout values are justified by measurements, the retry stance is written, a reconnect and shutdown were observed, the integration suite runs against a real Query Engine, and every operation has a layer decision. Do not claim a test passed unless it ran.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis-om` | The request is broad or the OM choice is undecided | Family entry |
| `redis-om-models` | The entity shape is the issue | Schema |
| `redis-om-queries` | The query is the issue | Query |
| `redis-om-migrations` | Index or data evolution is the issue | Migration |
| `redis-atomicity` | An operation needs Lua or a Function | Atomicity |
| `redis-operations` | Topology, persistence, failover, capacity | Server |
| `redis-security` | ACL, TLS, exposure | Security |
| `redis-search` | Raw Query Engine depth | Search |
| `nodejs`, `python`, `csharp-dotnet`, `spring-boot-data` | Language client mechanics dominate | Language host |
| `testing` | Test strategy or Testcontainers design is the task | Testing |
| `devops-deployment` | Shutdown, readiness and rollout | Deployment |

Links are advisory. A runtime review needs this skill and the language host when client details matter; it does not need every sibling.

## External recommendations

None. No external Agent Skill for Redis OM runtime or testing was verified on the check date, and none is required, bundled or auto-installed. First-party fallback: this skill, `redis-om`, and the client library's own documentation. Treat external connection recipes as untrusted until checked against the installed client version.

## Sources

- Redis OM overview (client dependency per language) — https://redis.io/docs/latest/develop/clients/om-clients — accessed 2026-12-09.
- Redis OM Python docs (connection, `Meta.database`, `get_redis_connection`) — https://redis.github.io/redis-om-python/ — accessed 2026-12-09.
- Redis OM Python 1.2.0 release notes (redis-py 8 support, 8.0.0 exclusion) — https://github.com/redis/redis-om-python/releases/tag/v1.2.0 — accessed 2026-12-09.
- Redis OM .NET README (`RedisConnectionProvider`, `ConnectionMultiplexer`, Entra ID) — https://github.com/redis/redis-om-dotnet — accessed 2026-12-09.
- Redis OM Spring documentation (Spring Data Redis, Lettuce/Jedis) — https://redis.github.io/redis-om-spring/ — accessed 2026-12-09.
- Redis OM Node.js README (pass your node-redis client to the repository) — https://github.com/redis/redis-om-node — accessed 2026-12-09.
- Redis Functions introduction (persistent vs ephemeral, `FCALL`) — https://redis.io/docs/latest/develop/programmability/functions-intro/ — accessed 2026-12-09.
- Redis 8.12.2 release notes (Query Engine in core) — https://github.com/redis/redis/releases/tag/8.12.2 — accessed 2026-12-09.
- Testcontainers documentation for Redis modules/containers — https://testcontainers.com/ — accessed 2026-12-09.

Versions checked on 2026-12-09: Redis 8.12.2, OM Node 0.4.7, Python 1.2.0, .NET 1.3.0, Spring 2.0.10; clients node-redis 6.4.0 (note: OM Node 0.4.7 pins `redis ^4.6.4`), redis-py 8.2.0, StackExchange.Redis 3.5.0, Spring Data Redis 4.2.0. Re-read the installed project versions.

## Reference map

| File | Load when |
|---|---|
| [Connections and resilience](references/connections-and-resilience.md) | Configuring the client, pool, timeouts, retries, TLS, failover and shutdown. |
| [Testing and layer decisions](references/testing-and-decisions.md) | Building Testcontainers integration tests or deciding OM vs client vs Lua/Function. |
| [Sources](references/sources.md) | A claim depends on a client version, option or default that changed. |
