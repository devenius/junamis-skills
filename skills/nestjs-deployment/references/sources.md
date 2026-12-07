# Deployment sources and version register

## When to load this reference

Load when a deployment claim depends on a Nest, adapter, Terminus, Node, container or platform version, or when you need the official source behind a probe, shutdown, adapter or logging statement. Also load it when recording what was verified for a release review.

## Discovery commands

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "process.version"
pnpm list @nestjs/platform-express @nestjs/platform-fastify @nestjs/platform-node \
  @nestjs/config @nestjs/terminus --depth 0
rg -n "NestFactory.create|FastifyAdapter|NodeAdapter|enableShutdownHooks|listen\\(|rawBody|bodyParser" src
rg -n "ConfigModule|validationSchema|validate:|getOrThrow|process.env" src
rg -n "HealthCheck|TerminusModule|gracefulShutdownTimeoutMs|withTimeout|cacheFor" src
docker image inspect <image> --format '{{.Config.User}} {{.Config.Entrypoint}} {{.Config.Cmd}}'
kubectl get deploy <name> -o jsonpath='{.spec.template.spec.containers[0].image}'
```

Record the project's versions, not the registry's latest. The table below is a snapshot taken while authoring and is not a compatibility promise.

## Version register (observed 2026-12-07)

| Package or feature | Verified fact | Deployment consequence |
|---|---|---|
| `@nestjs/core` 12.6.3 | `engines.node` is `>= 20` | The container base must satisfy the project's supported Node major |
| NestJS 12.3+ | Docs recommend `@nestjs/platform-node`; Express remains the default when no adapter is passed | Adapter choice is explicit, not implied by the Nest major |
| `@nestjs/platform-node` 12.6.3 | `NodeAdapter` runs on `node:http`; Express-style request/response helpers; `app.inject()` for tests | Pass the adapter in E2E tests or tests may create Express |
| `@nestjs/platform-fastify` 12.6.3 | Fastify listens on localhost by default | Container must `listen(port, '0.0.0.0')` |
| Nest docs benchmark | Plain-route benchmark claims NodeAdapter ~50% more RPS than Express and ~5% more than Fastify on Node 24 | Vendor benchmark; measure the real route, do not migrate on this alone |
| `@nestjs/config` 12.1.1 | `validationSchema` accepts a Standard Schema (Zod, Valibot, ArkType); custom `validate()` also supported | Older Joi-only examples may not match this major |
| `@nestjs/terminus` 12.2.0 | `.withTimeout()`, `.cacheFor()`, `.degradedAfter()`, `gracefulShutdownTimeoutMs`, 503 `shutting_down` | Probe and shutdown APIs are version-specific |
| Terminus graceful timeout | Applies to `SIGTERM`; other signals switch status but may exit immediately | Verify with the real orchestrator signal |
| Nest `enableShutdownHooks()` | Required for lifecycle hooks on signals; listeners are off by default | Missing it is the common drain bug |
| Nest 12 logger | `ConsoleLogger({ json, redact, logLevels, flattenParams })`; structured params from v12 | JSON and redaction may not exist in older majors |
| Prisma ORM 7 | Nest recipe uses lifecycle hooks for disconnect; `beforeExit` is no longer supported | Do not copy an older Prisma shutdown snippet |
| Node.js current | `server.close()` stops new connections; idle keep-alive may delay exit | Close idle connections or lower keep-alive below the proxy timeout |
| Kubernetes | `terminationGracePeriodSeconds` includes `preStop`; SIGTERM follows preStop | App deadline must leave headroom |
| Docker | `--init` provides an init process and signal forwarding | PID 1 signal behavior differs from a child process |

## Claim limits

- **Adapter performance is workload-specific.** The Nest benchmark uses plain routes; a database-bound route spends most time waiting. Cite it as a vendor benchmark, not a guarantee.
- **Probe behavior is platform-specific.** Kubernetes, ECS, Cloud Run and a plain load balancer remove endpoints and send signals differently. Verify the target.
- **Terminus options change by major.** `.withTimeout()` and `.cacheFor()` are documented for Terminus 12; an older controller may use indicator-level `timeout` options.
- **Config validation is not an environment allowlist.** Undeclared variables may still be readable through `ConfigService`; validate and whitelist deliberately.
- **Docker hardening is not a security program.** A non-root, read-only container still needs dependency scanning, patching, secret rotation and network policy.
- **A local `docker stop` is not a deployment test.** It does not reproduce endpoint removal, preStop hooks or proxy draining.

## Citation format

Use the page title, the access date and the canonical URL:

```
NestJS, *Lifecycle events* (accessed 2026-12-07):
https://docs.nestjs.com/fundamentals/lifecycle-events
Kubernetes, *Pod lifecycle* (accessed 2026-12-07):
https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
```

Do not cite a search snippet, a blog summary or an unverified mirror as the primary source. If a page has no update date, state the access date.

## Sources

- NestJS, *Deployment* (accessed 2026-12-07): https://docs.nestjs.com/deployment
- NestJS, *First steps* (accessed 2026-12-07): https://docs.nestjs.com/first-steps
- NestJS, *HTTP adapters* (accessed 2026-12-07): https://docs.nestjs.com/http/performance
- NestJS, *Configuration* (accessed 2026-12-07): https://docs.nestjs.com/techniques/configuration
- NestJS, *Logger* (accessed 2026-12-07): https://docs.nestjs.com/techniques/logger
- NestJS, *Lifecycle events* (accessed 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- NestJS, *Health checks* (accessed 2026-12-07): https://docs.nestjs.com/recipes/terminus
- NestJS, *Raw body* (accessed 2026-12-07): https://docs.nestjs.com/faq/raw-body
- NestJS, *Prisma* (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- Kubernetes, *Pod lifecycle* (accessed 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Configure probes* (accessed 2026-12-07): https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- Docker, *Multi-stage builds* (accessed 2026-12-07): https://docs.docker.com/build/building/multi-stage/
- Docker, *Build secrets* (accessed 2026-12-07): https://docs.docker.com/build/building/secrets/
- Node.js, *Process signal events* (accessed 2026-12-07): https://nodejs.org/api/process.html#signal-events
- OpenTelemetry, *Node.js* (accessed 2026-12-07): https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
