---
name: nestjs-architecture
description: "Use when shaping a NestJS application's structure: module graph and feature boundaries, provider registration and injection tokens, DI scopes and request-scope propagation, dynamic modules and async configuration, circular dependencies, lifecycle ownership and monorepo library boundaries. Produces the smallest reviewable structural change with a test seam, not a rewrite; excludes HTTP contract design, guards and filters, ORM queries, queues, gateways and deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS architecture

## Purpose and activation

Own the static and runtime structure of a NestJS application: which modules exist, what they export, which provider tokens are public, how dependencies point, how long providers live, and where resources are opened and closed. The deliverable is a small, reviewable structural change — an exported provider, a moved invariant, a narrowed token, a removed cycle, a dynamic module that validates its options — plus a test seam that proves the graph still constructs.

Architecture is the set of choices that are expensive to reverse. Moving a file is not architecture; deciding which module owns tenant data, or preventing request scope from swallowing a singleton graph, is.

Activate when:

- two feature modules import each other, or `forwardRef()` is spreading;
- a request-scoped tenant, principal or trace context must be available in services;
- a module boundary, shared module or public export is being drawn or challenged;
- an integration should become a dynamic module with `register`/`registerAsync`;
- lifecycle ownership, startup order or shutdown resources are unclear;
- a monorepo or library split changes the dependency direction;
- a provider is hard to construct in a test module, suggesting hidden state or an over-broad module.

## When not to use

- **Routes, DTOs, pipes, serialization or OpenAPI**: use `nestjs-controllers`; contract design is `api-design-rest`.
- **Guard/interceptor/filter order, auth integration or tenant checks**: use `nestjs-security`.
- **ORM integration, transactions, migrations or pooling**: use `nestjs-persistence`.
- **Queues, cron, consumers or drain**: use `nestjs-workers`.
- **Gateways, rooms or socket auth**: use `nestjs-realtime`.
- **`TestingModule`, overrides or E2E harness**: use `nestjs-testing`; this skill only provides the seam.
- **Adapter, health, config loading or containers**: use `nestjs-deployment`.
- **Framework-neutral layering for a non-NestJS service**: use `backend-architecture` or `software-architecture`.
- **A live incident**: stabilize and roll back with `reliability` first.

## Project discovery

Record the graph before proposing a boundary. A diagram you have not checked is a guess.

| Area | Evidence to collect |
|---|---|
| Version and runtime | `@nestjs/core` major, Node major, ESM or CommonJS, TypeScript strictness, `nest-cli.json` and monorepo `projects`. |
| Root graph | Root module, every `*.module.ts`, `imports`/`exports`/`providers`/`controllers`, orphan modules and `@Global()` usage. |
| Ownership | Which module writes each table or owns each decision; which modules only read; where the invariant lives. |
| Providers and tokens | Class, value, factory, `useClass`, `useExisting`; string, symbol, enum or abstract-class tokens; `@Inject()` sites. |
| Scopes | `Scope.DEFAULT`/`REQUEST`/`TRANSIENT`, `durable`, injected `REQUEST`/`CONTEXT`, and any `AsyncLocalStorage` store. |
| Dynamic modules | `register`, `registerAsync`, `forRoot`, `forFeature`, `ConfigurableModuleBuilder`, options tokens and environment reads. |
| Cycles | `forwardRef()` in providers and modules, barrel files, `ModuleRef`, and the data ownership behind each cycle. |
| Lifecycle | Hooks implemented, resources opened, `enableShutdownHooks()`, worker or scheduler entry points. |
| Tests | `TestingModule` construction, overrides, providers that need the full application, and startup logs. |
| Acceptance | The graph that must compile, the module that must not import another, and the behavior that must stay unchanged. |

If the major, module layout or ownership cannot be established where the advice depends on it, stop and report the gap.

## Workflow

