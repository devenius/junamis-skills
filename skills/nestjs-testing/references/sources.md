# Sources

## When to load this reference

Load when a recommendation depends on a NestJS major, a runner API, an adapter constructor or a testing utility, or when recording dated evidence for a review.

## 1. Verified version register

Checked against the public registry and the official documentation on 2026-12-07.

| Package or tool | Latest observed | Relevance |
|---|---|---|
| `@nestjs/core` | 12.6.3 | Current framework major; discovery must read the installed version |
| `@nestjs/testing` | 12.6.3 | `Test`, `TestingModule`, overrides and `CapturingLogger` |
| `supertest` | 7.3.2 | HTTP assertion runner used in Express E2E examples |
| `vitest` | 5.1.2 | Default runner for newly generated projects; ESM default, with Jest as the alternative |
| `jest` | 30.5.2 | Alternative runner; verify the installed major before copying timer APIs |
| Node.js | 26.14.0 (local toolchain) | Runtime used for discovery in this repository |

Discovery commands:

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "require('@nestjs/testing/package.json').version"
node -p "require('supertest/package.json').version"
node -p "require('vitest/package.json').version"
node -p "require('jest/package.json').version"
```

The docs currently expose a "See Version 11" link, so the main site is the Nest 12 documentation. A project on Nest 10 or 11 may lack newer helpers. Verify the installed package rather than assuming the site's current major.

## 2. Claim register

| Claim | Verified fact | Source | Date |
|---|---|---|---|
| `TestingModule` construction | `Test.createTestingModule()` accepts module metadata; `compile()` is asynchronous | NestJS Testing | accessed 2026-12-07 |
| Static versus scoped resolution | `get()` returns static instances; `resolve()` returns scoped instances from a unique sub-tree | NestJS Testing and Module reference | accessed 2026-12-07 |
| Override methods | `overrideProvider`, `overrideGuard`, `overrideInterceptor`, `overrideFilter`, `overridePipe`, `overrideModule`; value/class/factory forms | NestJS Testing | accessed 2026-12-07 |
| Global enhancer override | A global `APP_GUARD` must be registered with `useExisting` to be overridable by provider token | NestJS Testing | accessed 2026-12-07 |
| Auto-mocking | `useMocker()` supplies missing mocks; `REQUEST` and `INQUIRER` cannot be auto-mocked | NestJS Testing | accessed 2026-12-07 |
| Request context | `ContextIdFactory.create()` plus a `getByRequest` spy pins the DI sub-tree for a test request | NestJS Testing | accessed 2026-12-07 |
| Adapter default | Without an explicit adapter the test app is Express; Fastify needs `FastifyAdapter`, `ready()` and `inject()` | NestJS Testing and HTTP adapters | accessed 2026-12-07 |
| Node adapter | The testing docs show `NodeAdapter` and `app.inject()` for the Node adapter | NestJS Testing | accessed 2026-12-07 |
| Lifecycle hooks | `onModuleInit`/`onApplicationBootstrap` run after `init()`; destroy and shutdown hooks run on `close()` | NestJS Lifecycle events | accessed 2026-12-07 |
| Shutdown signals | `enableShutdownHooks()` is required for signal-triggered shutdown and is disabled by default | NestJS Lifecycle events | accessed 2026-12-07 |
| Request order | Middleware → guards → interceptors → pipes → handler, then interceptors; filters resolve nearest-first | NestJS Request lifecycle | accessed 2026-12-07 |
| Validation options | `transform`, `whitelist`, `forbidNonWhitelisted`, `disableErrorMessages` and `errorHttpStatusCode` exist on `ValidationPipe` | NestJS Validation | accessed 2026-12-07 |
| Queue testing seam | `@Processor`, `WorkerHost`, `@InjectQueue`, `getQueueToken` and `BullModule.registerQueue` are the BullMQ integration points | NestJS Queues; `@nestjs/bullmq` types | accessed 2026-12-07 |
| Gateway connection gate | An async `handleConnection()` is not awaited before messages are handled | NestJS Gateways | accessed 2026-12-07 |
| Log capture | `CapturingLogger` and `setLogger()` support structured log assertions | NestJS Testing | accessed 2026-12-07 |

## 3. Version gates and wording

- **Say "verify the installed major"** for override helpers, adapter classes, `CapturingLogger`, default runner and lifecycle behaviour. Do not state a minimum version unless the package changelog or documentation was checked for that introduction.
- **Runner APIs differ.** Vitest uses `vi.useFakeTimers()` and `vi.advanceTimersByTime()`; Jest uses `jest.useFakeTimers()` and `jest.advanceTimersByTime()`. The docs may show Vitest in Nest examples; adapt to the project's runner.
- **Adapter APIs differ.** Express uses `app.getHttpServer()` with Supertest; Fastify and the Node adapter use `app.inject()`. Do not mix examples.
- **`app.close()` is not process exit.** It runs the shutdown sequence and closes the server; it does not kill remaining timers or clients.
- **Lifecycle hooks skip request-scoped classes.** State this when a scoped provider test expects init or destroy hooks.
- **A mocked repository is not SQL evidence.** Say so whenever a test claims persistence, migration or transaction coverage.

## 4. Citation format

Use the page title, the product and major, the fact used, the access date and the URL:

```text
NestJS, *Testing* (Nest 12 docs; TestingModule and adapter notes; accessed 2026-12-07):
https://docs.nestjs.com/fundamentals/testing
```

For registry facts, name the package and the resolution date:

```text
npm registry, @nestjs/testing 12.6.3, resolved 2026-12-07:
https://registry.npmjs.org/@nestjs%2ftesting/latest
```

Do not cite a source as reviewed until it was opened and its version or date recorded. Do not present an example as evidence that a project's suite passes.

## 5. Gaps to state honestly

- No benchmark numbers or coverage percentages are claimed here.
- Container startup, CI sharding and runner configuration are project-specific and not verified by this skill.
- Nest documentation pages do not publish per-page revision dates; the access date is the evidence.
- Behaviour of third-party adapters, ORMs and brokers must be checked against their installed versions.

## Sources

- NestJS, *Testing* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/testing
- NestJS, *Lifecycle events* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Request lifecycle* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/faq/request-lifecycle
- NestJS, *Validation* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/techniques/validation
- NestJS, *Queues* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/techniques/queues
- NestJS, *Gateways* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/websockets/gateways
- NestJS, *HTTP adapters* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/http/performance
- NestJS, *Module reference* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/module-ref
- NestJS, *Injection scopes* (Nest 12 docs; accessed 2026-12-07): https://docs.nestjs.com/fundamentals/injection-scopes
- npm registry, `@nestjs/core` 12.6.3, `@nestjs/testing` 12.6.3, `supertest` 7.3.2, `vitest` 5.1.2, `jest` 30.5.2 (resolved 2026-12-07): https://registry.npmjs.org/@nestjs%2fcore/latest
