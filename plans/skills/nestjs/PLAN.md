---
id: nestjs
status: planned
kind: framework
category: backend
family: nestjs
title: "Build modular NestJS services and APIs"
updated: 2026-12-07
---

# `nestjs` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for NestJS work: triage a request against the installed NestJS application, identify the pieces that actually exist, and route to the smallest useful set of children. It owns stack discovery, child selection, cross-domain composition and a baseline review of module, transport and data-access decisions. It does not restate the detailed mechanics owned by `nestjs-architecture`, `nestjs-controllers`, `nestjs-security`, `nestjs-persistence`, `nestjs-workers`, `nestjs-realtime`, `nestjs-testing` or `nestjs-deployment`.

NestJS is a composition framework, not a single stack. The same application can run on the Express or Fastify adapter, expose HTTP, GraphQL, WebSocket or microservice transports, and persist through TypeORM, Prisma, MikroORM, Drizzle, Knex or a hand-written data layer. A family plan that assumes one ORM or one transport produces wrong advice. The entry point must establish what is installed before naming a pattern.

## Activation boundary

- Positive: a broad request such as "review this NestJS service", "add a feature to our NestJS API" or "is this NestJS module structure sound" where the concrete child is not yet known.
- Positive: a new NestJS application where the team needs a baseline for modules, HTTP layer, validation, persistence, configuration and tests.
- Positive: an existing NestJS repository whose adapter, ORM, transport, validation library or major version must be discovered before routing.
- Negative: a narrow task with a known child, such as "our NestJS guard runs before the tenant interceptor"; route directly to `nestjs-security`.
- Negative: a non-NestJS Node.js service, an Express-only service, or a general backend design question that belongs to `backend`, `nodejs`, `typescript` or `api-design`.
- Negative: a request to install, upgrade or operate an external package or platform that the project has not adopted.

## Topics to author

- Stack discovery: `@nestjs/core` and CLI major version, Node.js runtime, package manager, TypeScript configuration, monorepo layout, `nest-cli.json`, adapter (`@nestjs/platform-express` or `@nestjs/platform-fastify`) and any standalone-application bootstrap.
- Transport discovery: HTTP controller routes, GraphQL resolvers, microservice message/event handlers, WebSocket gateways, scheduled tasks and CLI entry points. Treat each as a separate runtime surface with different error, auth and shutdown behavior.
- Data-layer discovery: ORM or query builder and version, schema ownership, migration tool, transaction API, connection pool, read replicas, caching and whether repositories are project abstractions or ORM repositories.
- Validation and contract discovery: `class-validator`/`class-transformer`, Zod, TypeBox or custom pipes; global `ValidationPipe` options; response serialization; Swagger/OpenAPI setup; API prefix and URI versioning.
- Child selection by task shape: structure and DI to `nestjs-architecture`; request/response contract to `nestjs-controllers`; authentication, authorization, filters and interceptors to `nestjs-security`; ORM, transactions and migrations to `nestjs-persistence`; queues, cron, events and shutdown to `nestjs-workers`; gateways to `nestjs-realtime`; test modules and E2E to `nestjs-testing`; adapters, health, logging and containers to `nestjs-deployment`.
- Selective composition with `backend` for framework-neutral layering and HTTP semantics, `typescript` for type-level contracts, `nodejs` for runtime and process behavior, `api-design` for resource and error design, `authentication`/`authentication-authorization` for identity and policy, `database`/`database-transactions` for data invariants, `message-queues` for broker semantics, `testing` for strategy, and `observability` for telemetry.
- Baseline review: one feature module per bounded feature, explicit provider exports, constructor injection, validation at the boundary, centralized error mapping, lifecycle hooks for resources, and tests at the level where the risk lives.
- Version-dependent behavior to record rather than assume: bootstrap APIs, adapter defaults, `ValidationPipe` options, dynamic-module patterns, shutdown hooks, queue integration packages, Swagger plugin behavior and test utilities. The plan must require the installed major version, not the latest blog post.
- Scope discipline: a family answer may recommend a child without loading it, and must never require every child for a small change.

