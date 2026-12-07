# NestJS implementation baseline

## When to load this reference

Load when you must choose a baseline for a NestJS change, discover which adapter, transport, data layer or validation stack is installed, or decide whether a recommendation is valid for the project's major.

## Baseline decisions

| Decision | Safe default | Alternative when the project already uses it |
|---|---|---|
| Feature organization | One module per cohesive capability, with its controllers and providers; export only what consumers need. | A modular monolith with a shared infrastructure module; never a god `CommonModule`. |
| Construction | Constructor injection of classes, abstract classes or exported symbols. | Factory providers at the composition edge; no `new` for services outside a factory or test. |
| HTTP boundary | Thin controller, DTO class, global `ValidationPipe`, explicit response DTO, exception filter for the error envelope. | Fastify or Node adapter mechanics; the route contract stays the same. |
| Authorization | A guard establishes the principal; the service checks ownership or tenancy where the record is read or written. | Policy layer or external decision service, called from the same boundary. |
| Persistence | One unit-of-work owner; repositories or a project abstraction around the ORM; migrations run once before rollout. | Prisma, Drizzle, MikroORM, Sequelize or raw SQL, preserving the transaction boundary. |
| Background work | Durable enqueue, idempotent consumer, bounded retry, graceful drain. | Scheduler or microservice consumer with the same delivery reasoning. |
| Lifecycle | Open resources in the owning provider; close them in the matching hook; enable shutdown hooks in bootstrap. | Standalone application context for workers or CLI entry points. |
| Tests | Unit tests for policy, `TestingModule` for wiring, adapter-aware E2E for the request path. | Containerized integration tests when a real dependency is the risk. |

## Adapter discovery

| Signal | Adapter | What to check | Version note |
|---|---|---|---|
| `@nestjs/platform-express` present; no adapter passed to `NestFactory.create()` | Express | `NestExpressApplication` only if platform APIs are used; middleware and error behavior. | Default in all supported majors. |
| `@nestjs/platform-fastify` and `new FastifyAdapter()` | Fastify | Route `caseSensitive` default, reply APIs, streaming, middleware compatibility, `app.listen(port, host, backlog)`. | Fastify is case-sensitive by default; Express matches paths case-insensitively. |
| `@nestjs/platform-node` and `new NodeAdapter()` | `node:http` | Express-style helpers, middleware compatibility, adapter-specific test application. | Recommended from 12.3; default in 13. Not in older majors. |
| E2E test calls `createNestApplication()` without an adapter | Test-only Express | The test runs a different adapter than production. | Pass the same adapter in tests. |

Record the adapter instance, not just the package; from 12.6, TypeScript infers the application type from it, while older code may need an explicit `NestFactory.create<NestExpressApplication>()`.

## Transport discovery

| Surface | Evidence | Distinct behavior to plan |
|---|---|---|
| HTTP | `@Controller`, `@Get`/`@Post`, global prefix, URI versioning | Pipes, guards, interceptors, filters, serialization and status mapping apply at the HTTP edge. |
| GraphQL | `@nestjs/graphql`, resolvers, schema-first or code-first | `CONTEXT` instead of `REQUEST`; field-level cost and error masking differ. |
| Microservices | `@nestjs/microservices` plus Redis, NATS, RabbitMQ, Kafka, MQTT, gRPC or a custom transporter | Message/event handlers have their own pipes, guards, filters and graceful-shutdown option. |
| WebSockets | `@nestjs/websockets` plus `@nestjs/platform-socket.io` or `@nestjs/platform-ws` | Handshake versus per-event auth, rooms/fan-out, adapters, sticky sessions. |
| Scheduled tasks | `@nestjs/schedule` | Leader/overlap control; every replica may fire. |

A repository can expose several surfaces. Each surface is a separate runtime path with its own authorization, error and shutdown behavior; do not assume an HTTP guard covers a gateway or a consumer.

## Data-layer discovery

