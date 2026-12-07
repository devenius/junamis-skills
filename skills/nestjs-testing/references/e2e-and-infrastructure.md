# E2E and infrastructure

## When to load this reference

Load when writing HTTP E2E tests for a NestJS app, choosing adapter-specific request injection, provisioning a database or broker, isolating test data, or checking that the test bootstrap matches production.

## 1. Bootstrap parity table

The E2E app must reproduce every global setting that changes the public contract.

| Bootstrap setting | Why the test must mirror it | Evidence |
|---|---|---|
| Global prefix and versioning | Paths and version selection are part of the contract | Request the same URL production serves |
| `ValidationPipe` | `transform`, `whitelist`, `forbidNonWhitelisted` change accepted input and error shape | Valid, invalid and unknown-property cases |
| Global filters | Error envelope, status mapping and redaction | Assert production envelope, not a raw exception |
| Global interceptors | Serialization, logging context, timeouts | Assert the response the client receives |
| Global guards | Authentication and authorization order | Keep at least one real-guard denial case |
| Cookie parser, CORS, body limits | Headers, credentials and rejection behaviour | Assert headers and oversized-body response |
| Serialization and `ClassSerializerInterceptor` | Excluded fields must stay excluded | Check the payload for absent fields |
| Adapter | Express, Fastify and Node adapter differ in request/response APIs | Use the production adapter in the test |

A test that boots a bare `AppModule` without these settings can pass while production rejects valid DTOs or returns a different error body. Reproduce the gap with a failing test before changing the test harness.

## 2. Adapter-aware HTTP

| Adapter | App creation | Send request | Required wait |
|---|---|---|---|
| Express (default) | `moduleRef.createNestApplication()` | `request(app.getHttpServer()).get('/path')` | `await app.init()` |
| Fastify | `createNestApplication<NestFastifyApplication>(new FastifyAdapter())` | `app.inject({ method, url, payload, headers })` | `await app.init()` then `await app.getHttpAdapter().getInstance().ready()` |
| Node adapter | `createNestApplication<NestNodeApplication>(new NodeAdapter())` | `app.inject(...)` | `await app.init()` |
| Microservice | `createNestMicroservice(options)` | Transport client or in-memory transporter | `await app.init()` and transport-specific readiness |

Notes:

- Without an explicit adapter, the testing module creates an Express application. If `@nestjs/platform-express` is absent, the test fails even when production uses Fastify.
- `compile()` does not create an HTTP adapter, so `HttpAdapterHost.httpAdapter` is undefined until `createNestApplication()`.
- Fastify's `inject()` avoids binding a port and is faster than a real listener; use a real listener only when the test needs network-level behaviour.
- Supertest provides request and response assertions; keep explicit assertions on status, headers and parsed body.
- Add `app.close()` in `afterAll`. For Fastify, close after the last injection; for a listening server, await the close before the next file binds the port.

## 3. Database isolation choices

| Strategy | Speed | Handles commits and DDL | Parallel-safe | Limits |
|---|---|---|---|---|
| Transaction rollback per test | Fast | No; a committed transaction escapes the rollback | Yes with a connection per worker | Code that opens its own connection or commits |
| Truncate between tests | Medium | Yes | Needs per-worker ordering | Locks, sequences, foreign keys and cost |
| Schema per worker | Medium | Yes | Yes | Migration cost and search path |
| Container per suite or worker | Slow start | Yes | Yes | Ports, memory and image pull time |
| Shared fixed database | Fast | Yes | No | Order dependence and cross-test interference |

Rules:

- Run the real migration command against the test database. A schema created by `synchronize: true` does not prove migrations.
- Give each worker its own schema, database or container. Do not rely on file ordering.
- Use unique keys per test; never assert an auto-increment value or insertion order.
- Create data through factories or explicit SQL, not shared seed rows that tests mutate.
- Test tenant isolation with two tenants and a query that must return only one tenant's rows.
- Stop the container and remove volumes in `afterAll`, including when a test fails.

## 4. Container checklist

- Pin an image tag or digest; do not rely on `latest`.
- Wait on a readiness probe (port, query, health endpoint), not a fixed sleep.
- Bound startup with a timeout and a clear failure message that names the missing dependency.
- Reuse one container per suite where possible; reset state between tests.
- Map ports dynamically to avoid clashes in parallel CI.
- Capture container logs on failure and attach them to the test report.
- Never point a container at production data, credentials or a shared staging network.

For brokers, assert the semantics rather than the client call: delivery, acknowledgement, retry, dead-letter and duplicate handling. For Redis-backed queues, flush the test database between suites and use a unique prefix per worker.

## 5. Test data and time

| Input | Control | Assertion |
|---|---|---|
| Identity | Synthetic users per test | No real email, token or customer record |
| Tenant | Explicit tenant factory | Cross-tenant read and write are denied |
| Clock | Injected clock or fake timers | Expiry, retry delay and scheduled work use controlled time |
| IDs | Injected generator or deterministic sequence | Idempotency and duplicate handling are reproducible |
| Randomness | Seeded or injected source | Failures are repeatable |
| Files | Temp directory or object-storage container | Cleanup does not touch the repository |
| Secrets | Ephemeral test values | No secret in fixtures, logs or snapshots |

Freeze time only around the code that reads it, and restore the clock before awaiting real timers or network operations. A global frozen clock is a common cause of timeouts in unrelated tests.

## 6. Queue and broker tests

- Unit-test the job handler with a fake job and explicit data.
- Integration-test through the real queue client and a real or faithful broker: enqueue, consume, acknowledge and observe the terminal state.
- Assert idempotency by delivering the same job or idempotency key twice and checking one effect.
- Exercise retry with a handler that fails a known number of times, then assert attempt count and backoff without waiting for real delays.
- Exercise the dead-letter or failed state with a terminal failure and assert the stored reason.
- Drain workers and close queue connections in `afterAll`; a live worker keeps the process alive.

## 7. E2E report template

Record:

- exact command, runner version, adapter and Nest major;
- database and broker image/version, migration command and isolation strategy;
- cases covered: success, validation failure, unauthenticated, forbidden, wrong tenant, not-found, conflict and dependency failure;
- bootstrap parity items checked;
- container logs or query evidence for a failure;
- what was not run and which risk remains.

## Sources

- NestJS, *Testing* (Nest 12 docs; E2E setup, adapter notes, `createNestApplication`, `app.close`; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/testing
- NestJS, *HTTP adapters* (Nest 12 docs; Express, Fastify and Node adapter behaviour; accessed 2026-12-07): https://docs.nestjs.com/http/performance
- NestJS, *Validation* (Nest 12 docs; global pipe options that E2E must mirror; accessed 2026-12-07): https://docs.nestjs.com/techniques/validation
- NestJS, *Queues* (Nest 12 docs; BullMQ producers, consumers and job options; accessed 2026-12-07): https://docs.nestjs.com/techniques/queues
- Testcontainers for Node.js, *Introduction* (container lifecycle and wait strategies; accessed 2026-12-07): https://node.testcontainers.org/
- PostgreSQL, *Transaction Isolation* (version-dependent; accessed 2026-12-07): https://www.postgresql.org/docs/current/transaction-iso.html
- Supertest, *README* (v7 API; accessed 2026-12-07): https://github.com/ladjs/supertest
- Fastify, *Testing* (injection API; accessed 2026-12-07): https://fastify.dev/docs/latest/Guides/Testing/
