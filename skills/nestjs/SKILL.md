---
name: nestjs
description: "Use for broad NestJS work that crosses more than one concern: adding a feature that spans modules, HTTP, validation, persistence and authorization, reviewing a NestJS service before release, or deciding which NestJS capability applies. Entry point to the NestJS family; discovers the installed @nestjs/core major, HTTP adapter, transport surfaces, ORM and validation stack first, then maps boundaries and selects the smallest useful set instead of loading the whole family."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: framework
---

# NestJS

## Purpose and activation

Plan and review NestJS work at the level where modules, transport, request handling, data access, background work and operations meet. NestJS is a composition framework, not a single stack: the same application can run on Express, Fastify or the Node adapter, expose HTTP, GraphQL, WebSocket and microservice surfaces, and persist through TypeORM, Prisma, Drizzle, MikroORM, Sequelize, MongoDB or a project-specific layer. Advice that assumes one ORM or one transport is wrong for most repositories.

The outcome is a scoped decision record: the discovered major and packages, a boundary map, the minimum set of `nestjs-*` children plus cross-domain skills, one vertical slice including the unauthorized and failure paths, and verification against the project's real commands.

Activate when:

- the request is broad ("review this NestJS service", "add tenant billing", "is this structure sound") and no single child owns it;
- several concerns interact: module boundaries, routing, validation, persistence, guards, queues or deployment;
- a new NestJS application needs a baseline before code is written;
- the adapter, ORM, transport, validation library or major version must be discovered before routing;
- the same symptom could belong to structure, the HTTP edge, data access, authorization or process lifecycle.

Deactivate once the task resolves to one concern. Load that child directly; do not carry the family for a narrow bug.

## When not to use

- **A known child owns the task**: a guard-order bug is `nestjs-security`; a failing migration is `nestjs-persistence`; a gateway handshake is `nestjs-realtime`. Load the child.
- **A non-NestJS Node service**, an Express-only app or a general backend question: use `backend`, `backend-http-api`, `nodejs` or the relevant `express-*` skill (planned).
- **Public API contract design** (resources, pagination, error model, versioning): use `api-design` and `api-design-rest`; NestJS only adapts the implementation.
- **Identity and policy design**: use `authentication` and `authentication-authorization`; the family only places enforcement at Nest boundaries.
- **Schema, isolation, query plans**: use `database` and its children; `nestjs-persistence` owns the Nest integration.
- **A version upgrade as the whole task**: use `nestjs-deployment` for compatibility discovery and staging; this family supplies context only.
- **A live incident**: stabilize and roll back with `reliability` first; resume design after recovery.

## Project discovery

Record evidence, not a memory of "current NestJS". Every version-dependent claim later needs the installed major, the discovery command and a fallback.

| Area | Evidence to collect |
|---|---|
| Framework version | `node -p "require('@nestjs/core/package.json').version"`, `nest info`, `package.json` and the lockfile. Confirm `@nestjs/common`, `@nestjs/cli` and companion packages share the intended major. |
| Runtime | `node --version`; Nest 12 needs Node 20.19+ (22.12+ on the 22.x line), while CLI generators need 22.22.3+, 24.15+ or 26+. Record the actual floor. |
| Module layout | `nest-cli.json`, `tsconfig.json`, `src/main.ts`, the root module and every `*.module.ts`. Note monorepo `projects`, `libs/`, path aliases and ESM versus CommonJS. |
| HTTP adapter | `@nestjs/platform-express`, `@nestjs/platform-fastify` or `@nestjs/platform-node`; whether `main.ts` passes an adapter instance. Express is the default; the Node adapter is recommended from 12.3 and becomes default in 13. |
| Transports | HTTP controllers, GraphQL resolvers (`@nestjs/graphql`), microservice handlers (`@nestjs/microservices` plus a transporter), WebSocket gateways (`@nestjs/websockets` plus a platform), scheduled tasks and CLI/standalone entry points. |
| Data layer | ORM or query builder and version (TypeORM, Prisma, Drizzle, MikroORM, Sequelize, MongoDB driver/Mongoose, Knex, raw SQL), schema ownership, migration tool, transaction API, pool and replicas. |
| Validation and contract | `class-validator`/`class-transformer`, Zod, TypeBox or custom pipes; global `ValidationPipe` options; response serialization; Swagger/OpenAPI; global prefix and URI versioning. |
| Identity | Session or token mechanism, guard placement, tenant derivation and whether authorization is checked at the data boundary or only in the UI. |
| Background work | Queue package and broker, scheduler, retry and idempotency policy, worker process count, drain and shutdown path. |
| Operations | Health/readiness endpoint, logging and tracing, container or platform target, replica count, migration ordering and the exact CI commands. |
| Acceptance | The observable outcome: a failing test, an authorization-negative request, a fault scenario, a metric threshold or a migration verification query. |