| Layer | Discovery signals | Boundary to preserve | Detail owner |
|---|---|---|---|
| TypeORM | `@nestjs/typeorm`, `TypeOrmModule`, entities, `DataSource`, migrations | Repository or query builder inside the module; transaction via the same manager. | `nestjs-persistence` |
| Prisma | `@prisma/client`, `PrismaService`, `schema.prisma`, `$transaction` | Prisma client is infrastructure; do not leak generated types into controllers. | `nestjs-persistence` |
| Drizzle | `drizzle-orm`, schema files, `db.transaction` | Explicit query layer and migration tool; no implicit lazy loading. | `nestjs-persistence` |
| MikroORM | `@mikro-orm/nestjs`, entities, `EntityManager`, migrations | Request context or unit of work; identity map behavior. | `nestjs-persistence` |
| Sequelize | `@nestjs/sequelize`, models, `Sequelize` instance, migrations | Model scope and transaction passing. | `nestjs-persistence` |
| MongoDB | `@nestjs/mongoose` or the driver | Document shape, indexes and transaction support depend on deployment topology. | `nestjs-persistence` |

Never collapse the official data overview to one ORM. The installed package, schema owner and migration tool decide the advice.

## Validation and contract discovery

| Evidence | Meaning | Action |
|---|---|---|
| `class-validator` and `class-transformer`; `ValidationPipe` | Decorator metadata is available at runtime | Confirm `whitelist`, `forbidNonWhitelisted`, `transform` and whether the pipe is global. |
| DTOs declared as `interface` or `type` | No runtime metadata | Convert to classes or use a schema-based pipe. |
| Zod, TypeBox or a custom pipe | Schema validation with its own error shape | Keep one validation strategy per boundary; map errors into the project envelope. |
| `ClassSerializerInterceptor` or `@Exclude` | Response serialization is active | Verify it runs globally and does not leak ORM entities. |
| `@nestjs/swagger` decorators or CLI plugin | OpenAPI is generated | Check the plugin configuration and version; do not add a second schema source. |
| `app.setGlobalPrefix()` and `enableVersioning()` | URL contract is centralized | Record the prefix and versioning type before adding a route. |

## Version-sensitive register

| Area | Observed for Nest 12.x | Older or newer project |
|---|---|---|
| Node floor | 20.19+, or 22.12+ on the 22.x line; CLI generators need 22.22.3+, 24.15+ or 26+. | Nest 11 needs Node 20+; Nest 10 needs Node 16+. Check the row for the installed major. |
| CLI defaults | Asks ESM (default, Vitest) or CommonJS (Jest); generated projects use strict TypeScript. | Older CLIs generate CommonJS and Jest without asking. Do not assume ESM syntax in imports. |
| Adapters | Express default; Fastify supported; `@nestjs/platform-node` recommended from 12.3, default in 13. | Node adapter does not exist before 12.3. |
| Adapter typing | 12.6 infers the application type from an adapter instance. | Older code needs the explicit generic. |
| Request-scoped gateways | Supported from 12; scope is tied to the socket connection, not one message. | Older majors create gateways with singleton scope. |
| Shutdown | `enableShutdownHooks()` is required for signal-driven shutdown; hooks do not run for request-scoped classes. | Verify the installed major's lifecycle page. |

Uncovered claims are assumptions; name the check that settles them.

## Baseline review checklist

- [ ] Validation runs at every external boundary with runtime types.
- [ ] The error envelope is produced in one place without internals.
- [ ] Authorization is checked where the resource is read or written.
- [ ] One transaction owner per write; async work cannot silently lose it.
- [ ] Resources drain and close on shutdown.

## Sources

- NestJS documentation, "First steps", "Version compatibility" and "HTTP adapters", v12 documentation. https://docs.nestjs.com/first-steps, https://docs.nestjs.com/faq/versions and https://docs.nestjs.com/http/performance — accessed 2026-12-07.
- NestJS documentation, "Modules", "Custom providers", "Injection scopes", "Dynamic modules" and "Lifecycle events", living v12 documentation. https://docs.nestjs.com/modules and https://docs.nestjs.com/fundamentals — accessed 2026-12-07.
- NestJS documentation, validation, serialization, OpenAPI, versioning, queues, scheduling, gateways, microservices and testing, living v12 documentation. https://docs.nestjs.com — accessed 2026-12-07.
- NestJS documentation, data overview with the TypeORM, Prisma, Drizzle, MikroORM, Sequelize and MongoDB chapters, living v12 documentation. https://docs.nestjs.com/data/overview — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.
