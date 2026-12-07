# Runtime contract: bootstrap, adapter and configuration

## When to load this reference

Load when you need to establish what a NestJS service actually starts: the adapter, bootstrap calls, environment schema, process model, port/host binding, proxy behavior and test parity. Load it before editing `main.ts`, a Dockerfile or a deployment manifest.

## 1. Record the contract

| Field | Evidence | Why it matters |
|---|---|---|
| Nest and Node | `@nestjs/core` version, `process.version`, module format | Feature and adapter support |
| Adapter | `@nestjs/platform-express`, `@nestjs/platform-fastify` or `@nestjs/platform-node` | Request/response APIs, body parsing, plugins, tests |
| Bootstrap | `main.ts` and any `createNestApplication` call | Global prefix, versioning, pipes, CORS, raw body |
| Port and host | `app.listen(...)`, `PORT`, Fastify host argument | Container reachability and probes |
| Config | `ConfigModule`, schema, custom `validate`, `getOrThrow` | Fail-fast behavior and secret handling |
| Process model | One process, cluster, PM2, multiple replicas, standalone context | Signals, CPU use, shutdown |
| Edge | TLS termination, proxy hops, body limits, streaming | Client IP, cookies, timeouts, buffering |
| Tests | E2E application factory and adapter | Production parity |
| Build | Output directory, entrypoint, production dependencies | Image and start command |

Discovery commands are in the skill. Also read the lockfile, because a package may be present transitively without being the one the app uses.

## 2. Adapter comparison

| Concern | Express | Fastify | Node adapter |
|---|---|---|---|
| Package | `@nestjs/platform-express` | `@nestjs/platform-fastify` | `@nestjs/platform-node` |
| Default | Yes, when no adapter is passed | No | No |
| Application type | `NestExpressApplication` | `NestFastifyApplication` | `NestNodeApplication` |
| Listen host | Node default (all interfaces) | localhost unless a host is passed | Node default |
| Middleware | `(req, res, next)` Express objects | Raw `req`/`res`; plugins via `app.register` | Express-style stack and helpers |
| Reply API | `res.status().json()` | `reply.status().send()`; redirect via `status().redirect()` | Express-style helpers |
| Raw body | `rawBody: true` with built-in parser | `rawBody: true` with built-in parser | Check the installed adapter |
| Cookies/multipart | Express middleware ecosystem | Fastify plugins (`@fastify/cookie`, `@fastify/multipart`) | Express middleware packages generally work |
| Test injection | `supertest` against the HTTP server | `app.inject()` with light-my-request | `app.inject()` with light-my-request |

Nest 12.3+ documentation recommends the Node adapter, citing throughput and Express-style helpers. That is a framework recommendation, not a mandate. A migration changes body limits, cookies, multipart, error serialization, Swagger setup, middleware and test assumptions; treat it as its own release with a compatibility inventory.

Fastify binding is the highest-value check:

```ts
const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  new FastifyAdapter(),
);
await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
```

Express and Node adapters should also bind deliberately in a container. Confirm the listening address from inside the container, not from the host.

## 3. Bootstrap responsibilities

A production bootstrap usually owns, in this order:

1. Create the application with the chosen adapter.
2. Enable shutdown hooks before `listen()` if the process must drain.
3. Configure the logger (JSON, levels, redaction) before or at creation.
4. Set a global prefix and API versioning if the public contract requires it.
5. Configure CORS, body limits, raw body and proxy trust.
6. Register global pipes, filters and interceptors that belong to the HTTP edge.
7. Start listening; log the resolved port and adapter, not secrets.
8. Handle startup failure with a non-zero exit and a safe error message.

Keep business configuration out of `main.ts`. The bootstrap should read a validated config object, not scatter `process.env` reads.

## 4. Configuration

| Requirement | Safe pattern | Failure if skipped |
|---|---|---|
| Required value | Schema without a default, or `getOrThrow` | `undefined` reaches a client and fails on first request |
| Typed value | Coercion in the schema (`PORT` string to number) | String port, wrong timeout, silent fallback |
| Default | Explicit default for non-secret values | Environment-specific code paths |
| Secret | Runtime injection from a secret manager | Secret in image, build log or repository |
| Environment split | One schema, environment-specific values | Drift between staging and production |
| Fail fast | Throw during module/bootstrap init | Process listens but cannot serve |