If the major, adapter, transport or data layer cannot be established where the advice depends on it, stop and report the missing evidence. Do not present a conditional guess as verified.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check on the unmodified tree.
3. **Classify the request.** New feature, review, incident, migration or greenfield baseline. Name the one outcome that defines done.
4. **Map boundaries.** Trace one representative request and one background job. Mark modules, transport entry points, validation, authorization, transaction scope, side effects and error mapping.
5. **Check the boundary of the framework.** Generic transaction isolation, HTTP semantics, threat modelling and test strategy belong to cross-domain skills; only the NestJS adaptation belongs here.
6. **Select minimally.** Use the table below. Record why each selected child is needed and why each adjacent child is not.
7. **Sequence one vertical slice.** Start from the discovered convention. Include the denied path and the failure path, not only the happy path.
8. **Verify and report.** Run the project's lint, typecheck, unit tests and the narrowest integration or E2E test that exercises the change. Report what was not exercised and the remaining version risk.

### Selection table

All nine family IDs are selectable; this entry point plus eight children. Never require the whole set.

| ID | Select when | Do not select when | Use instead |
|---|---|---|---|
| `nestjs` (this family) | The request is broad or the stack is unknown; discovery and selection are the deliverable. | One concern owns the task. | The named child |
| `nestjs-architecture` | Module graph, provider tokens, DI scopes, dynamic modules, cycles or feature boundaries are the decision. | The structure is settled and one handler changes. | `nestjs-controllers`, `nestjs-security` |
| `nestjs-controllers` | Routes, DTO shape, validation pipes, serialization, OpenAPI, versioning or HTTP error mapping dominate. | The contract is fixed and the defect is data or policy. | `api-design-rest`, `backend-http-api` |
| `nestjs-security` | Guard/interceptor/filter order, authentication integration, tenant or resource checks, CORS, CSRF or rate limiting. | Identity protocol or policy model is the question. | `authentication`, `authentication-authorization` |
| `nestjs-persistence` | ORM integration, repository/unit-of-work boundary, transactions, migrations, pooling or N+1. | Schema design, isolation mechanics or query plans dominate. | `database`, `database-transactions` (planned) |
| `nestjs-workers` | Queues, scheduled jobs, microservice consumers, retries, idempotency, outbox or drain. | Work is synchronous and must finish in the request. | `nestjs-realtime` only for a persistent socket |
| `nestjs-realtime` | Gateways, rooms, shared adapters, sticky sessions, handshake or per-event auth, presence, backpressure. | The surface is plain HTTP or a one-way job. | `nestjs-workers`, `backend-http-api` |
| `nestjs-testing` | `TestingModule`, provider overrides, adapter-aware HTTP, guards/filters, timers, gateways or shutdown tests. | The need is generic test strategy or tool setup. | `testing` (planned) |
| `nestjs-deployment` | Adapter, bootstrap, configuration, health/readiness, graceful shutdown, containers, migration ordering. | The runtime target is fixed and unchanged. | `devops-deployment` for rollout |

### Sequencing and non-selection

Order by risk, not by layer diagram. Every ID has a place, but skip any stage that changes no artifact or check:

| Order | Stage | ID | Exit condition |
|---|---|---|---|
| 1 | Discover and classify | `nestjs` | Major, adapter, transports, ORM and validation recorded |
| 2 | Stop active harm | `nestjs-security`, plus `nestjs-controllers` if the error contract is wrong | Denied request fails server-side |
| 3 | Fix ownership and scope | `nestjs-architecture` | Graph compiles; the changed edge is named |
| 4 | Fix the HTTP contract | `nestjs-controllers` | DTO, validation and error envelope proven |
| 5 | Secure the write | `nestjs-persistence` | One transaction owner; migrations run once |
| 6 | Move work off the request | `nestjs-workers` | Durable enqueue and idempotent consumer |
| 7 | Add a persistent connection | `nestjs-realtime` | Handshake and per-event auth plus backpressure |
| 8 | Prove confidence | `nestjs-testing` | Test at the layer where the risk lives |
| 9 | Ship and operate | `nestjs-deployment` | Health, drain and target smoke pass |

Record non-selection explicitly: "no `nestjs-workers` because the work is synchronous", "no `nestjs-realtime` because the feed is polled", "no `nestjs-deployment` because the target is unchanged". A non-selection reason is a decision.

### Boundary map

| Boundary | What the family records | Detail owner |
|---|---|---|
| Module and DI | Which module owns the data and decisions; which token is public. | `nestjs-architecture` |
| HTTP edge | Route, DTO, pipe, serialization, error envelope, OpenAPI. | `nestjs-controllers` |
| Enforcement | Guard/interceptor/filter order and the resource-level check. | `nestjs-security` |
| Persistence | Repository boundary, transaction owner, migration path. | `nestjs-persistence` |
| Background work | Delivery guarantee, idempotency key, retry and drain. | `nestjs-workers` |
| Persistent connection | Transport, rooms, handshake auth, backpressure. | `nestjs-realtime` |
| Confidence | Test layer, overrides, real dependencies. | `nestjs-testing` |
| Delivery | Adapter, config, health, shutdown, rollout. | `nestjs-deployment` |

## Correctness, security, performance and operability

- **Version before API.** Bootstrap, adapter defaults, `ValidationPipe` options, dynamic-module helpers, shutdown hooks, gateway scope and test utilities differ by major. State the installed version and the fallback.
- **Validate at the edge with runtime types.** DTO classes plus `ValidationPipe` work because metadata survives; interfaces are erased. Reject unknown fields and derive server-owned fields.
- **Authentication is not authorization.** A guard that identifies a principal does not prove access to this record. Check ownership or tenancy where the data is read or written.
- **One write, one transaction owner.** Do not let a repository commit per call, and do not start a second unit of work inside an event handler that assumes the request transaction.
- **Scope is a performance decision.** A request-scoped provider bubbles up its injection chain; keep it at the boundary or use a per-request store instead of making the graph request-scoped.
- **Background work needs a durable contract.** A fire-and-forget promise, an unhandled observable or a job started outside the Nest lifecycle loses work on shutdown.
- **Lifecycle hooks are not ordering guarantees across modules.** Open resources in the owning module, close them in the matching hook, and enable shutdown hooks explicitly.
- **Migrations are not a boot step for every replica.** Run them once, before the new code serves traffic, with a rollback path.
- **Operate what you build.** Health and readiness answer different questions; logs carry correlation; a drain path and a tested rollback belong to the change.
- **Prefer the project's convention.** A new pattern needs a reason and an owner; do not rewrite working modules to match a newer tutorial.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Assumed ORM, adapter or transport | Re-read dependencies and `main.ts`; restate the discovered stack before naming a pattern. |
| Whole family loaded for one endpoint | Return to the selection table; justify each child by an artifact or check; drop the rest. |
| Validation only on one route | Move to a global pipe or apply the same options per route; test an unknown-field request. |
| DTO declared as an interface | Convert to a class with decorators or use a schema pipe; add the failing request as a test. |
| Transaction lost across async work | Identify the transaction owner; pass the transactional client or use an outbox, then prove with a forced failure. |
| Duplicate job execution | Add an idempotency key or state guard; test redelivery before enabling retries. |
| Module cycle hidden with `forwardRef()` | Analyze ownership; extract a contract or event; use `forwardRef()` only with a removal plan. |
| Shutdown loses in-flight work | Enable shutdown hooks, stop accepting, drain the queue or server, then close resources. |
| Migration runs on every replica | Move to a single migration job; add a lock or version check; rehearse rollback. |
| Version fiction | Check the lockfile and installed docs; downgrade the claim or state the upgrade prerequisite. |
| Unknown surface or environment | Report blocked, name the missing evidence and the smallest decision needed. |