1. **Map the current graph.** Build a table of module → imports, exports, providers, controllers and global status. Note the installed major because dynamic-module and lifecycle APIs vary.
2. **Name the ownership problem.** State which module owns the data and decision, which are consumers, and which dependency edge is illegal or cyclic.
3. **Choose the smallest change.** Prefer exporting an existing provider, moving one provider to its owner, or introducing a narrow contract over creating a shared module. For a larger move, stage it: narrow contract, alias with `useExisting`, move provider and tests, then remove the old edge.
4. **Resolve DI mechanics.** Choose the token and provider form explicitly; keep request scope at the boundary and list every provider that becomes request-scoped.
5. **Protect lifecycle and tests.** Open and close resources in the owning module; add or update a `TestingModule` that builds the changed graph without the whole application.
6. **Verify.** Compile, run the narrow tests, inspect startup logs for unresolved dependencies or duplicate instances, and report any remaining cycle or global.

### Module ownership and dependency direction

| Module kind | Owns | May depend on | Must not own |
|---|---|---|---|
| Feature | Its data, invariants and use cases; a small public provider surface | Shared contracts, infrastructure ports | Another feature's tables or internals |
| Shared contract | Stable types, tokens and pure policy used by several features | Nothing feature-specific | ORM entities, request objects, vendor SDKs |
| Infrastructure | Database, cache, broker, config, logging adapters | Its driver and configuration | Feature modules or business rules |
| Composition root | Wiring and process bootstrap | Everything it constructs | Behavior that features call back into |

Rules:

- A module exports only what consumers need; the rest stays internal.
- One writer per data set. Shared reads are fine; shared writes are a distributed transaction in disguise.
- Infrastructure never imports a feature. A feature may import infrastructure or a shared contract.
- `@Global()` is reserved for truly cross-cutting infrastructure and registered once. Convenience globals hide dependencies.
- A "common" module that every feature imports is a second god module; split it by ownership or delete it.

### Providers, tokens and scopes

| Need | Form | Token | Watch |
|---|---|---|---|
| Ordinary service | Class provider | Class | Keep it singleton unless a request value is required. |
| Interface or port | `useClass` with an abstract class | Abstract class | Constructor injection works without `@Inject()`. |
| Interface without runtime class | `useClass`/`useFactory` | `Symbol` or string | Prefer an exported `Symbol`; string tokens collide across packages. |
| Constant or config | `useValue` | Class, symbol or string | Validate the shape before it reaches consumers. |
| Derived dependency | `useFactory` with `inject` | Any | Mark optional dependencies explicitly. |
| Alias | `useExisting` | Any | Same instance by two tokens, not a second instance. |

| Scope | Lifetime | Propagation | Cost |
|---|---|---|---|
| `DEFAULT` | One instance for the application | None | Lowest; instantiated at bootstrap. |
| `REQUEST` | One instance per request, message or job context | Bubbles up the injection chain to every consumer | Per-request allocation; can make a large subgraph request-scoped. |
| `TRANSIENT` | One instance per consumer | Does not bubble; each consumer gets its own | Unbounded instances if injected widely. |

Keep scope at the boundary. If many singleton providers only need the current tenant or principal, prefer an explicit argument or a per-request store over turning the graph request-scoped. Durable providers can group request-scoped sub-trees for a bounded set of tenants, but only when the installed major supports them.

### Dynamic modules and cycles

| Situation | Pattern | Rule |
|---|---|---|
| Provider needs one option | Plain provider or `useValue` | Do not build a dynamic module for a constant. |
| Module configured once per app | `forRoot`/`register` | Export the configured providers; keep the options token private unless consumers need it. |
| Configuration depends on DI | `registerAsync`/`forRootAsync` with `useFactory`, `useClass` or `useExisting` | Exactly one of the three; declare `inject`; validate the resolved options. |
| Reusable per-feature registration | `forFeature` | Registration must not create a second connection or duplicate provider. |
| Repeated async boilerplate | `ConfigurableModuleBuilder` | Verify the installed major; hand-written `registerAsync` remains valid. |

