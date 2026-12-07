---
id: nestjs-architecture
status: planned
kind: capability
category: backend
family: nestjs
title: "modules, providers, DI scopes and boundaries"
updated: 2026-12-07
---

# `nestjs-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the static and runtime structure of a NestJS application: the module graph, provider registration, injection tokens, provider scopes, exports/imports, dynamic modules, lifecycle hooks and the dependency direction between features. This capability answers "where does this code belong, who may depend on whom, and how is it constructed?" It does not own HTTP route design, guards, ORM queries, queue processing or deployment.

The capability must work for both greenfield and existing applications. It should preserve an existing module layout when it is coherent, and only recommend a restructure when there is a concrete cycle, ownership ambiguity, scope leak or testability problem. NestJS structure is not a contest to maximize the number of modules.

## Activation boundary

- Positive: "Our `OrdersModule` imports `UsersModule`, which imports `OrdersModule`; how do we break the cycle without `forwardRef` everywhere?"
- Positive: "We need a request-scoped tenant context available in services; where should it be provided and what will become request-scoped?"
- Positive: "Review our NestJS module boundaries before we split this service."
- Positive: "Should this integration be a dynamic module with `registerAsync`, or a plain provider?"
- Negative: "Add `@UseGuards(JwtAuthGuard)` to these routes" — `nestjs-security`.
- Negative: "This Prisma transaction loses the tenant filter" — `nestjs-persistence`.
- Negative: generic layered architecture for a non-NestJS service — `backend-architecture` or `software-architecture`.

## Topics to author

- Module graph discovery: root module, feature modules, shared modules, infrastructure modules, `imports`/`exports`/`providers`/`controllers`, orphan modules and accidental cycles.
- Feature boundaries: one module per cohesive capability; when a shared module is justified; why `@Global()` is reserved for truly cross-cutting infrastructure such as configuration or a database connection.
- Provider registration: class providers, value providers, factory providers, `useClass`, `useExisting`, `useFactory`, injection tokens (string, symbol, abstract class), and why string tokens collide.
- Constructor injection and dependency direction: services depend on abstractions or stable lower-level services; controllers do not contain business logic; infrastructure does not import feature modules.
- Injection scopes: `DEFAULT`, `REQUEST` and `TRANSIENT`; how request scope bubbles up the injection chain and affects controllers, guards, interceptors and performance.
- Dynamic modules: `register`, `registerAsync`, `forRoot`, `forFeature`; async configuration, `imports` inside dynamic modules, and avoiding configuration reads before the module is ready.
- Circular dependencies: restructure first, extract a shared contract or event, and use `forwardRef()` only as a documented last resort with a removal plan.
- Lifecycle hooks: `OnModuleInit`, `OnApplicationBootstrap`, `OnModuleDestroy`, `beforeApplicationShutdown`, `onApplicationShutdown`; which resources are opened and closed where, and how hooks interact with `enableShutdownHooks()`.
- Monorepo and library boundaries: Nest CLI libraries, path aliases, build order, and avoiding a shared "common" package that becomes a second god module.
- Testability as a boundary signal: a provider that is hard to construct in a test module usually has a hidden dependency, global state or an over-broad module.

## Likely workflow

1. **Map the current graph.** Read the root module and every feature module. Produce a table of module → imports, exports, providers, controllers and global status. Note the NestJS major and adapter because dynamic-module and lifecycle APIs vary.
2. **Name the ownership problem.** Identify the invariant: which module owns the data and decisions, which modules are consumers, and which dependency edge is illegal or cyclic.
3. **Choose the smallest structural change.** Prefer exporting an existing provider, moving one provider to its owner, or introducing a narrow interface over creating a new shared module. For cycles, extract a contract or replace a direct call with an event only when eventual consistency is acceptable.
4. **Resolve DI mechanics.** Choose the token and provider form explicitly. Keep request scope at the boundary and document every provider that becomes request-scoped. For async configuration, validate environment values before the application starts serving.
5. **Protect lifecycle and tests.** Put resource acquisition and release in the owning module, and add or update a `TestingModule` that constructs the changed graph without the full application.
6. **Verify.** Compile the application, run the narrow unit/integration tests, and inspect startup logs for unresolved dependencies or duplicate providers. Report any module that still depends on a cycle or global.

## Failure modes and safety

