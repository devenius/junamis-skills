---
name: nestjs-deployment
description: "Run a NestJS service in production: discover the HTTP adapter and bootstrap, validate configuration at startup, split liveness from readiness, drain gracefully on SIGTERM, build a hardened container, order migrations before traffic, and expose redacted logs, metrics and traces. Covers Express, Fastify and the Node adapter, Terminus, proxies and release verification."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS deployment

## Purpose and activation

Own the runtime contract of a NestJS service. The deliverable is a named adapter and process model, configuration that fails before the port opens, structured logs with redaction, separate liveness and readiness semantics, a shutdown sequence that fits the orchestrator's grace period, a reproducible non-root image, and a release order in which migrations precede traffic.

Activate when:

- a NestJS service is being containerized for Kubernetes, ECS, Cloud Run or a VM;
- `/health` returns 200 while the database, broker or cache is unusable;
- the service must move between Express, Fastify and the Node adapter;
- configuration is read ad hoc from `process.env` and missing values surface on first request;
- migrations run in every pod at startup or after new code starts;
- logs, metrics or traces must be safe and useful in production.

The task belongs here when the question is **what starts, what it exposes, how it validates configuration, how it stops, and what evidence proves the artifact is healthy**. Platform rollout strategy, pipeline design and image supply-chain policy are adjacent owners.

## When not to use

| Concern | Use instead |
|---|---|
| CI/CD pipeline, environment promotion, blue/green or canary policy | `devops-deployment`, `devops-release`; this skill supplies NestJS constraints |
| Rollback execution during an incident | `reliability-rollback`, `reliability-incident-response` |
| Container CVE policy, base-image provenance, dependency supply chain | `security-supply-chain` (planned) |
| Queue delivery, retries, idempotency and worker leadership | `nestjs-workers`; this skill owns their shutdown hook |
| Business invariants and transaction boundaries | `nestjs-persistence`, `backend-business-logic` |
| Authentication protocol, sessions, CSRF and authorization policy | `authentication`, `authentication-sessions`, `nestjs-security` |
| Kubernetes cluster operations, ingress and node lifecycle | `kubernetes-workloads` (planned), `devops` |
| Metrics/tracing backend selection and alert routing | `observability` (planned) |

## Project discovery

Build the runtime contract before changing bootstrap or manifests.

| Area | Evidence to collect |
|---|---|
| Versions | Nest major, Node major, module format, package manager, adapter package and version. |
| Bootstrap | `main.ts`, `NestFactory.create`, adapter instance, global prefix, versioning, body parser, CORS, raw body. |
| Process model | Single process, cluster/PM2, multiple replicas, standalone worker contexts, serverless handler. |
| Configuration | Env schema, defaults, secret injection, `.env` files, build-time values, fail-fast behavior. |
| Logging | Built-in logger or Pino/Winston, JSON output, levels, redaction, request/trace IDs. |
| Health | Paths, indicators, timeouts, caching, liveness versus readiness, shutdown status. |
| Shutdown | `enableShutdownHooks()`, signal handling, drain deadline, connection close, forced exit. |
| Container | Dockerfile stages, user, filesystem, dependencies, port, init process, stop signal. |
| Release | Migration mechanism and runner, readiness gate, rollout strategy, rollback artifact. |
| Edge and telemetry | TLS termination, trusted proxy hops, forwarded headers, body limits, streaming, log/metric/trace destination. |

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "process.version"
pnpm list @nestjs/platform-express @nestjs/platform-fastify @nestjs/platform-node \
  @nestjs/config @nestjs/terminus --depth 0
