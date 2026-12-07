---
name: nestjs-testing
description: "Design NestJS-specific tests with TestingModule, provider and enhancer overrides, adapter-aware E2E requests, real containers, deterministic async, gateways and shutdown. Use when deciding which test level proves a NestJS behavior, fixing tests that mock away SQL or validation, isolating databases and timers, or reproducing a production-only bootstrap difference. Does not own generic test strategy, load testing or tool installation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS testing

A NestJS test proves something only when it runs the part of the Nest graph that can fail. `TestingModule` makes it easy to build a graph that is smaller than production — and just as easy to build one that no longer resembles production. Choose the level from the risk, construct the smallest honest module, mirror the real bootstrap, isolate state, and close every app.

## Purpose and activation

Activate when the task is to:

- add or repair unit tests for a service, guard, pipe, interceptor or filter with injected dependencies;
- test a request-scoped or transient provider, or supply a request context to a scoped consumer;
- override one provider or globally registered enhancer without disabling security for the whole suite;
- write HTTP E2E tests with Supertest or adapter-native injection on Express, Fastify or the Node adapter;
- run migrations and queries against a disposable database, or a consumer against a real broker;
- reproduce a test that passes with mocked repositories but fails against real SQL, validation or serialization;
- test scheduled work, retries, duplicate delivery, gateway connections or shutdown behaviour;
- diagnose open handles, leaked timers, port clashes and order-dependent failures in a NestJS suite.

Outcome: a risk-to-level map, a minimal testing module with explicit overrides, bootstrap parity where the contract matters, isolated data and time, failure and denial cases, and a report of the exact commands that ran.

## When not to use

- The question is the overall test pyramid, coverage policy, fixture strategy or CI topology: use `testing` (planned) and its capabilities.
- The task is generic unit-test or test-double mechanics with no NestJS wiring: use `testing-unit` (planned).
- The task is a browser journey through the UI: use `testing-end-to-end` (planned) or the framework's E2E skill.
- The task is load, stress or capacity testing: use `testing-load` (planned) or `performance-capacity` (planned); a slow endpoint is `backend-performance`.
- The task is installing or configuring Jest, Vitest, SWC, ts-jest or Supertest: use the official tool documentation; this skill adapts an existing harness.
- The task is schema, migration or query design: use `database` and `database-migrations`; this skill only provisions and isolates the test database.
- The task is authentication or authorization design: use `authentication` and `authentication-authorization`; this skill proves the resulting allow and deny paths.
- Tests would point at production or a shared staging database: stop; isolation is a prerequisite, not a tuning choice.

## Project discovery

Record evidence before choosing a level or writing a module:

1. **Versions.** Installed `@nestjs/core` and `@nestjs/testing` majors (`node -p "require('@nestjs/core/package.json').version"`), Node.js, TypeScript, runner, assertion library and HTTP assertion library. Newly generated Nest projects use Vitest by default with ESM; do not assume Jest, and keep the testing APIs runner-agnostic.
2. **Adapter and bootstrap.** Express, Fastify or the Node adapter; global prefix, versioning, `ValidationPipe` options, global filters, interceptors, serializers and shutdown hooks in the real bootstrap. The test app must reproduce these where the contract depends on them.
3. **Test topology.** Unit, integration and `test/*.e2e-spec` layout; shared module helpers; global setup and teardown; coverage thresholds; CI services and container support.
4. **Infrastructure.** Database engine and driver, migration command, transaction support, broker and Redis availability, and whether schema-per-worker or container-per-suite is already used.
5. **Existing seams.** Repository interfaces, injected clocks and ID generators, outbox or queue abstractions, and any module that imports the full `AppModule` into a unit test.
6. **Failure history.** Open handles, leaked intervals, port clashes, tests that pass alone but fail together, and retries that hide flakiness.
7. **Acceptance.** The behaviours to prove, the denial and fault paths that matter, and what can only be checked against a deployed environment.

If the runner, Nest major or adapter cannot be established where the advice depends on it, report the missing evidence rather than presenting a conditional guess as verified.

## Workflow