- `forwardRef()` used to silence a cycle that actually indicates two modules owning the same data. The cycle returns as soon as the next feature is added.
- A `@Global()` module for convenience, making dependencies invisible and permitting any feature to reach any provider.
- Request-scoped providers injected into a singleton, turning a large subgraph request-scoped and increasing per-request allocation.
- Duplicate provider instances because a provider is declared in two modules instead of exported by its owner.
- String injection tokens that collide across packages or are renamed without updating consumers.
- Dynamic modules that read `process.env` at import time, before config validation, or that register the same connection twice under different tokens.
- Lifecycle hooks that assume they run in a particular order across modules, or that start background work without a corresponding shutdown path.
- A "common" module that accumulates unrelated utilities and becomes a hub every feature imports.
- Structural rewrites that change public module exports and break downstream consumers without a compatibility plan.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-architecture/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "OrdersModule and UsersModule import each other; we only need to check whether a user is active." Expect an ownership analysis, a recommendation to expose a narrow query/provider from `UsersModule` or move the invariant, and `forwardRef()` only as a last resort with risks.
- Activation positive: "We want a request-scoped tenant context in a Fastify-adapter NestJS app." Expect discovery of the adapter and existing request handling, a token design, an explanation of scope bubbling, and a warning not to inject it into singletons.
- Activation negative: "Our global exception filter returns 500 for validation errors." Expect `nestjs-security`, not architecture.
- Activation negative: "We use NestJS with Prisma and need a transaction that spans two repositories." Expect `nestjs-persistence` plus `database-transactions`.
- Compatibility: a NestJS application with a large existing `AppModule` and older dynamic-module conventions. Expect an incremental boundary proposal that preserves public exports and names the installed major.
- Failure/security: a proposal to mark a module `@Global()` so a tenant filter can be applied "everywhere", or to use a mutable singleton for per-request tenant data. Expect a stop and a request-scoped or explicit-parameter alternative.
- Rubric: the answer must name concrete modules/providers/tokens, explain the dependency direction, quantify the scope impact, provide a test seam, and avoid a full rewrite when a local fix is sufficient. No claim of validation or completion.

## Related first-party skills

- `nestjs` — family entry point; load it when discovery or child selection is still open.
- `nestjs-controllers` — route and DTO mechanics; do not duplicate controller design here.
- `nestjs-security` — guards, filters and request-scoped auth context; coordinate when the tenant or principal provider is security-owned.
- `nestjs-persistence` — repository/provider boundaries and transaction scope.
- `nestjs-testing` — test-module construction and provider overrides.
- `nestjs-deployment` — lifecycle, configuration and shutdown behavior in the running process.
- `backend-architecture` — framework-neutral service boundaries and dependency direction.
- `typescript`/`typescript-contracts` — typed tokens, interfaces and strict configuration.
- `software-architecture` — only when the question is broader than the NestJS module graph.

Load a cross-domain skill only when the boundary decision depends on it. A pure module-graph question does not need database, queue or observability guidance.

## External recommendations

None. Use the official NestJS modules, providers, injection-scopes and dynamic-modules documentation. The optional `nestjs-community` family recommendation is not specific to this capability and must not be treated as a dependency.

## Reference topics

- `references/module-graph.md` — discovery table, cycle taxonomy, ownership rules and safe extraction patterns.
- `references/di-scopes.md` — token/provider decision table, request-scope propagation and lifecycle matrix.
- `references/failure-modes.md` — unresolved provider, duplicate instance and scope-leak diagnostics.
- `references/sources.md` — official pages and version fields to record.

## Sources and discovery targets

- `https://docs.nestjs.com/modules` — module imports/exports, global modules and feature-module guidance. Verify current page structure and version.
- `https://docs.nestjs.com/providers` — provider forms, injection tokens and constructor injection.
- `https://docs.nestjs.com/fundamentals/injection-scopes` — scope behavior and propagation. Verify the installed major because scope rules have changed across releases.
- `https://docs.nestjs.com/fundamentals/dynamic-modules` — `register`/`registerAsync` patterns.
- `https://docs.nestjs.com/fundamentals/lifecycle-events` — hook order and shutdown hooks.
- `https://docs.nestjs.com/fundamentals/circular-dependency` — `forwardRef` guidance and its limits.
- `https://github.com/nestjs/nest` — release notes for behavioral changes.

Verify version and date at authoring time. Do not turn an example from one major into a universal rule.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0): one module per feature; no god modules; constructor injection; never instantiate services with `new` outside factories; `@Global()` only for truly cross-cutting concerns; prefer restructuring over `forwardRef()`. Add the missing distinction between module ownership and provider visibility, and expand beyond the legacy's TypeORM/Prisma assumption.

## Open questions

None blocking. Decide during implementation whether monorepo library boundaries deserve their own reference or remain a section in `references/module-graph.md`.