Cycles, in order of preference:

1. Move the shared invariant to one owner and export a narrow provider.
2. Extract a pure contract or token into a shared module.
3. Replace a direct call with an event when eventual consistency is acceptable.
4. Use `ModuleRef` to resolve one side lazily.
5. Use `forwardRef()` on both sides only as a documented last resort with a removal plan.

`forwardRef()` makes instantiation order indeterminate, can produce undefined dependencies with request scope, and injects a placeholder whose `#private` fields and captured `this` may not be the final object. Barrel files are a common hidden cause; import concrete files instead.

### Lifecycle and process boundaries

| Hook | Runs | Use it for |
|---|---|---|
| `onModuleInit()` | After the host module's dependencies resolve | Validate configuration, warm a connection owned by this module. |
| `onApplicationBootstrap()` | After all modules initialize, before listening | Start work that requires the whole graph. |
| `onModuleDestroy()` | After a termination signal or `app.close()` | Stop timers, close clients owned here. |
| `beforeApplicationShutdown()` | After all destroy hooks resolve | Stop accepting work; drain. |
| `onApplicationShutdown()` | After connections close | Final cleanup and exit evidence. |

Initialization runs from the most deeply imported modules toward the root; shutdown runs in reverse. Do not depend on sibling ordering. `enableShutdownHooks()` is opt-in for signals, and hooks do not run for request-scoped classes.

## Correctness, security, performance and operability

- **Module visibility is not ownership.** Exporting a provider makes it reachable; it does not make the exporting module the data owner.
- **Scope is a performance and correctness decision.** A request-scoped provider injected into a common singleton turns the graph request-scoped and can leak one request's context into another if state is stored on the instance.
- **Tokens are API.** Renaming a string token or changing its provider silently breaks consumers; use an exported symbol or abstract class and search every `@Inject()` site.
- **Dynamic modules validate before serving.** Read and validate environment values in the factory, not at import time; fail startup on missing required values.
- **A cycle usually signals two owners.** Silencing it with `forwardRef()` leaves the ownership conflict for the next feature.
- **Lifecycle work needs a matching shutdown path.** A timer, connection or background loop opened in `onModuleInit()` must close in `onModuleDestroy()`.
- **Version-dependent advice.** Scope rules, request-scoped gateways, durable providers and dynamic-module helpers differ by major. Name the version and the discovery command.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unresolved provider | Startup or `TestingModule` fails with "Nest can't resolve dependencies" | Register in the owner, export the token, import that module where injected. |
| Duplicate instance | Two consumers see different state; two connections exist | Declare once, export it, and use `useExisting` for aliases. |
| Global module for convenience | Every feature can inject anything; imports no longer explain dependencies | Restrict `@Global()` to infrastructure; import the owner explicitly. |
| Request-scope leak | Latency or memory rises; per-request data appears on a singleton | Move scope to the boundary, pass the value explicitly, or use a per-request store. |
| Token collision | Wrong provider injected after a rename or across packages | Use an exported `Symbol` or abstract class; update every registration and injection. |
| Dynamic module reads env too early | Tests and production resolve different options; missing key surfaces late | Move reads into `useFactory`; validate and fail at startup. |
| Double connection | The same database or broker is registered under two tokens | One owning module and one token; re-export instead of re-registering. |
| Cycle returns | `forwardRef()` count grows with each feature | Restore ownership: move the invariant, extract a contract or use an event. |
| Lifecycle assumption | Hook order differs from expectation; resource closes too early | Use the documented order only for broad phases; put release in the owning module. |
| Shutdown does not run | Signals leave timers or connections open | Call `enableShutdownHooks()`; keep shutdown work out of request-scoped classes. |
| Common-module hub | Nearly every feature imports one utilities module | Split by capability or move helpers to their owners. |