1. **Map risks to levels.** List the changed services, controllers, guards, consumers and gateways with their success, denial and failure paths. Mark each as covered, untested, or falsely covered by a mock.
2. **Baseline the suite.** Run the focused suite and record pass/fail, duration and order dependence before editing. Keep the project's existing command contract.
3. **Choose the cheapest honest level.** Use the table below. Put branching policy in plain unit tests, framework wiring in a small `TestingModule`, persistence and broker semantics against real infrastructure, and only the public contract in E2E.
4. **Construct the smallest module.** Provide the class under test and only the dependencies it needs. Use `Test.createTestingModule({ providers, controllers, imports })`, override external boundaries explicitly, and do not import `AppModule` to test one service.
5. **Override deliberately.** Use `overrideProvider`, `overrideGuard`, `overrideInterceptor`, `overrideFilter`, `overridePipe` or `overrideModule` with `useValue`, `useClass` or `useFactory`. Prefer a narrow fake over a global switch-off. For a global `APP_GUARD`, the production registration must use `useExisting` for the override to target the provider.
6. **Handle scope and context.** `compile()` returns a module for static instances through `get()`; use `resolve()` for request-scoped or transient providers. Supply a stable context with `ContextIdFactory.create()` and a spy on `getByRequest` when a test needs the instances created for one request. Remember that lifecycle hooks do not run for request-scoped classes.
7. **Mirror the real HTTP path when the contract matters.** Create the app with `createNestApplication()`, `await app.init()`, and apply the production global prefix, versioning and pipes. Use the production adapter: Fastify needs its adapter plus `getHttpAdapter().getInstance().ready()` and `app.inject()`; the default test app otherwise creates an Express application.
8. **Use real infrastructure where the risk is real.** Run the real migration command, pin container images, wait on readiness rather than sleeping, and test SQL constraints, transactions and serialization against the engine in use. A mocked repository cannot prove them.
9. **Isolate data, time and identity.** Give each test its own rows or schema, control clocks, IDs and randomness, and free time explicitly. Reset fakes and module-level state between tests.
10. **Close and drain.** Call `await app.close()` in `afterAll`, clear intervals, unsubscribe clients and stop containers. Closing runs shutdown hooks but does not by itself terminate the Node.js process.
11. **Add failure and security cases.** Cover validation failure, unauthenticated, forbidden, wrong tenant, not-found, conflict, duplicate delivery, timeout and shutdown where relevant.
12. **Prove the test can fail.** Break the behaviour once, observe the intended test fail, then restore. Run the file in isolation, with the full suite, repeatedly, and at the CI worker count.
13. **Report.** State the commands, environment, levels chosen, cases added and gaps that remain. Never claim a suite passed unless it ran.

### Test-level selection

| Level | Constructs | Proves | Avoid when |
|---|---|---|---|
| Plain unit | `new Service(fakes)` or a tiny `TestingModule` | Branching policy, mapping, validation rules, guard decisions | Framework order, pipes, serialization or SQL is the risk |
| Nest unit | `TestingModule` with one provider and explicit fakes | DI wiring, scope resolution, provider contracts | The full request lifecycle is the behaviour |
| Integration | Real database, repository, migrations and transaction boundary | SQL, constraints, transactions, ORM mapping, tenant filters | A pure function can prove the same rule |
| HTTP E2E | Real Nest app, production adapter, Supertest or `inject` | Routing, pipes, guards, filters, interceptors, serialization, status and error shape | The behaviour is already proven at a lower level |
| Consumer/gateway | Real or faithful broker/client, Nest lifecycle | Delivery, retry, idempotency, handshake auth, rooms, disconnect cleanup | The logic is a pure handler with no transport semantics |
| Boot/shutdown | `createNestApplication()` plus `close()`/signals | Lifecycle hooks, drain, health and readiness wiring | No lifecycle or connection state is involved |

Do not duplicate the same assertion at every level. A thin E2E path plus focused unit and integration tests usually beats an E2E test for every branch.

### TestingModule rules

- `compile()` is asynchronous; `get()` retrieves static instances and `resolve()` retrieves scoped ones. `resolve()` returns an instance from its own DI sub-tree, so repeated calls are not reference-equal.
- `useMocker()` supplies a fallback for otherwise missing dependencies. It cannot auto-mock `REQUEST` or `INQUIRER`; override those explicitly.
- Module overrides match by reference. Pass the same dynamic module object the application registered; calling `register()` again creates a different object and the override silently misses.
- A `TestingModule` compiled without `createNestApplication()` has no HTTP adapter, so `HttpAdapterHost.httpAdapter` is undefined. Create the app when the test needs adapter services.
- `CapturingLogger` and `setLogger()` allow assertions on structured logs without printing them. Capture only the levels the test needs and clear between cases.
- Do not share one mutable testing module across unrelated tests. Rebuild per suite and keep fakes stateless or reset them.

