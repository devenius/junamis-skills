# Test modules

## When to load this reference

Load when constructing a `TestingModule`, deciding whether to import an application module, overriding a provider or enhancer, resolving a request-scoped dependency, or closing a module without leaking handles.

## 1. Choose the smallest module that can fail

| Situation | Module shape | Why |
|---|---|---|
| Pure branching in a service | `new Service(fakeRepo, fakeClock)` or one provider | No Nest runtime is involved, so failures point at the logic |
| DI wiring, tokens or optional providers | One provider plus the tokens it injects | Proves resolution without booting unrelated modules |
| Controller plus pipes and serialization | Controller, service fake, `APP_PIPE` or route-level pipe | Exercises the HTTP transformation path |
| Guard or interceptor in the framework chain | Controller, guard, dependency fakes, real app for E2E | Calling the method directly bypasses the chain |
| Persistence or transaction boundary | Real module/repository with a disposable database | Mocks cannot prove SQL, constraints or rollback |
| Public API contract | `createNestApplication()` with production global configuration | Routing, filters and error shape are part of the contract |

Do not import `AppModule` into a unit test to "make DI work". That couples the test to every database, broker and network client in the application.

## 2. Builder and module API

| Member | Use | Watch out for |
|---|---|---|
| `Test.createTestingModule(metadata)` | Start from `providers`, `controllers`, `imports`, `exports` | Metadata is the same shape as `@Module()` |
| `.overrideProvider(Token)` | Replace a class, factory or value provider | Token identity must match, including string and symbol tokens |
| `.overrideGuard/interceptor/filter/pipe(Type)` | Replace a framework enhancer | Globally bound enhancers need the `useExisting` pattern below |
| `.overrideModule(Module)` | Swap a whole module | Dynamic modules must be the exact registered object |
| `.useValue / .useClass / .useFactory` | Supply the replacement | `useFactory` accepts `inject` and must return the instance |
| `.useMocker(factory)` | Fallback for missing dependencies | Does not mock `REQUEST` or `INQUIRER` |
| `.setLogger(logger)` | Quiet or capture framework logs | Capture scope depends on when it is installed; verify compile-time logs |
| `.compile()` | Instantiate the graph | Asynchronous; no HTTP adapter exists yet |
| `moduleRef.get(Token)` | Static instance | Throws for scoped providers |
| `moduleRef.resolve(Token, contextId?)` | Scoped instance | Each sub-tree is distinct; repeated calls are not reference-equal |
| `moduleRef.createNestApplication(adapter?)` | Full HTTP app | Call `await app.init()` yourself |
| `moduleRef.createNestMicroservice(options)` | Microservice harness | Transport-specific options must match production |

## 3. Override strategy

| Boundary | Preferred fake | Avoid |
|---|---|---|
| Repository or data access | In-memory implementation of the repository interface, or real database | A loose object that accepts methods production does not have |
| External HTTP provider | Network stub at the client boundary or provider sandbox | Replacing an internal service that also contains the logic under test |
| Clock and ID generator | Injected deterministic functions | Freezing global time without restoring it |
| Queue producer | Fake with captured jobs plus one real-broker integration | Asserting only that `add()` was called when delivery semantics matter |
| Authentication guard | One explicit override plus a real-guard denial E2E | Disabling auth for the entire test environment |
| File system or object storage | Temp directory or container | Writing into the repository or a shared bucket |

A fake should fail when the production contract changes. If it accepts anything, it proves only that the test double works.

### Overriding a globally registered enhancer

A global guard is usually registered as a multi-provider:

```ts
providers: [
  { provide: APP_GUARD, useExisting: JwtAuthGuard },
  JwtAuthGuard,
]
```

`useExisting` makes the guard a normal provider that `overrideProvider(JwtAuthGuard)` can replace. With `useClass` the enhancer is instantiated behind the `APP_*` token and the override does not reach it. Apply the same pattern for `APP_PIPE`, `APP_INTERCEPTOR` and `APP_FILTER`.

## 4. Request scope and context

Request-scoped providers are created per request and garbage-collected afterwards. A test that needs the instance created for one request must pin the context identifier:

```ts
const contextId = ContextIdFactory.create();
vi.spyOn(ContextIdFactory, 'getByRequest').mockImplementation(() => contextId);

const service = await moduleRef.resolve(TenantService, contextId);
```

Rules:

- Use `resolve()` for request-scoped or transient providers; `get()` only returns static instances.
- `resolve()` without a context creates a fresh sub-tree, so two calls return different instances.
- Lifecycle hooks (`onModuleInit`, `onApplicationBootstrap`, shutdown hooks) do not run for request-scoped classes.
- Supply tenant, user and request IDs through the resolved provider or an explicit request object, not through mutable module state.
- Restore the `ContextIdFactory` spy after the test; a leaked spy changes every later request.

For a controller test that must exercise the request path end to end, create the real app and send an HTTP request rather than resolving a controller directly. Direct resolution skips guards, pipes and interceptors.

## 5. Module lifecycle checklist

- `compile()` per suite, not per assertion, unless isolation requires a rebuild.
- `await app.init()` after `createNestApplication()`; `init()` is what triggers `onModuleInit` and `onApplicationBootstrap`.
- `await app.close()` in `afterAll` even when the test failed; closing triggers the shutdown hooks and closes the HTTP server.
- `app.close()` does not terminate the Node.js process. Clear intervals, subscribers and third-party clients that keep the loop alive.
- Do not enable shutdown hooks in every parallel test app; listener accumulation produces warnings. Call `close()` explicitly instead.
- Reset mutable fakes, caches and module-level singletons between tests.
- Prefer one app per file or worker. A shared app is safe only when tests do not mutate its state or configuration.

## 6. Common construction mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| Importing the full app for a unit test | Slow suite, unrelated connection errors | Provide only the class and its direct dependencies |
| Recreating a dynamic module before override | Override silently has no effect | Keep and pass the exact registered module object |
| Using `get()` on a scoped provider | Resolution error or wrong instance | Use `resolve()` with the intended context |
| Forgetting `app.init()` | Routes, hooks and adapter are not ready | Await `init()` before requests |
| Forgetting `app.close()` | Hanging CI process, leaked handles | Close in `afterAll`, including failure paths |
| Replacing a guard globally | No test exercises the real security path | Override narrowly and keep one real-guard E2E case |
| Sharing one module across files | Order-dependent state | Rebuild per file; reset shared fakes |

## Sources

- NestJS, *Testing* (Nest 12 docs; `TestingModule`, overrides, `useMocker`, `CapturingLogger`, scoped instances; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/testing
- NestJS, *Module reference* (Nest 12 docs; `get()`, `resolve()` and context identifiers; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/module-ref
- NestJS, *Injection scopes* (Nest 12 docs; request-scoped and transient providers; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/injection-scopes
- NestJS, *Lifecycle events* (Nest 12 docs; init and shutdown hook order; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Custom providers* (Nest 12 docs; `useValue`, `useClass`, `useFactory`, `useExisting`; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/custom-providers