rg -n "NestFactory.create|FastifyAdapter|NodeAdapter|enableShutdownHooks|setGlobalPrefix|enableVersioning|enableCors|rawBody|bodyParser" src test
rg -n "process.env|ConfigModule|validationSchema|validate:|getOrThrow" src
rg -n "HealthCheck|TerminusModule|/health|readiness|liveness" src
```

Version gates: Nest 12.3+ documentation recommends `@nestjs/platform-node`; older projects may still default to Express. Terminus 12 changed health-check configuration (`.withTimeout()`, `.cacheFor()`, `gracefulShutdownTimeoutMs`). `@nestjs/config` 12 accepts Standard Schema; older majors commonly used Joi. Read the installed majors.

## Workflow

1. **Record the runtime contract.** Name the adapter, Nest/Node majors, port, health paths, shutdown deadline, process model and migration runner. Mark every value that is assumed rather than observed.
2. **Choose or confirm the adapter.** Use the table below. Do not switch adapters as part of a release that has another purpose; adapter changes alter body parsing, cookies, error serialization, middleware and tests.
3. **Validate configuration at startup.** Define required values, types and defaults in one schema. Throw before `listen()` if a required secret is absent. Inject secrets at runtime; never bake them into the image or build args.
4. **Make logs production-shaped.** Emit JSON to stdout, set levels from config, attach request/tenant identifiers, and redact authorization, cookies, passwords and tokens. Never log whole bodies by default.
5. **Split liveness from readiness.** Liveness answers "is the process wedged?" and checks no dependency. Readiness answers "can this instance serve traffic now?" and checks required dependencies with a bounded timeout and optional cache.
6. **Implement shutdown.** Stop accepting new work, fail readiness, drain HTTP keep-alive and consumers, close database/broker clients, then exit within the orchestrator grace period.
7. **Build a reproducible image.** Multi-stage build, frozen lockfile, production dependencies only, non-root user, read-only root filesystem where practical, explicit `NODE_ENV`, correct port and signal handling.
8. **Order the release.** Run migrations as one controlled job before new code receives traffic. Deploy backward-compatible code, verify readiness, then complete the rollout. Keep the previous artifact available.
9. **Verify the artifact, not the source.** Start the built image, probe readiness before and after dependencies, send SIGTERM during a request, inspect logs and metrics, and record what was tested locally versus on the target platform.

### Adapter selection

| Adapter | Package | Defaults and implications |
|---|---|---|
| Express | `@nestjs/platform-express` | Default when no adapter is passed; widest middleware compatibility; `NestExpressApplication` exposes Express-specific methods |
| Fastify | `@nestjs/platform-fastify` | Listens on localhost by default, so containers must call `listen(port, '0.0.0.0')`; plugins replace Express middleware; middleware receives raw `req`/`res`; reply API differs |
| Node | `@nestjs/platform-node` | Runs on `node:http`; Nest 12.3+ docs recommend it; Express-style request/response helpers cover much middleware; pass `NodeAdapter` in e2e tests too |

A benchmark is not a reason to migrate. The adapter handles a small part of a request that waits on a database or another service. Migrating changes multipart, cookies, raw body, error rendering, Swagger setup and test behavior; inventory those before switching.

### Configuration rules

- One schema owns required values. In `@nestjs/config` 12, `validationSchema` accepts a Standard Schema such as Zod; a custom `validate()` is the alternative. Confirm the installed major before copying a Joi example.
- Fail during bootstrap, not on the first request. A missing `DATABASE_URL` or signing key must stop the process with a clear, secret-free message.
- Keep environment-specific values at runtime. One image should be promotable across environments when the platform injects configuration.
- Do not put secrets in `NEXT_PUBLIC`-style client values, build args, image layers, logs, health payloads or error responses.
- Namespaced config and `ConfigService.getOrThrow` reduce scattered `process.env` reads; adopt them only where the project already uses `ConfigModule`.

### Health semantics

| Probe | Question | Checks | Failure action |
|---|---|---|---|
| Liveness | Is the process broken or deadlocked? | Event loop responsiveness, no required dependency | Restart the container |
| Readiness | Can this instance serve traffic now? | Required database, broker or cache within a timeout | Remove from load balancing |
| Startup (optional) | Has initialization completed? | Migrations, warm caches, model/index readiness | Hold traffic until complete |

Use Terminus or an equivalent, not an ad hoc 200. With Terminus 12, chain `.withTimeout('1s')` on a check, `.cacheFor()` for expensive probes, and configure `gracefulShutdownTimeoutMs` so readiness returns 503 `shutting_down` before the process exits. A probe that runs an expensive query on every poll can cause the outage it is meant to detect.

### Shutdown order

1. Receive `SIGTERM` (enable `app.enableShutdownHooks()`; without it, Nest lifecycle hooks do not run on signals).
2. Fail readiness and stop accepting new connections.
3. Drain in-flight HTTP requests and active streams within the deadline.
4. Stop consumers and scheduled jobs from taking new work; finish or checkpoint current work.
5. Close database pools, broker clients and caches.
6. Exit. `app.close()` runs hooks and closes the server but does not by itself terminate the Node process if timers or handles remain.

Set the application deadline below the platform's termination grace period, allowing time for the proxy to stop routing. A `preStop` sleep can cover load-balancer lag; it is not a substitute for draining.

## Correctness, security, performance and operability

### Correctness

- Adapter, port and host match the container and probe configuration. Fastify's localhost default is a classic "works locally, unreachable in Kubernetes" bug.
- Readiness reflects serving ability, not just process liveness. A passing liveness probe does not mean traffic works.
- Shutdown finishes the work it acknowledged. A request drained after commit is safe; one acknowledged before commit is lost.
- E2E tests create the application with the same adapter as production. A test that silently uses Express does not prove the Fastify path.

### Security

- Trust proxy only from known hops. Express uses `app.set('trust proxy', ...)`; Fastify has a `trustProxy` option. Wrong trust yields spoofable client IPs, insecure cookies and bypassed rate limits.
- Enforce TLS at the edge and set HSTS there; use secure, `HttpOnly`, appropriately `SameSite` cookies. Cookie and CSRF policy belongs to `nestjs-security` and `authentication-sessions`.
- Bound request body, header and upload sizes. A container memory limit is not a body-size policy.
- Do not expose versions, commit hashes, environment names, connection strings or dependency details in health or error payloads.
- Run as non-root with a read-only root filesystem and a writable temp/cache path only where needed.
- Keep secrets out of build args and image layers; rotate anything that leaked.

### Performance

- Node is single-threaded per process. Scale with replicas or a deliberate cluster, not by assuming one process uses all cores.
- Set container memory above measured RSS plus headroom; expose heap and event-loop lag. A limit below real usage causes OOM kills that look like random restarts.
- Align proxy idle/read timeouts with application and keep-alive timeouts. A proxy that closes a reused connection mid-request produces intermittent 502s.
- Streaming, SSE and large downloads need proxy buffering disabled and timeouts longer than the stream. Verify the real edge, not only localhost.

### Operability

- Emit startup, readiness transitions, shutdown start/finish and migration outcomes as structured events.
- Export request rate, errors, duration, saturation, event-loop lag, pool usage and dependency latency. Alert on symptoms users feel, not every log line.
- Include a version or commit identifier in logs and a non-sensitive build endpoint or header.
- Record the exact command used to build and start the artifact, the adapter, the Node/Nest versions and the platform assumptions.
- Version-dependent advice: adapters, Terminus options, config validation and shutdown behavior change by major. Record what was verified.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Health is a constant 200 | Traffic reaches an instance with a dead database | Split liveness/readiness; add a bounded dependency check; test an unavailable dependency |
| Missing shutdown hooks | Rolling deploy drops requests or jobs | Call `enableShutdownHooks()`; verify SIGTERM; add a drain test |
| Process exits before drain | In-flight requests fail during deploy | Withdraw readiness first, drain, close clients, then exit; extend grace beyond longest request |
| Migrations in every pod | Startup deadlocks or duplicate DDL | Run one migration job before the rollout; gate readiness on completion |
| Fastify bound to localhost | Container health checks and traffic fail | `listen(port, '0.0.0.0')`; verify inside the container |
| Unverified deploy claim | "It works" based on local `start` | Run the built artifact and the target probes; record evidence |

Recovery: stop the rollout, keep the previous artifact serving, preserve logs and probe output, then fix the bootstrap or manifest. Do not disable readiness or widen the grace period as the only fix. If the platform, adapter or signal behavior is unknown, report `blocked` with the missing fact.

## Verification and completion criteria

- **Build artifact:** inspect the image, user, entrypoint, `NODE_ENV`, exposed port and installed production dependencies; confirm the same image is promoted.
- **Startup config:** start with a required value missing; assert a clear failure before the port opens. Start with valid values; assert readiness only after dependencies are usable.
- **Liveness/readiness:** stop the database or broker; assert readiness fails while liveness stays up, and recovery restores readiness.
- **Shutdown:** send SIGTERM during an in-flight request or stream; assert readiness fails first, the request completes, clients close and the process exits within the deadline.
- **Adapter parity:** run the e2e suite with the production adapter; verify body limits, cookies, multipart, raw body and error shape.
- **Proxy path:** send forwarded headers through the real proxy; assert the resolved client IP, secure cookie and rate-limit key.
- **Migration order:** run the migration job, then start the new version; confirm no instance serves traffic before the schema is compatible.
- **Observability:** confirm JSON logs, redaction, correlation/trace IDs, metrics and version metadata in the running artifact.
- **Evidence:** record commands, image digest, versions, probe results and anything not exercised on the target platform. Never claim a deploy succeeded unless observed.

Complete when the adapter and process model are named, configuration fails fast, logs are structured and redacted, liveness and readiness have distinct semantics, shutdown drains within the platform grace period, the image is non-root and reproducible, migrations run once before traffic, proxy/streaming behavior is verified, and the built artifact passed the health and shutdown checks.

## Related first-party skills

Load only what the task needs. All NestJS siblings are ready; cross-domain plans are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `nestjs` | The stack or adapter is undiscovered | Family entry and discovery |
| `nestjs-architecture` | Lifecycle hooks or resource ownership cross modules | Module/provider lifecycle |
| `nestjs-security` | CORS, proxy trust, cookies, CSRF or error leakage is involved | Request security policy |
| `nestjs-persistence` | Pooling, migration mechanics or startup database dependencies must change | Data boundary |
| `nestjs-workers` | Consumers or scheduled jobs must drain on shutdown | Job delivery and leadership |
| `nestjs-testing` | Bootstrap parity or health/E2E checks are missing | Test harness |
| `devops-deployment` | Pipeline, promotion, rollout and rollback strategy dominate | Platform release |
| `backend-configuration` | The environment schema or secret boundary is the question | Config architecture |
| `backend-resilience` | Timeouts, readiness and graceful degradation are the dominant risk | Failure containment |
| `nodejs` | Process signals, event loop, memory or container behavior is unclear | Runtime mechanics |
| `observability` (planned) | Logs, metrics and traces need a backend and alert policy | Telemetry platform |
| `security-supply-chain` (planned) | Image and dependency hardening policy is required | Supply chain |

## External recommendations

None for this capability. Use the official NestJS deployment, configuration, logging, lifecycle, health-check and adapter pages plus the target platform's documentation. The optional `nestjs-community` family recommendation is not a deployment authority and is never bundled. When loaded, it remains optional and must not override the discovered adapter, Nest major or platform behavior.

## Sources

- NestJS, *Deployment* (accessed 2026-12-07): https://docs.nestjs.com/deployment
- NestJS, *HTTP adapters* (accessed 2026-12-07): https://docs.nestjs.com/http/performance
- NestJS, *Configuration* (accessed 2026-12-07): https://docs.nestjs.com/techniques/configuration
- NestJS, *Logger* (accessed 2026-12-07): https://docs.nestjs.com/techniques/logger
- NestJS, *Lifecycle events* (accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Health checks* (accessed 2026-12-07): https://docs.nestjs.com/recipes/terminus
- NestJS, *Prisma* — connection lifecycle and shutdown (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- Kubernetes, *Pod lifecycle* — container termination (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Docker, *Multi-stage builds* (accessed 2026-12-07): https://docs.docker.com/build/building/multi-stage/
- Node.js, *Process signal events* (accessed 2026-12-07): https://nodejs.org/api/process.html#signal-events

Version-dependent note: adapter defaults, Terminus options, config validation and shutdown hooks differ by Nest and package major. Re-check the installed stack before applying a claim.

## Reference map

| File | Load when |
|---|---|
| [Runtime contract](references/runtime-contract.md) | Discovering bootstrap, adapter, config, process model, proxy and test parity |
| [Health and shutdown](references/health-and-shutdown.md) | Designing probes, dependency checks, drain ordering and signal deadlines |
| [Containers and release](references/containers-and-release.md) | Building the image, hardening it, ordering migrations and rolling out |
| [Security and observability](references/security-and-observability.md) | Configuring proxy trust, secrets, logs, metrics, traces and redaction |
| [Sources and version notes](references/sources.md) | Confirming an adapter, Terminus, Node or platform claim against installed versions |