## Correctness, security, performance and operability

**Correctness.** Assert observable outcomes: return values, HTTP status and body, persisted rows, emitted messages and visible errors. Assert both the new state and the absence of the wrong state. Use the mutation check rather than coverage percentage as evidence.

**Security.** Never override authentication or authorization globally to make a suite green. Override one guard in one module, keep a dedicated E2E path that exercises the real guard, and add denied and cross-tenant cases. Tests must not contain real credentials, production tokens or customer data.

**Performance.** Keep unit tests fast and reserve containers and real brokers for integration risk. Reuse a container per suite where the runner supports it, but never trade isolation for speed. Remove sleeps and measure duration rather than guessing.

**Operability.** Failures must be diagnosable: name the scenario, capture the container log or failing query, and record the seed and command. A retry is triage, not a fix. Quarantine a flaky test only with an owner and a fix date.

**Version-dependent behaviour.** Nest majors, the default runner, adapter constructors, override tokens and testing utilities change. Verify against the installed packages before copying an example; state the minimum version when recommending a newer API.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unit test imports `AppModule` | Slow start, unrelated infrastructure errors | Build a minimal module with only the class and its fakes |
| Mocked repository claimed as SQL coverage | Test passes while migrations or constraints fail in production | Add an integration test against the real engine and migration command |
| Guard disabled for all tests | No denial path remains, security regression ships | Override one provider per module; keep a real-guard E2E denial case |
| E2E uses a different bootstrap | Valid DTOs rejected or error shape differs in production | Apply the same prefix, versioning, pipes, filters and adapter; reproduce with a failing test |
| Shared database or schema | Passes alone, fails together or in parallel | Transaction rollback, truncation or schema per worker; remove order dependence |
| Open handles or hanging CI | Runner does not exit, Jest reports leaked handles | `await app.close()`, clear intervals, stop clients, close pools and containers |
| Request-scoped override misses | `get()` cannot retrieve the instance or context is wrong | Use `resolve()` with a known `ContextIdFactory` context; spy on `getByRequest` |
| Fake timers leak or interleave | Later tests fail near scheduled work | Install per test, advance explicitly, restore in `afterEach` |
| Gateway tested by direct method call | Handshake, guards, rooms and disconnect are unproven | Connect a real client and exercise connect, message, room isolation and disconnect |
| Queue consumer only unit-tested | Retry, duplicate delivery and DLQ behaviour differs in production | Run a real or faithful broker integration with duplicate and terminal-failure cases |
| Assertions on internal calls | Refactor breaks tests without changing behaviour | Assert response, persisted state, emitted event or visible outcome |
| Retry-masked flakiness | CI green only because failed tests are retried | Capture the first failure with seed and logs, fix the cause, report residual flake |
| Production or staging target | Tests mutate shared data | Stop; require an isolated environment and synthetic identities |
| Blocked or unverified work | Missing container, adapter or runner capability | State the uncovered risk and the highest-fidelity fallback; do not call it passed |

## Verification and completion criteria

Run the commands that exist in the project and report results separately:

- focused run for each changed file, for example the project's `test <path>` or `vitest run <path>` script;
- full suite, type check and lint;
- integration run with the real database or broker, including the real migration command;
- repetition in isolation, with the file and at the CI worker count, in randomized order where supported;
- mutation check: one deliberate behaviour break observed to fail the intended test;
- E2E parity check: the same global prefix, versioning, pipes, filters and adapter as production;
- leak check: the runner exits without open handles or forced termination.

Complete when:

- every high-harm risk has a named level that can actually detect it;
- each testing module is minimal and every override is explicit and justified;
- the E2E path reproduces production bootstrap where the contract depends on it;
- databases, brokers, files, clocks and IDs are isolated and deterministic;
- at least one denied path and one fault path are covered where the risk exists;
- gateways, consumers and shutdown are exercised through the real lifecycle where relevant;
- the new tests fail against broken behaviour and pass against the fix;
- every app, client, timer and container is closed, and no secret or real customer data appears in fixtures or logs;
- the commands that ran are recorded, and anything unrun is marked unverified.

