# NestJS routing and child selection

## When to load this reference

Load when several family IDs could apply, when you must justify why a capability is **not** loaded, or when composing a task shape. Do not load it to justify loading the whole family.

## Selection procedure

1. **Name one outcome and its evidence.** "Tenant-scoped invoice endpoints with a create form" is scoped; "improve the NestJS app" is not.
2. **Record the installed stack.** `@nestjs/core` major, Node major, adapter, transports, ORM, validation and test runner.
3. **Trace one request and one job.** Module → transport entry → pipe/guard/interceptor → service → data → response/ack. Each changed boundary needs one owner.
4. **Separate adaptation from concern.** Transactions, HTTP semantics, policy models and test strategy belong to cross-domain skills; a child owns how NestJS expresses them.
5. **Cap the set.** Two or three children is typical; more than five needs a reason per child.
6. **Record the non-selection.** One line per adjacent child: "not loaded because the work is synchronous".
7. **Sequence the slice.** Structure, write path, authorization, background or realtime surface, then deployment evidence.

## Discovery signals and their implications

| Evidence | Implication | Route first to |
|---|---|---|
| `imports`/`exports` form a cycle, or `forwardRef()` appears repeatedly | Two modules may own the same data, not just reference each other | `nestjs-architecture` |
| Controller contains validation, persistence and response mapping | The use case has no owner; the HTTP edge is doing application work | `nestjs-controllers` plus `backend-business-logic` |
| DTOs are interfaces; `ValidationPipe` is missing or route-local | Input is not validated at runtime | `nestjs-controllers` |
| A guard identifies the user but no service checks the record | Authentication is being mistaken for authorization | `nestjs-security` plus `authentication-authorization` |
| Repository calls appear inside a loop, or transactions are opened in controllers | The data boundary and unit of work are misplaced | `nestjs-persistence` |
| A promise is started without `await`, or a job runs inside the request | Work can be lost on response or shutdown | `nestjs-workers` |
| Tests construct classes with `new`, or E2E uses a different adapter | The test graph does not match the runtime | `nestjs-testing` |
| `main.ts` behavior, health, config or migrations are the concern | Delivery and process lifecycle dominate | `nestjs-deployment` |

## Child matrix

| Child | Select when | Do not select when | Use instead |
|---|---|---|---|
| `nestjs-architecture` | Module graph, provider tokens, DI scopes, dynamic modules, cycles, feature boundaries or monorepo libraries are the decision. | The layout is coherent and one handler's behavior changes. | `nestjs-controllers`, `nestjs-persistence` |
| `nestjs-controllers` | Routes, DTO/pipe shape, serialization, OpenAPI, API versioning or HTTP error mapping dominate. | The contract is settled and the defect is data or policy. | `api-design-rest`, `backend-http-api` |
| `nestjs-security` | Guard/interceptor/filter execution order, auth integration, resource checks, CORS, proxy trust, cookies/CSRF, rate limits. | Identity protocol, credential design or policy model is the question. | `authentication`, `authentication-authorization` |
| `nestjs-persistence` | ORM integration, repository/unit-of-work, transactions, migrations, pooling, N+1, tenant filters. | Schema design, isolation mechanics or query plans dominate. | `database`, `database-transactions` (planned) |
| `nestjs-workers` | Queues, cron, microservice consumers, retries, idempotency, outbox, overlap, drain. | Work must finish inside the request. | `backend-background-work` for semantics |
| `nestjs-realtime` | Gateways, rooms, Socket.IO versus `ws`, shared adapters, sticky sessions, handshake/per-event auth, presence, backpressure. | The surface is plain HTTP or one-way jobs. | `nestjs-workers`, `backend-http-api` |
| `nestjs-testing` | `TestingModule`, overrides, unit/integration/E2E, containers, adapter-aware HTTP, timers, gateways, shutdown. | Generic test strategy or tool selection is the need. | `testing` (planned) |
| `nestjs-deployment` | Adapter, bootstrap, config, health/readiness, graceful shutdown, containers, migration ordering, proxy/streaming. | The target is fixed and nothing about process behavior changes. | `devops-deployment` for rollout |

