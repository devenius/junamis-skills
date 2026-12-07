# NestJS DI scopes and providers

## When to load this reference

Load when choosing a provider token or form, tracing why a provider became request-scoped, designing `registerAsync` configuration, or placing lifecycle work. The installed major decides which scope and module helpers exist; record it first.

## Token and provider decision table

| Need | Registration | Injection | Constraint |
|---|---|---|---|
| Concrete service | `@Injectable()` class in `providers` | Constructor type | Preferred default; singleton. |
| Port with one adapter | `{ provide: PaymentPort, useClass: StripeAdapter }` | Abstract class type | Abstract class is both contract and token. |
| Interface only | `{ provide: PAYMENT_PORT, useClass: StripeAdapter }` | `@Inject(PAYMENT_PORT)` | Interfaces are erased; a runtime token is required. |
| Constant or options | `{ provide: OPTIONS, useValue: value }` | `@Inject(OPTIONS)` | Validate the value once at composition. |
| Derived value | `{ provide: CLIENT, useFactory, inject: [Config] }` | `@Inject(CLIENT)` | Factory may be async; failures must stop startup. |
| Alias | `{ provide: Alias, useExisting: Real }` | Either token | Same instance, not a second construction. |
| Test double | `useValue` or `overrideProvider` in `TestingModule` | Same token | Never construct a service with `new` just to test it. |

Token choice:

- **Class or abstract class** — best default; constructor injection stays simple.
- **`Symbol`** — best for library and cross-package contracts; unique runtime identity avoids collisions. Export the same symbol instance from one file.
- **String** — works, but collides across packages and survives renames silently. Use only inside one module or for legacy compatibility.
- **Enum** — runtime value, but the same collision risk as strings.

A provider is visible only inside its module unless exported. Export by token or by the full provider object; re-exporting a module exposes its exports to the importer.

## Scope comparison

| Scope | Instances | Lifecycle | Propagation | Use when |
|---|---|---|---|---|
| `DEFAULT` | One per application | Created at bootstrap, destroyed at shutdown | None | Almost everything |
| `REQUEST` | One per request, message or job context | Created per context, garbage-collected after | Bubbles up to every consumer | A value truly differs per request and cannot be passed explicitly |
| `TRANSIENT` | One per consumer | Owned by each consumer | Does not bubble | Stateful helpers that must not be shared, such as per-consumer loggers |

How scope propagates:

- `CatsController ← CatsService ← CatsRepository`: if `CatsService` is request-scoped, the controller becomes request-scoped; the repository stays singleton if it does not depend on the service.
- A request-scoped provider anywhere in a controller's chain makes the controller request-scoped, so it is instantiated per request.
- `TRANSIENT` does not make consumers transient. A singleton that injects a transient provider receives one instance and keeps it.
- Injecting `REQUEST` (or `CONTEXT` in GraphQL) makes the provider request-scoped automatically; declaring the scope again is ignored.
- Lifecycle hooks do not run for request-scoped classes. Do not put resource cleanup there.

Request scope has a real cost: per-request allocation and garbage collection across the affected subgraph, largest when a common provider is scoped. Measure before claiming an impact, and keep the scope at the edge.

## Per-request context options

| Option | Shape | Choose when | Avoid when |
|---|---|---|---|
| Explicit argument | Pass `tenantId`/principal through the call chain | The value is needed by a few methods and the call chain is short | Every layer would only forward the parameter |
| Request-scoped provider | `Scope.REQUEST` plus `@Inject(REQUEST)` | The framework must inject the value and the affected subgraph is small | A common provider would make most of the app request-scoped |
| Per-request store | `AsyncLocalStorage` wrapped in a provider | Many singletons need the current context across HTTP, consumers and jobs | The runtime or framework integration is unverified |
| Durable providers | `Scope.REQUEST` with `durable: true` and a strategy | A bounded set of tenants can share a DI sub-tree | The tenant set is unbounded or the installed major lacks the feature |
| Request-scoped gateway | Gateway scope tied to the connection | Socket work needs per-connection context (v12+) | The project is on an older major or the context is per message |