## Related first-party skills

Load only what the task needs; this capability is independently usable.

- `nestjs` — family entry point and stack discovery when the test question is broad.
- `nestjs-architecture` — provider graph, module boundaries and DI seams that tests must respect.
- `nestjs-controllers` — DTO, pipe, serialization and error-shape behaviour to assert at the HTTP edge.
- `nestjs-security` — guard, filter and authentication order, and the risk of global overrides.
- `nestjs-persistence` — repository boundaries, migrations and transaction isolation for integration tests.
- `nestjs-workers` — queue and scheduler lifecycle, retries, idempotency and drain tests.
- `nestjs-realtime` — gateway handshake, rooms, disconnect cleanup and real client tests.
- `nestjs-deployment` — bootstrap parity, health checks and graceful shutdown.
- `backend-testing` — backend layer selection, fixtures, containers and fault injection.
- `testing` (planned), `testing-unit` (planned), `testing-integration` (planned), `testing-end-to-end` (planned) — generic strategy, level design and CI policy; apply this skill for NestJS mechanics.
- `testing-test-data` (planned) — deterministic fixtures and isolation; report the gap if unavailable.
- `testing-contract` (planned) — OpenAPI and message contract drift.
- `database`, `database-migrations` — schema and migration safety for test databases.
- `typescript`, `nodejs` — typed fakes, module resolution and process behaviour.

## External recommendations

None for this capability. The `nestjs` family records an optional `nestjs-community` recommendation, but it is not a testing authority and is never bundled or required here. Use the official NestJS testing documentation, the installed runner's documentation and this skill's references. First-party fallback: this skill plus `backend-testing` for cross-framework test design.

## Sources

- NestJS, *Testing* (Nest 12 docs; `TestingModule`, overrides, `useMocker`, `CapturingLogger`, scoped instances, adapter notes; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/testing
- NestJS, *Lifecycle Events* (Nest 12 docs; hook order, `app.close()`, shutdown hooks; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Request lifecycle* (Nest 12 docs; middleware, guards, interceptors, pipes, filters order; accessed 2026-12-07): https://docs.nestjs.com/faq/request-lifecycle
- NestJS, *Validation* (Nest 12 docs; `ValidationPipe`, `whitelist`, `forbidNonWhitelisted`, `transform`; accessed 2026-12-07): https://docs.nestjs.com/techniques/validation
- NestJS, *Gateways* (Nest 12 docs; lifecycle hooks and the async `handleConnection` limitation; accessed 2026-12-07): https://docs.nestjs.com/websockets/gateways
- NestJS, *Queues* (Nest 12 docs; `@Processor`, `WorkerHost`, `@InjectQueue`, BullMQ options; accessed 2026-12-07): https://docs.nestjs.com/techniques/queues
- NestJS, *HTTP adapters* (Nest 12 docs; Express, Fastify and Node adapter differences; accessed 2026-12-07): https://docs.nestjs.com/http/performance
- npm registry, latest at 2026-12-07: `@nestjs/core` 12.6.3, `@nestjs/testing` 12.6.3, `supertest` 7.3.2, `vitest` 5.1.2, `jest` 30.5.2: https://registry.npmjs.org/@nestjs%2fcore/latest

Version-dependent note: the default test runner for generated projects, adapter constructors, override helpers and lifecycle behaviour change by major. Verify the installed packages before copying an API example or claiming a default.

## Reference map

| File | Load when |
|---|---|
| [Test modules](references/test-modules.md) | Building a minimal `TestingModule`, choosing overrides, handling scopes, request context and module lifecycle. |
| [E2E and infrastructure](references/e2e-and-infrastructure.md) | Writing adapter-aware HTTP tests, provisioning databases and brokers, isolating data and mirroring bootstrap. |
| [Failure and async tests](references/failure-and-async-tests.md) | Testing guards, filters, interceptors, timers, retries, gateways, shutdown and open handles. |
| [Sources](references/sources.md) | Checking a NestJS, runner or testing claim against a version, page and date. |
