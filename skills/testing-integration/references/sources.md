# Integration-testing sources and version gates

## When to load this reference

Load when an integration claim depends on a database, broker, container tool, runner or image version, or when recording the environment behind a test result. Read the installed versions and image digests first; the documentation describes upstream behaviour, not the project's environment.

## 1. Primary sources

| Source | Supports | Date |
|---|---|---|
| [Testcontainers for Node.js containers](https://node.testcontainers.org/features/containers/) | Container lifecycle, ports, waits, networking | Accessed 2026-12-07 |
| [Testcontainers PostgreSQL module](https://node.testcontainers.org/modules/postgresql/) | Database container configuration | Accessed 2026-12-07 |
| [Testcontainers Redis module](https://node.testcontainers.org/modules/redis/) | Cache container configuration | Accessed 2026-12-07 |
| [Testcontainers Kafka module](https://node.testcontainers.org/modules/kafka/) | Broker container configuration | Accessed 2026-12-07 |
| [Testcontainers guides](https://testcontainers.com/guides/) | Language-independent concepts | Accessed 2026-12-07 |
| [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/) | Health checks and dependency ordering | Accessed 2026-12-07 |
| [Docker Compose services](https://docs.docker.com/reference/compose-file/services/) | `healthcheck`, `depends_on` and service config | Accessed 2026-12-07 |
| [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) | Isolation levels, commits, DDL and visibility | PostgreSQL 19; accessed 2026-12-07 |
| [Vitest guide](https://vitest.dev/guide/) | Setup, hooks, timeouts and isolation | Accessed 2026-12-07; anchor 5.1.2 |
| [Jest configuration](https://jestjs.io/docs/configuration) | Setup, teardown, workers and timeouts | Accessed 2026-12-07; anchor 30.5.2 |
| [Jest setup and teardown](https://jestjs.io/docs/setup-teardown) | Hook ordering and async cleanup | Accessed 2026-12-07 |
| [IntegrationTest](https://martinfowler.com/bliki/IntegrationTest.html) | Boundary definition | Accessed 2026-12-07 |
| [12factor: dev/prod parity](https://12factor.net/dev-prod-parity) | Environment fidelity | Accessed 2026-12-07 |
| [12factor: disposability](https://12factor.net/disposability) | Graceful shutdown and cleanup | Accessed 2026-12-07 |

## 2. Version gates

| Claim | Gate | Fallback |
|---|---|---|
| Container module names and options | Installed Testcontainers for Node.js version | Read the installed module page; do not copy a newer example |
| Wait strategy behaviour | Installed container library and image | Use an explicit health check or query with a deadline |
| Compose health check and startup order | Installed Compose version and file format | Use the test harness to wait directly |
| Transaction rollback isolates the test | Database engine, driver and connection handling | Verify with a deliberate commit; otherwise truncate or schema-isolate |
| DDL is transactional | Engine and statement type | Assume it commits unless verified; isolate at schema level |
| Broker readiness and delivery semantics | Installed broker and client versions | Wait for subscription readiness; use unique consumer groups |
| Runner hooks and worker isolation | Installed runner major | Read the installed hook documentation; do not assume file-level isolation equals data isolation |
| Managed ephemeral database behaviour | Cloud provider and engine version | Run a smoke test; record the difference from local |
| Sandbox API behaviour | Provider test-mode documentation | Contract-test the assumed shape; record the limit |

Verified anchors at authoring (2026-12-07): Vitest 5.1.2, Jest 30.5.2, MSW 3.0.9. Image tags and database versions must come from the project, not from these anchors.

## 3. Claim-to-source map

| Claim | Source | Guard |
|---|---|---|
| Wait for readiness, not a fixed sleep | Compose startup order and Testcontainers containers | Use the signal the test actually needs |
| Rollback is not isolation for committing code | PostgreSQL isolation docs | Verify with a second connection |
| DDL may commit or lock | PostgreSQL isolation docs and engine behavior | Prefer schema isolation for migrations |
| Pin image tags or digests | Testcontainers containers and Compose services | Record the resolved digest |
| Containers need explicit cleanup | Testcontainers containers | Register teardown before startup |
| A real broker is needed for delivery semantics | Broker module docs and client docs | An in-memory emitter is not a broker |
| Runner hooks do not isolate data | Runner configuration docs | Isolate rows, schemas and queues separately |
| Sandbox is not production fidelity | Provider test-mode docs | Document rate limits and eventual consistency |

## 4. How to use sources

1. Read image tags, client versions and migration revisions from the repository.
2. Match the documentation to the installed major before copying an API.
3. Record the image digest, service version and access date with the test evidence.
4. Prefer observed dependency behaviour when docs and environment disagree; report both.
5. Do not cite a startup time, flake rate or throughput number the project has not measured.
6. Re-check wait strategies and client semantics after an image or library upgrade.

## 5. What this skill does not source

- It does not claim a specific integration suite was run.
- It does not prescribe Docker, a cloud provider, an ORM or a broker.
- It does not replace the database, broker or container vendor's own operational documentation.
- It does not own CI job wiring, sharding or artifact policy; that belongs to the pipeline skill.

## Sources

- Testcontainers for Node.js, *Containers* (accessed 2026-12-07): https://node.testcontainers.org/features/containers/
- Testcontainers for Node.js, *PostgreSQL module* (accessed 2026-12-07): https://node.testcontainers.org/modules/postgresql/
- Testcontainers for Node.js, *Redis module* (accessed 2026-12-07): https://node.testcontainers.org/modules/redis/
- Testcontainers for Node.js, *Kafka module* (accessed 2026-12-07): https://node.testcontainers.org/modules/kafka/
- Testcontainers, *Guides* (accessed 2026-12-07): https://testcontainers.com/guides/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07): https://docs.docker.com/compose/how-tos/startup-order/
- Docker, *Compose services reference* (accessed 2026-12-07): https://docs.docker.com/reference/compose-file/services/
- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07): https://www.postgresql.org/docs/current/transaction-iso.html
- Vitest, *Guide* (accessed 2026-12-07): https://vitest.dev/guide/
- Jest, *Configuration* (accessed 2026-12-07): https://jestjs.io/docs/configuration
- Jest, *Setup and Teardown* (accessed 2026-12-07): https://jestjs.io/docs/setup-teardown
- Martin Fowler, *IntegrationTest* (accessed 2026-12-07): https://martinfowler.com/bliki/IntegrationTest.html
- 12factor.net, *Dev/prod parity* (accessed 2026-12-07): https://12factor.net/dev-prod-parity
- 12factor.net, *Disposability* (accessed 2026-12-07): https://12factor.net/disposability