A mutable singleton for tenant or principal data is never an option: it leaks across concurrent requests. If a provider stores per-request state on `this` while scoped as a singleton, it is a defect even if tests pass sequentially.

## Dynamic modules

| Method | Purpose | Configuration source |
|---|---|---|
| `register(options)` | Configure one module instance | Literal or precomputed options |
| `registerAsync(options)` | Configure through DI | `useFactory` + `inject`, `useClass` or `useExisting` |
| `forRoot(options)` | Application-wide registration, conventionally once | Same as `register` |
| `forFeature(options)` | Per-feature registration of shared infrastructure | Feature-specific entities, queues or clients |
| `ConfigurableModuleBuilder` | Generate the static and async methods and an options token | Builder configuration; verify the installed major |

`registerAsync` accepts exactly one of `useFactory`, `useClass` and `useExisting`:

- `useFactory` returns the options object and can be async; list dependencies in `inject`.
- `useClass` instantiates a class that implements the options factory contract.
- `useExisting` reuses an existing provider that implements the same contract.
- `provideInjectionTokensFrom` can re-export providers that the nested async module needs; use it deliberately, not as a blanket.

Rules:

- Do not read `process.env` at module import time. Read it in the async factory, validate it and fail startup on missing required values.
- Return `module: TheModule` from the dynamic module metadata and include only the providers, exports and imports that instance needs.
- Avoid creating a second connection or client under a different token. Configure once and re-export.
- A dynamic module's options token is private unless consumers genuinely need the resolved options.

## Lifecycle matrix

| Hook | Trigger | Typical work | Shutdown counterpart |
|---|---|---|---|
| `onModuleInit()` | Host module dependencies resolved | Validate config, ping an owned connection | `onModuleDestroy()` |
| `onApplicationBootstrap()` | All modules initialized, before listening | Start consumers that need the full graph | `beforeApplicationShutdown()` |
| `onModuleDestroy()` | Signal or `app.close()` | Clear timers, close owned clients | — |
| `beforeApplicationShutdown()` | All destroy hooks settled | Stop accepting, drain in-flight work | — |
| `onApplicationShutdown()` | Connections closed | Final flush, exit evidence | — |

Initialization runs from the deepest imports toward the root; shutdown is reversed. Use that for broad phases only. `enableShutdownHooks()` is required for `SIGTERM`; without it only an explicit `app.close()` runs the terminating hooks.

## Test seam

- Build the changed module in a `TestingModule`, not the whole application.
- Override the token, not the private method: `overrideProvider(PAYMENT_PORT).useValue(fake)`.
- Keep request-scoped tests honest: issue two requests with different tenants and assert no cross-talk.
- For a dynamic module, test both `register` and `registerAsync`; assert that invalid options fail at construction.
- If a provider cannot be constructed without the full app, treat that as a boundary signal before adding another mock.

## Checklist

- [ ] Every provider has an explicit token and owner.
- [ ] Each request-scoped provider is listed with the subgraph it affects.
- [ ] Async configuration validates before startup completes.
- [ ] Dynamic modules register one connection per resource.
- [ ] Lifecycle work has a matching shutdown path.
- [ ] Scope-affected controllers have isolation tests.

## Sources

- NestJS documentation, "Custom providers", living v12 documentation. https://docs.nestjs.com/fundamentals/dependency-injection — accessed 2026-12-07.
- NestJS documentation, "Injection scopes", living v12 documentation. https://docs.nestjs.com/fundamentals/provider-scopes — accessed 2026-12-07.
- NestJS documentation, "Dynamic modules", living v12 documentation. https://docs.nestjs.com/fundamentals/dynamic-modules — accessed 2026-12-07.
- NestJS documentation, "Lifecycle events" and "Testing", living v12 documentation. https://docs.nestjs.com/fundamentals/lifecycle-events and https://docs.nestjs.com/fundamentals/testing — accessed 2026-12-07.
- NestJS documentation, "Async local storage" recipe, living v12 documentation. https://docs.nestjs.com/recipes/async-local-storage — accessed 2026-12-07.
