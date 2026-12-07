# Provisioning real dependencies

## When to load this reference

Load when choosing how an integration test obtains its database, broker, cache, server or third-party dependency, or when setup is slow, unavailable in CI or drifting from production. It compares fidelity, cost and isolation; it does not teach a specific container library's API.

## 1. Decision sequence

Work down this list and stop at the first option that preserves the risk:

1. Can an in-process server or router exercise the same application semantics? Use it.
2. Is there an embedded engine with the same version and extensions? Use it.
3. Can a real engine be reached through a temporary schema or database? Use it.
4. Can a container run per worker or per suite with a pinned image? Use it.
5. Can CI provide a service container or ephemeral managed instance? Use it.
6. Is a provider sandbox the only way to see the real API behaviour? Use it, with documented limits.
7. Is the only option a shared environment? Stop; get explicit approval and restrict to read-only cases.

The highest-fidelity option is not automatically right. A container that cannot start in CI is worse than an in-process server that exercises the same middleware.

## 2. Comparison

| Option | Detects | Misses | Startup | Cleanup | Use when |
|---|---|---|---|---|---|
| In-process HTTP app | Routing, middleware, validation, serialization, status | Network, proxy, TLS, deployment config, real timeouts | Milliseconds | Process memory only | Handler and API contracts |
| Embedded database | SQL subset, schema, basic transactions | Engine-specific types, extensions, concurrency | Fast | Temp directory | Local or small suites on a compatible engine |
| Container per worker | Engine version, extensions, isolation, real protocol | Managed-service configuration, network topology | Seconds to minutes | Container and volume removal | Database, broker and cache risk |
| Container per suite | Engine and protocol | Cross-test isolation unless serial | Seconds | Container removal | Read-only or deliberately serial suites |
| CI service container | Engine and real CI networking | Local parity and lifecycle outside the job | Job startup | Platform-managed | Pipelines with a service block |
| Managed ephemeral instance | Managed engine, extensions, IAM | Cost and provisioning delay | Tens of seconds to minutes | Explicit deletion | Cloud-specific behaviour |
| Provider sandbox | Real request/response and auth | Rate limits, eventual consistency, sandbox-only paths | External | External retention | Third-party integration |
| Shared fixed environment | Almost nothing deterministic | Isolation, safety, reproducibility | Fast | None | Never for mutation tests |

## 3. Containers

### Principles

- Pin a tag or digest. A floating tag makes the dependency change without a commit; record the resolved digest in failure output.
- Expose only the ports the test needs. Let the platform assign host ports where possible to avoid clashes.
- Wait on a readiness signal, not a fixed delay. A mapped port does not mean the process accepts queries.
- Scope the container to a worker or suite deliberately. Per-test containers are usually too slow; per-suite containers need data isolation.
- Remove containers and anonymous volumes on success and failure. Orphan cleanup is part of the harness.
- Give the container a memory and CPU budget; CI runners are smaller than laptops.
- Cache images in CI and record the registry, tag and digest.

### Container lifecycle

| Phase | Action | Evidence |
|---|---|---|
| Create | Pin image, env, ports, volumes and command | Image digest and configuration in the report |
| Start | Launch and register cleanup immediately | Container ID captured |
| Ready | Poll health, port, log or query with a deadline | The signal and elapsed time |
| Use | Connect with a client configured for the test | Version and connection target |
| Stop | Close clients, then stop the container | Cleanup log |
| Remove | Remove container and volumes; verify absence | Residue check |

Register teardown before starting the dependency. If startup fails halfway, the cleanup path must still run.

### Wait strategies

| Signal | Good for | Limit |
|---|---|---|
| Health endpoint | HTTP services with a health route | The route must reflect real readiness, not just process start |
| TCP port | Protocols without health checks | Open port may precede schema or consumer readiness |
| Log line | Databases and brokers with a ready message | Log format changes between versions; anchor the pattern to the pinned image |
| Query or command | Databases | Requires a client and credentials; useful as a final check |
| Management API | Brokers | API may be ready before data-plane consumers |
| Migration completion | Application schemas | Must run after the database is ready |

Always set an overall deadline and an interval. On expiry, include the last logs and the signal that never appeared.

## 4. CI service containers and managed instances

- Declare the service in the job with the same image digest the local harness uses, or document why they differ.
- Expose the service on a hostname the job can resolve; do not hard-code `localhost` across job and container boundaries.
- Provide credentials through the platform's secret mechanism, not the repository. Use ephemeral, least-privilege identities.
- Wait for the service to become healthy; the job scheduler starting the container is not readiness.
- Tear down or let the platform destroy the service, and verify that no data survives between jobs.
- Managed ephemeral databases need a create-and-delete owner, a cost guard and a cleanup path for cancelled jobs.

Do not assume a CI service behaves like a local container: networking, CPU, disk, clock and image cache differ.

## 5. In-process and embedded options

- An in-process HTTP app exercises the real router, middleware and serializer without a network hop. It does not prove TLS, proxy behaviour, connection reuse or deployment configuration.
- An embedded database is useful only when its engine and version match production closely enough for the SQL under test. Extension, collation and concurrency differences are common.
- An in-memory cache is not a cache server: eviction, TTL, serialization and multi-instance behaviour differ. Use a real server when those are the risk.
- An in-process broker fake may prove application wiring but not delivery semantics. Use a real broker for acknowledgement, redelivery and dead-letter behaviour.

State the fidelity limit in the test report. "Integration" without a named real boundary is just a larger unit test.

## 6. Third-party sandboxes

- Use the provider's test mode, separate credentials and a clearly labelled environment.
- Expect rate limits, eventual consistency and sandbox-only endpoints. Do not treat sandbox success as production proof.
- Make the suite skip visibly when credentials are absent, and report the uncovered risk rather than a pass.
- Clean up created remote objects when the API allows; otherwise record the retention and cost.
- Keep a contract or recorded-response test for the provider shape so the default gate does not require the network.

## 7. Version and evidence record

Record for every provisioned dependency:

| Field | Example |
|---|---|
| Kind and image | `postgres`, tag or digest |
| Client and version | driver and ORM versions from the lockfile |
| Configuration | Extensions, charset, timezone, flags that affect behaviour |
| Startup signal | Health check, log pattern or query |
| Isolation | Schema, database, transaction or truncation |
| Migration revision | Applied version and direction |
| Cleanup result | Resources removed or retained, with reason |
| Duration | Setup, test and teardown separately |

A reviewer should be able to recreate the environment from this record and the committed configuration.

## 8. Anti-patterns

- Using `latest` because pinning "slows upgrades".
- Starting a container inside every test.
- Sleeping for a fixed number of seconds instead of waiting for readiness.
- Sharing one database across parallel workers without unique data.
- Treating a sandbox as production fidelity.
- Requiring Docker for the default gate with no documented fallback.
- Leaving volumes, schemas or queues behind after a failed run.
- Hiding a missing dependency behind a skip.

## Sources

- Testcontainers for Node.js, *PostgreSQL*, *Redis* and *Kafka* modules (accessed 2026-12-07; module-specific configuration): https://node.testcontainers.org/modules/postgresql/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07; health checks and dependency ordering): https://docs.docker.com/compose/how-tos/startup-order/
- Docker, *Compose services reference* (accessed 2026-12-07; `healthcheck`): https://docs.docker.com/reference/compose-file/services/
- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07): https://www.postgresql.org/docs/current/transaction-iso.html