## Task shapes

| Task shape | Select | Add cross-domain | Deliberately leave out |
|---|---|---|---|
| Tenant-scoped invoice endpoints | `nestjs-controllers`, `nestjs-security`, `nestjs-architecture` if the module is new | `authentication-authorization`, `backend-validation`, `api-design-rest` | `nestjs-workers`, `nestjs-realtime`, `nestjs-deployment` |
| Review before jobs and a WebSocket feed | `nestjs-architecture`, `nestjs-workers`, `nestjs-realtime` | `message-queues` (planned), `authentication`, `observability` (planned) | Deployment rewrite; `nestjs-controllers` unless the contract changes |
| New application baseline | `nestjs-architecture`, `nestjs-controllers`, `nestjs-deployment` | `backend`, `typescript`, `api-design-rest`, `database` | Queues, gateways, microservices until required |
| Queue worker duplicates charges | `nestjs-workers` | `message-queues-consumers` (planned), `backend-background-work` | `nestjs-persistence` unless the dedupe record is the gap |
| Test gap across guards and pipes | `nestjs-testing` | The child that owns the code under test | A full E2E suite when one integration test proves the risk |

## Non-selection rules

- **No architecture review for a settled tree.** If the module, exports and token exist, structure has nothing to decide.
- **No controllers skill for a data bug.** Wrong rows are a persistence or authorization defect.
- **No security skill for protocol design.** OIDC, password hashing and session lifetime belong to `authentication*`; `nestjs-security` places enforcement.
- **No persistence skill for schema design.** Indexes, constraints and isolation belong to `database*`.
- **No workers skill for synchronous work.** A cron or queue adds a delivery contract; do not add one to avoid a slow query.
- **No realtime skill for a polled feed.** Polling is cheaper until presence, fan-out or latency proves otherwise.


## Worked example

Request: "We are adding tenant-scoped invoice endpoints to an existing NestJS service; where should this live and what should we check?"

- Discovery: Nest 12.6, Node 24, Fastify, Prisma, global `ValidationPipe` with `whitelist`, JWT guard, Jest E2E.
- Selected: `nestjs-architecture` to place the feature and export a narrow billing service; `nestjs-controllers` for the DTO and error mapping; `nestjs-security` for the tenant check at the data boundary.
- Not selected: `nestjs-persistence` (the transaction helper exists and is used correctly), `nestjs-workers` (no async work), `nestjs-realtime` (no socket), `nestjs-deployment` (same adapter and process), `nestjs-testing` (the existing E2E harness covers the layer).
- Cross-domain: `authentication-authorization` for object-level policy and `api-design-rest` for the collection contract.
- Slice: create the module, add the DTO and route, enforce tenant ownership, add an authorization-negative E2E test and a duplicate-create check, then run lint, typecheck, unit and the narrow E2E.

## Handoff contract

Pass the discovered major and packages, the owning module and token, the transport entry, validation/authorization locations, the transaction owner, the verification command, and the children not loaded. A child receiving "review the app" repeats discovery.

## Selection checklist

- [ ] One outcome and its evidence are written.
- [ ] The NestJS major, adapter, transports, ORM and validation stack are recorded.
- [ ] Each changed boundary has one owner.
- [ ] Every selected child changes an artifact or a check.
- [ ] Every adjacent child has a non-selection reason.
- [ ] Planned cross-domain skills are named as gaps, not invented.
- [ ] The first slice is vertical and includes the unauthorized path.
- [ ] Verification names commands and the narrowest failing test.

## Sources

- NestJS documentation, "First steps" and "Version compatibility", v12 documentation. https://docs.nestjs.com/first-steps and https://docs.nestjs.com/faq/versions — accessed 2026-12-07.
- NestJS documentation, fundamentals and application chapters, living v12 documentation. https://docs.nestjs.com/modules and https://docs.nestjs.com/fundamentals — accessed 2026-12-07.
- NestJS documentation, controllers, validation, guards, serialization, adapters, queues, gateways, microservices, health and testing, living v12 documentation. https://docs.nestjs.com — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.
