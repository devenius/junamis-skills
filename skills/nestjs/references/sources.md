# NestJS sources

## When to load this reference

Load when you need the exact NestJS page behind a claim, when recording review evidence, or when checking whether a statement is documented, observed or assumed. The project's installed packages and observed behavior outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Introduction](https://docs.nestjs.com/) | Framework scope, default Express, Fastify and Node adapter options | v12 docs | 2026-12-07 |
| [First steps](https://docs.nestjs.com/first-steps) | Bootstrap, Node floor, CLI ESM/CommonJS choice, adapter instance, Node adapter recommendation | v12 docs | 2026-12-07 |
| [Version compatibility](https://docs.nestjs.com/faq/versions) | Nest/Node/RxJS matrix, adjacent-major upgrade rule, `nest info` | 12.x released 2026-08 | 2026-12-07 |
| [Modules](https://docs.nestjs.com/modules) | `imports`/`exports`/`providers`, encapsulation, shared modules, `@Global()`, dynamic modules | Living v12 | 2026-12-07 |
| [Custom providers](https://docs.nestjs.com/fundamentals/dependency-injection) | `useClass`, `useValue`, `useFactory`, `useExisting`, string/symbol/abstract tokens | Living v12 | 2026-12-07 |
| [Injection scopes](https://docs.nestjs.com/fundamentals/provider-scopes) | `DEFAULT`, `REQUEST`, `TRANSIENT`, bubbling, durable providers, per-request store | Living v12 | 2026-12-07 |
| [Dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules) | `register`, `registerAsync`, `forRoot`, `forFeature`, `ConfigurableModuleBuilder` | Living v12 | 2026-12-07 |
| [Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) | Provider and module `forwardRef()`, `ModuleRef`, barrel-file risk | Living v12 | 2026-12-07 |
| [Lifecycle events](https://docs.nestjs.com/fundamentals/lifecycle-events) | Hook order, `enableShutdownHooks()`, request-scoped classes excluded | Living v12 | 2026-12-07 |
| [Controllers](https://docs.nestjs.com/controllers) | Routing, request decorators, status codes, response handling | Living v12 | 2026-12-07 |
| [Validation](https://docs.nestjs.com/application/validation) | `ValidationPipe`, DTO classes, `whitelist`, global versus route scope | Living v12 | 2026-12-07 |
| [Serialization](https://docs.nestjs.com/application/serialization) | `ClassSerializerInterceptor`, exclusions, response shaping | Living v12 | 2026-12-07 |
| [HTTP adapters](https://docs.nestjs.com/http/performance) | Express, Fastify and Node adapter behavior and trade-offs | Living v12 | 2026-12-07 |
| [Queues](https://docs.nestjs.com/application/queues) | BullMQ integration, processors, retries, events | Living v12 | 2026-12-07 |
| [Task scheduling](https://docs.nestjs.com/application/task-scheduling) | Cron, intervals, timeouts, overlap and replica behavior | Living v12 | 2026-12-07 |
| [Gateways](https://docs.nestjs.com/websockets/gateways) | Gateway lifecycle, handshake, rooms, request-scoped gateways | Living v12 | 2026-12-07 |
| [Microservices](https://docs.nestjs.com/microservices/basics) | Transporters, message/event handlers, graceful shutdown | Living v12 | 2026-12-07 |
| [Health checks](https://docs.nestjs.com/reliability/terminus) | Terminus integration, liveness versus readiness | Living v12 | 2026-12-07 |
| [Testing](https://docs.nestjs.com/fundamentals/testing) | `TestingModule`, overrides, application construction | Living v12 | 2026-12-07 |
| [Data overview](https://docs.nestjs.com/data/overview) | TypeORM, Prisma, Drizzle, MikroORM, Sequelize and MongoDB options | Living v12 | 2026-12-07 |
| [`nestjs/nest` v12.6.3](https://github.com/nestjs/nest/releases/tag/v12.6.3) | Patch release, adapter type inference, route-conflict and gateway fixes | 2026-11-26 | 2026-12-07 |

## Version statements used in this skill

- **The documentation site currently serves v12.x.** Nest 12 was released in August 2026. Projects may still run 9, 10 or 11; the installed major decides the API.
- **Nest 12 needs Node 20.19+, or 22.12+ on the 22.x line, and RxJS 7.1+.** CLI generators (`nest new`, `nest generate`, `nest upgrade`) need Node 22.22.3+, 24.15+ or 26+. Nest 11 needs Node 20+; Nest 10 needs Node 16+.
- **Express remains the default adapter in v12.** Fastify is supported. `@nestjs/platform-node` is recommended from 12.3 and is planned as the default in 13; it is not available in older majors.
- **The v12 CLI asks for ESM (default, Vitest) or CommonJS (Jest).** Generated projects use strict TypeScript. Older CLIs generate CommonJS and Jest. ESM projects use `.js` extensions in relative imports.
- **From 12.6, an adapter instance passed to `NestFactory.create()` infers the application type.** Older code needs an explicit generic to reach platform-specific methods.
- **Request-scoped gateways are supported from v12 and are tied to the connection, not one message.** Do not apply that behavior to older majors.
- **Durable providers group request-scoped providers into DI sub-trees by a registered strategy.** Verify the feature in the installed major before recommending it; the per-request-store recipe is the alternative for singleton-heavy graphs.
- **Shutdown hooks are opt-in.** `enableShutdownHooks()` is required for `SIGTERM`; lifecycle hooks do not run for request-scoped classes.
- **`forwardRef()` has observable quirks.** Injected instances may be placeholders; `#private` fields and `this` captured in a constructor can misbehave. Restructure first.
- **The data chapter is plural by design.** TypeORM, Prisma, Drizzle, MikroORM, Sequelize and MongoDB are all first-party documented integrations; never present one as the NestJS default.

## Evidence to record in a review

| Field | How to capture |
|---|---|
| Framework major | `node -p "require('@nestjs/core/package.json').version"` and `nest info` |
| Companion packages | Versions of `@nestjs/common`, `@nestjs/cli`, platform, testing and feature packages; check peer ranges with the package manager |
| Runtime | `node --version`; confirm the major's Node floor |
| Adapter | Package and whether an adapter instance is passed in `main.ts` and in E2E |
| Transports | Controllers, resolvers, gateways, message handlers, schedulers, standalone entry points |
| ORM and migration tool | Package, schema owner, transaction API and migration command |
| Validation | Library, pipe scope and options |
| Documentation | Page URL, version selector, page date if shown, access date |

## How to use sources

1. **Prefer the project.** The lockfile, `nest info`, build output and observed behavior outrank documentation.
2. **Match the major.** Open the versioned docs (`/v11`, `/v10`, `/v9`) when the project is not on 12.
3. **Cite the claim.** Name the page and its version or date; a link without one is weak evidence for living documentation.
4. **Separate documented fact, project observation and assumption.** Label the third.
5. **Do not launder examples.** A documentation sample is not proof that the project's adapter, ORM or topology behaves the same way.
6. **Record the access date.** Undated claims cannot be re-checked.

## What this skill does not source

- Child procedures for controllers, security, persistence, workers, realtime, testing and deployment: use the matching `nestjs-*` reference.
- Framework-neutral HTTP, validation, transaction and job semantics: use `backend`, `backend-http-api`, `api-design-rest` and `database`.
- Identity protocols, credential storage and policy models: use `authentication*` and `security`.
- Platform rollout and incident response: use `devops-deployment` and `reliability`.

## Maintenance note

Re-check when a NestJS major ships, the compatibility table changes, the CLI defaults change, or the project moves adapters. Update the version statements and the register together; do not update from memory or a search snippet.

## Sources

- NestJS documentation, "Introduction", "First steps" and "Version compatibility", v12 documentation. https://docs.nestjs.com/, https://docs.nestjs.com/first-steps and https://docs.nestjs.com/faq/versions — accessed 2026-12-07.
- NestJS documentation, fundamentals and application chapters, living v12 documentation. https://docs.nestjs.com/modules, https://docs.nestjs.com/fundamentals and https://docs.nestjs.com/application — accessed 2026-12-07.
- NestJS documentation, HTTP, WebSocket, microservice, data, reliability and testing chapters, living v12 documentation. https://docs.nestjs.com/http, https://docs.nestjs.com/websockets, https://docs.nestjs.com/microservices, https://docs.nestjs.com/data, https://docs.nestjs.com/reliability and https://docs.nestjs.com/fundamentals/testing — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.