The cross-boundary catalogue with symptoms and evidence is [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
node --version
node -p "require('@nestjs/core/package.json').version"
pnpm exec tsc --noEmit
pnpm test
pnpm build
# plus the project's lint, migration, worker and smoke commands
```

Add task-specific evidence: a request trace for the changed route, an authorization-negative request, a duplicate-delivery test, a forced dependency failure for shutdown or transaction behavior, and an adapter-specific smoke when the adapter changes.

Complete when:

- the NestJS major, Node floor, adapter, transports, data layer and validation stack are recorded with evidence;
- the boundary map names what changed and which child owns each boundary;
- selected and deliberately omitted capabilities are justified;
- one vertical slice includes the unauthorized and failure paths;
- the applicable transaction, scope and lifecycle decisions are explicit;
- the relevant checks ran and their results are reported;
- unknowns and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. All eight children and the `authentication` family are ready.

- Children: `nestjs-architecture`, `nestjs-controllers`, `nestjs-security`, `nestjs-persistence`, `nestjs-workers`, `nestjs-realtime`, `nestjs-testing`, `nestjs-deployment` — select with the table above.
- `backend`, `backend-http-api`, `backend-validation`, `backend-background-work`, `backend-resilience` — framework-neutral HTTP, validation, job and failure semantics.
- `api-design`, `api-design-rest`, `api-design-versioning` — resource, pagination, error and compatibility contracts.
- `database`, `database-migrations` — schema, query and migration mechanics; `database-transactions` (planned) for isolation depth.
- `authentication`, `authentication-authorization`, `authentication-sessions` — identity, policy and session mechanisms.
- `typescript`, `nodejs` — typed contracts, runtime, process signals and memory behavior.
- `security`, `devops`, `devops-deployment`, `reliability` — threat modelling, rollout and recovery.
- `testing` (planned), `observability` (planned) — canonical strategy and telemetry homes; name the gap rather than inventing the procedure.

## External recommendations

- `nestjs-community` (`Kadajett/agent-nestjs-skills`, selector `nestjs-best-practices`) — optional and advisory. Use only when the team explicitly opts into community material and has checked the per-skill license; the catalog records no repository license, so do not assume MIT and never bundle it. It is disabled by default and not a dependency. First-party fallback: this family, its eight children and the official NestJS documentation.

No other external skill is recommended for NestJS family work.

## Sources

- NestJS documentation, "Introduction", "First steps" and "Version compatibility", documentation for v12.x; version 12 released August 2026. Used for Node floors, adapter defaults, CLI module-system choice and compatibility policy. Accessed 2026-12-07.
- NestJS documentation, "Modules", "Custom providers", "Injection scopes", "Dynamic modules", "Circular dependency" and "Lifecycle events", living v12 documentation. Used for ownership, tokens, scope propagation, async configuration and hook order. Accessed 2026-12-07.
- NestJS documentation, "Validation", "Serialization", "HTTP adapters", "Queues", "Task scheduling", "Gateways", "Microservices" and "Health checks", living v12 documentation. Used for transport and data-surface discovery. Accessed 2026-12-07.
- NestJS documentation, "Testing", living v12 documentation. Used for `TestingModule` and adapter-aware application construction. Accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. Used for adapter type inference, route-conflict behavior and current patch evidence. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.

The dated register with per-claim page dates is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Routing and selection](references/routing.md) | Choosing among the nine family IDs, justifying a non-selection, or composing a task shape such as tenant invoices or a queue plus WebSocket change |
| [Implementation baseline](references/implementation.md) | Discovering adapter, transport, ORM and validation versions, or stating a version-sensitive NestJS decision |
| [Failure modes](references/failure-modes.md) | A cross-boundary symptom such as a missing provider, lost transaction, duplicate job or failed shutdown needs a cause and a recovery path |
| [Sources](references/sources.md) | Checking the exact page, major or date behind a claim, or recording dated discovery evidence |
