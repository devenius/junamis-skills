# Operations sources

## When to load this reference

Load when checking the exact Fastify shutdown, logging, limit or plugin behavior behind a recommendation, recording operational evidence, or distinguishing a documented default from a value observed in one deployment.

## Source register

| Source | Supports in this skill | Version or date | Checked |
|---|---|---|---|
| [Fastify: Logging](https://fastify.dev/docs/latest/Reference/Logging/) | Pino defaults, request IDs, serializers, redaction, pretty transport | v5.12.8 docs | 2026-12-08 |
| [Fastify: Factory](https://fastify.dev/docs/latest/Reference/Server/) | `close`, `ready`, timeouts, `trustProxy`, `bodyLimit`, `pluginTimeout`, `return503OnClosing` | v5.12.8 docs | 2026-12-08 |
| [Fastify: Hooks](https://fastify.dev/docs/latest/Reference/Hooks/) | `onReady`, `preClose`, `onClose`, `onTimeout`, `onRequestAbort` | v5.12.8 docs | 2026-12-08 |
| [Fastify: Routes](https://fastify.dev/docs/latest/Reference/Routes/) | Per-route log level, `bodyLimit`, `handlerTimeout` | v5.12.8 docs | 2026-12-08 |
| [Fastify: Benchmarking](https://fastify.dev/docs/latest/Guides/Benchmarking/) | Benchmark method and tooling context | v5.12.8 docs | 2026-12-08 |
| [Pino: Redaction](https://getpino.io/#/docs/redaction) | Path-based redaction behavior | Current docs | 2026-12-08 |
| [Pino: API](https://getpino.io/#/docs/api) | Serializers, levels, transports | Current docs | 2026-12-08 |
| [Node.js: HTTP](https://nodejs.org/api/http.html) | `server.timeout`, `keepAliveTimeout`, `requestTimeout`, connection handling | Installed runtime docs | 2026-12-08 |
| [Node.js: Process](https://nodejs.org/api/process.html) | `SIGTERM`, `SIGINT`, exit codes, `process.once` | Installed runtime docs | 2026-12-08 |
| [`@fastify/helmet`](https://github.com/fastify/fastify-helmet) | Header defaults and Fastify compatibility | Installed major | 2026-12-08 |
| [`@fastify/cors`](https://github.com/fastify/fastify-cors) | Origin, credentials and preflight options | Installed major | 2026-12-08 |
| [`@fastify/rate-limit`](https://github.com/fastify/fastify-rate-limit) | Store, key and limit configuration | Installed major | 2026-12-08 |
| [Autocannon](https://github.com/mcollina/autocannon) | Load generator behavior used in examples | Installed version | 2026-12-08 |

## Version statements used in this skill

- **Fastify 5.12.8 is the orientation point.** The installed Fastify major and the installed plugin majors decide behavior. Fastify 6 was pre-release and changes content-type and validation behavior; do not infer v6 behavior from this skill.
- **Logging is disabled by default and cannot be enabled at runtime.** When enabled, Fastify uses Pino with `info` as the default level. `pino-pretty` is a separate development dependency.
- **`requestIdHeader` is `false` by default.** Enabling it accepts a caller-supplied ID without validation. Use `genReqId` or validate the header before trusting it.
- **`bodyLimit` defaults to 1 MiB; `pluginTimeout` defaults to 10 s; `connectionTimeout` and `requestTimeout` default to `0`; `keepAliveTimeout` defaults to 72 s.** These are Fastify 5 documented defaults; the deployment proxy may impose different effective limits.
- **`trustProxy` defaults to `false`.** Numeric hop-count trust is disabled in Fastify 5 because it cannot validate the immediate peer; use an IP/CIDR value, an array or a validating function.
- **`fastify.close()` marks the server closing, runs `preClose`, drains connections, stops listening, waits for in-flight requests, then runs `onClose`.** `return503OnClosing` defaults to `true`; `forceCloseConnections` defaults to `"idle"` when the HTTP server supports it.
- **Child-plugin `onClose` hooks execute before parent hooks.** This makes plugin-owned pools close before root-level cleanup, but only if the plugin registered the hook in its own scope.
- **`handlerTimeout` is cooperative.** It sends a 503 and aborts `request.signal`; asynchronous handler work can continue unless it observes the signal.
- **WebSocket and SSE connections are not tracked by the HTTP server.** They must be closed explicitly, typically in `preClose`.
- **Security plugin versions are tied to the Fastify major.** Check peer dependencies; a plugin that installs is not necessarily compatible.

## Evidence to record

| Claim | Evidence |
|---|---|
| Shutdown drains correctly | Signal sent under traffic, request outcomes, hook timestamps, exit code |
| Logs are redacted | Captured log line for a request carrying authorization and cookies |
| Readiness gates traffic | Probe result before `ready()`, after startup and during shutdown |
| Limits are enforced | Oversized body, slow body, rate-limited request, timeout response |
| Performance changed | Environment, configuration, workload, rounds, percentiles |
| Container forwards signals | The real entrypoint, not a local direct `node` invocation |
| Proxy trust is correct | Direct versus proxied client IP, protocol and rate-limit key |

## What this reference does not source

- Plugin scope and decorator visibility: `fastify-architecture`.
- Request/response schemas and serialization: `fastify-contracts`.
- Generic incident response, SLOs and rollback: `reliability`.
- Kubernetes manifests and cloud provisioning: `kubernetes`, `cloud`, `devops`.
- Application authorization and secret lifecycle: `security`, `authentication-authorization`, `security-secrets`.
- Frontend performance metrics: `frontend-performance`.

## Maintenance note

Re-check when Fastify changes major, when a security plugin changes its peer range, when the deployment platform changes its termination behavior, or when Node.js changes timeout or signal semantics. Update the installed versions and the check date; never update a behavior claim from memory.

## Sources

- Fastify, *Logging*, *Factory*, *Hooks*, *Routes* and *Benchmarking*, v5.12.8 docs, https://fastify.dev/docs/latest/ — accessed 2026-12-08.
- Pino, *Redaction* and *API*, https://getpino.io/ — accessed 2026-12-08.
- Node.js, *HTTP* and *Process*, https://nodejs.org/api/ — accessed 2026-12-08.
- Fastify security plugins, https://github.com/fastify — accessed 2026-12-08.
- Autocannon, https://github.com/mcollina/autocannon — accessed 2026-12-08.