The diagnostic catalogue with tests and recovery order is [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
node -p "require('@nestjs/core/package.json').version"
pnpm exec tsc --noEmit
pnpm build
pnpm test
# plus the narrow integration test that constructs the changed graph
```

Evidence to record: the module table before and after, the removed or added edge, the `TestingModule` that builds without the full app, a startup log with no unresolved dependency, a scope inventory for any request-scoped provider, and a two-request or two-tenant test for context isolation.

Complete when:

- the installed major, module layout and ownership are recorded;
- the changed edge and its direction are named, not described as a folder opinion;
- the token, provider form and scope are explicit;
- request scope is confined to the boundary and documented;
- cycles are removed or justified with a removal plan;
- lifecycle ownership includes a shutdown path;
- the changed graph compiles and the narrow tests pass;
- public exports and any unexercised paths are reported.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `nestjs` — family entry point when discovery or child selection is still open.
- Siblings, all ready: `nestjs-controllers`, `nestjs-security`, `nestjs-persistence`, `nestjs-workers`, `nestjs-realtime`, `nestjs-testing`, `nestjs-deployment` — each owns the mechanics this skill only places.
- `backend-architecture` — framework-neutral boundaries, dependency rules and staged extraction.
- `typescript` — typed tokens, abstract classes, strict configuration and module resolution.
- `software-architecture` — only when the question is broader than the NestJS module graph.
- `authentication`, `authentication-authorization` — when a principal or tenant provider is security-owned.
- `database`, `database-migrations` — data ownership and schema movement during extraction.
- `devops-deployment`, `reliability` — process lifecycle, rollout and rollback.

## External recommendations

None for this capability. Use the official NestJS modules, providers, injection-scopes, dynamic-modules and lifecycle documentation. The optional `nestjs-community` family recommendation is advisory, not specific to this capability, and must not be treated as a dependency.

## Sources

- NestJS documentation, "Modules", living v12 documentation. Used for encapsulation, exports, shared modules, re-exporting and `@Global()`. https://docs.nestjs.com/modules — accessed 2026-12-07.
- NestJS documentation, "Custom providers", living v12 documentation. Used for provider forms, tokens, `@Inject()` and abstract classes. https://docs.nestjs.com/fundamentals/dependency-injection — accessed 2026-12-07.
- NestJS documentation, "Injection scopes", living v12 documentation. Used for scope lifetimes, bubbling, durable providers and per-request stores. https://docs.nestjs.com/fundamentals/provider-scopes — accessed 2026-12-07.
- NestJS documentation, "Dynamic modules" and "Circular dependency", living v12 documentation. Used for `registerAsync`, `ConfigurableModuleBuilder`, `forwardRef()` limits and barrel-file risk. https://docs.nestjs.com/fundamentals/dynamic-modules and https://docs.nestjs.com/fundamentals/circular-dependency — accessed 2026-12-07.
- NestJS documentation, "Lifecycle events", living v12 documentation. Used for hook order, opt-in shutdown and request-scoped exclusions. https://docs.nestjs.com/fundamentals/lifecycle-events — accessed 2026-12-07.
- NestJS documentation, "Testing" and "CLI libraries", living v12 documentation. Used for `TestingModule` seams and library boundaries. https://docs.nestjs.com/fundamentals/testing and https://docs.nestjs.com/cli/libraries — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26, for current-major evidence. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Module graph](references/module-graph.md) | Mapping ownership, classifying edges, breaking cycles, or planning a staged extraction and library boundary |
| [DI scopes](references/di-scopes.md) | Choosing a token or provider form, tracing request-scope propagation, designing a dynamic module or placing lifecycle work |
| [Failure modes](references/failure-modes.md) | An unresolved provider, duplicate instance, scope leak, token collision or lifecycle failure needs a diagnosis and a test |
| [Sources](references/sources.md) | Checking the exact page, major or date behind a structural claim |