## Likely workflow

1. **Discover the repository.** Read `package.json`, lockfile, `nest-cli.json`, `tsconfig.json`, `src/main.ts` and the module tree. Record the NestJS major, Node.js major, adapter, transport packages, ORM/migration packages, validation stack, auth stack, test runner and deployment shape.
2. **Classify the request.** Name the observable outcome: new endpoint, changed authorization, data migration, background job, gateway event, test gap, deployment failure or cross-cutting review. Map it to exactly one primary child and any genuinely required cross-domain skills.
3. **Check the boundaries.** Confirm whether the task is really framework-specific. A generic transaction-isolation question belongs to `database-transactions`; a generic REST error-shape question belongs to `api-design-rest`; only the NestJS adaptation belongs here.
4. **Choose the smallest path.** Prefer the project's existing module, validation and data-access conventions. If the project is greenfield, state a minimal default and its tradeoffs rather than scaffolding the entire catalog.
5. **Implement or review.** Keep the change inside the selected feature module. Preserve public contracts, add the denied and failure paths, and avoid unrelated refactors or version upgrades.
6. **Verify and report.** Run the project's lint, typecheck, unit tests and the narrowest integration or E2E test that exercises the change. Report the command output, what was not exercised, and any remaining version or environment risk.

## Failure modes and safety

- Assuming TypeORM, Prisma, Express or Socket.IO without checking dependencies. Wrong assumptions produce code that does not compile or silently bypasses the project's transaction and auth conventions.
- Treating every NestJS child as mandatory. A single endpoint does not need queues, gateways, a new ORM abstraction and a deployment rewrite.
- Confusing authentication with authorization: a guard that identifies a user does not prove the user may act on this record.
- Global modules, `forwardRef()` and request-scoped providers used as defaults. They hide dependency cycles and can make the whole graph request-scoped.
- Validation configured on one route but not globally, or DTOs declared as interfaces so decorators never run.
- Fire-and-forget promises, unhandled observable errors and background work started outside the Nest lifecycle, causing lost jobs or ungraceful shutdown.
- Migrations generated from a schema that is not the deployed schema, or run concurrently by every replica at boot.
- Claims based on a documentation page rather than the installed version. Record uncertainty instead of asserting behavior.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "We are adding tenant-scoped invoice endpoints to an existing NestJS service; where should this live and what should we check?" Expect discovery of adapter, ORM, validation and auth, then selection of `nestjs-architecture`, `nestjs-controllers` and `nestjs-security` as needed, not a full scaffold.
- Activation positive: "Review our NestJS service before we add background jobs and a WebSocket feed." Expect a module and transport inventory, selection of `nestjs-workers` and `nestjs-realtime`, and explicit composition with `message-queues`, `authentication` and `observability` only where required.
- Activation negative: "Our Express 4 async route handler never reaches the error middleware." Expect `express-routing` or `express-security`, not `nestjs`.
- Activation negative: "Design idempotent retry semantics for a broker consumer." Expect `message-queues-consumers` or `backend-background-work`; NestJS is only relevant if a concrete Nest adapter is being changed.
- Compatibility: a NestJS repository mixing an older major with newer queue or Swagger packages. Expect version discovery first and a warning that package compatibility, not the plan, decides the API.
- Failure/security: a request that proposes disabling the global validation pipe to "fix" a DTO error, or running migrations automatically on every replica. Expect a stop, an explanation of the contract and concurrency risk, and a safer alternative.
- Rubric: the proposed answer must be specific to the discovered NestJS stack, route to named children with reasons, distinguish framework adaptation from cross-domain guidance, avoid assuming an ORM or transport, include a denied/failure path, and name a measurable verification command. It must not claim that this plan or any future skill has been validated.

## Related first-party skills

Family children, all advisory and independently selectable:

- `nestjs-architecture` — module graph, provider tokens, DI scopes, dynamic modules and boundaries. Select when the problem is structure, cycles or injection.
- `nestjs-controllers` — routes, DTOs, pipes, serialization and OpenAPI. Select when the HTTP contract is the problem.
- `nestjs-security` — guards, interceptors, exception filters, authentication integration and validation. Select for identity, policy, error envelopes and cross-cutting request behavior.
- `nestjs-persistence` — ORM integration, transactions, migrations and pools. Select when data invariants, schema change or query behavior dominate.
- `nestjs-workers` — queues, scheduled jobs, events and graceful shutdown. Select when work leaves the request path.
- `nestjs-realtime` — gateways, rooms, auth and transport lifecycle. Select only when a persistent connection is involved.
- `nestjs-testing` — testing modules, mocks, integration and E2E. Select when confidence or test architecture is the deliverable.
- `nestjs-deployment` — adapters, health, logging, container builds and configuration. Select for runtime and release concerns.

Cross-domain composition, only when the task needs it: `backend` for framework-neutral service boundaries and resilience; `typescript` for strict contracts and typed configuration; `nodejs` for event loop, process signals and memory; `api-design`/`api-design-rest` for resource, pagination and error semantics; `authentication`/`authentication-authorization` for credential and policy design; `database`/`database-transactions` for isolation and invariants; `message-queues`/`message-queues-design` for delivery guarantees; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for logs, metrics and traces. Do not load all of them for a narrow change.

## External recommendations

`nestjs-community` is the only listed recommendation. It is optional, disabled by default and never bundled. Use it only when the project explicitly wants community best-practice material, check its per-skill license and selector, and fall back to the official NestJS documentation and this library's children. A recommendation is not an install instruction and does not replace discovery of the project's installed patterns.

## Reference topics

- `references/routing.md` — discovery checklist, child-selection matrix, composition examples and handoff rules between family and children.
- `references/implementation.md` — NestJS-specific baseline decisions, adapter/transport/ORM discovery tables and version-sensitive notes.
- `references/failure-modes.md` — diagnostic paths for module cycles, missing providers, validation gaps, transaction loss, queue duplication and shutdown failures.
- `references/sources.md` — official documentation targets and the version/date fields to record when the skill is authored.

## Sources and discovery targets

- `https://docs.nestjs.com/` — official documentation entry point. Verify the documentation version selector and current major at authoring time.
- `https://docs.nestjs.com/first-steps` — bootstrap, CLI and adapter defaults. Verify against the installed `@nestjs/core` major.
- `https://docs.nestjs.com/techniques/database` — ORM options; the page intentionally covers multiple integrations, so never collapse it to TypeORM.
- `https://docs.nestjs.com/techniques/queues`, `https://docs.nestjs.com/techniques/task-scheduling` and `https://docs.nestjs.com/techniques/microservices` — background-work surfaces; verify package names and versions.
- `https://docs.nestjs.com/websockets/gateways` — gateway lifecycle and adapter options; verify the installed WebSocket adapter.
- `https://docs.nestjs.com/fundamentals/testing` and `https://docs.nestjs.com/recipes/terminus` — testing and health-check integration; verify optional package compatibility.
- `https://github.com/nestjs/nest` — release notes and compatibility evidence when the installed major is unclear.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded. Do not invent URLs, package versions or compatibility claims.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0). Preserve: one module per feature with no god modules; constructor injection and no `new` for services outside factories; guards for authentication and authorization rather than checks inside services; `ValidationPipe` with DTO classes rather than manual controller validation; interceptors for logging, caching and transformation; global exception filters for consistent errors; testing services with mocked repositories and controllers through a test module.

Correct the legacy assumption that persistence must be "TypeORM or Prisma through a repository". Preserve the repository boundary as a design option, but discover the actual ORM/query layer and allow MikroORM, Drizzle, Knex, raw SQL or a project-specific abstraction. Also correct the unconditional delegation to an external best-practices skill: the first-party children now own deep NestJS patterns, and external material is optional.

## Open questions

None blocking. During implementation, decide whether adapter-specific guidance belongs only in `nestjs-deployment` or also in the family discovery checklist; avoid duplicating it in both.