`@nestjs/config` 12 accepts a Standard Schema through `validationSchema` (Zod, Valibot, ArkType) or a custom `validate()` function. Older majors commonly used Joi. Confirm the installed major and that validation runs before the port opens. Variables not declared by the schema may still be readable, so do not equate schema validation with a complete allowlist.

Connection settings used by `forRootAsync` factories should come from `ConfigService` or a namespaced config object. A factory that reads `process.env` directly bypasses validation unless the same schema validated that key earlier.

## 5. Process model

| Model | Use when | Constraint |
|---|---|---|
| One Node process per container | Default for Kubernetes/ECS | Scale with replicas; probe and drain each process |
| Cluster module or PM2 | A VM must use multiple cores | Each worker needs its own port strategy, health and graceful exit |
| Multiple containers | Normal horizontal scaling | Shared state must be external; sticky sessions only when required |
| Standalone application context | Migrations, CLI work, workers | `NestFactory.createApplicationContext`; close explicitly; no HTTP listener |
| Serverless handler | Platform-managed lifecycle | Verify cold start, connection reuse and shutdown semantics |

Nest lifecycle hooks run for standalone contexts too, but `app.close()` does not terminate a process that still has timers or handles. A worker context must close its consumers and clients before exit, and the deployment must not assume HTTP shutdown covers it.

## 6. Proxy, streaming and test parity

- **Trusted proxy.** Express: `app.set('trust proxy', ...)`. Fastify: the `trustProxy` server option; numeric hop counts are ignored in Fastify 5.12.1+, so use an address/CIDR list or a trust function. Set only the proxies you control; `true` behind an untrusted path lets clients spoof `X-Forwarded-For`.
- **Forwarded headers.** Confirm the proxy sets `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-For`. Secure cookies and absolute redirects depend on the resolved scheme and host.
- **Body limits.** Set JSON/form limits in the adapter (Express `useBodyParser`, Fastify `bodyLimit`) and in the proxy. A framework default is not a security policy.
- **Raw body.** Signature verification needs the unparsed bytes. Enable `rawBody: true` and keep the built-in parser enabled; disabling the body parser also removes the raw body.
- **Streaming/SSE.** Disable proxy buffering (for nginx, `X-Accel-Buffering: no`), raise read timeouts for long streams, and verify chunks arrive through the real edge. Compression can buffer small chunks.
- **Test parity.** Build the E2E application with the same adapter as production. With the Node adapter, pass `new NodeAdapter()` to `createNestApplication`; otherwise the test may create an Express app.

## 7. Completion checklist

- Adapter, application type and listen host recorded and verified in the container.
- Config schema covers every required value; missing values fail before listening.
- Secrets are runtime-injected and absent from build args, logs and health output.
- Process model is explicit; worker/standalone contexts have their own close path.
- Proxy trust, forwarded headers, body limits and streaming behavior verified through the real edge.
- E2E tests use the production adapter and bootstrap order.
- `main.ts` contains no unvalidated environment access or business logic.

## Sources

- NestJS, *First steps* (accessed 2026-12-07): https://docs.nestjs.com/first-steps
- NestJS, *HTTP adapters* (accessed 2026-12-07): https://docs.nestjs.com/http/performance
- NestJS, *Configuration* (accessed 2026-12-07): https://docs.nestjs.com/techniques/configuration
- NestJS, *Raw body* (accessed 2026-12-07): https://docs.nestjs.com/faq/raw-body
- NestJS, *Lifecycle events* (accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Standalone applications* (accessed 2026-12-07): https://docs.nestjs.com/standalone-applications
- Fastify, *Server* (accessed 2026-12-07): https://fastify.dev/docs/latest/Reference/Server/
- Express, *Behind proxies* (accessed 2026-12-07): https://expressjs.com/en/guide/behind-proxies.html
- Node.js, *HTTP* (accessed 2026-12-07): https://nodejs.org/api/http.html
