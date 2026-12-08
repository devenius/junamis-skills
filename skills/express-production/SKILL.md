---
name: express-production
description: "Run an Express service in production: configuration and fail-fast startup, graceful shutdown and signal handling, liveness/readiness, structured logging with correlation and redaction, HTTP server timeouts, process/cluster and container scaling, shared-state discovery, HTTP integration tests, load measurement and rollback constraints. Use when draining on SIGTERM, adding logs or probes, fixing multi-replica breakage, or proving a service is operationally ready. Does not own routing mechanics, the trust boundary, CI/CD, or incident response."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: express
  category: backend
  kind: capability
---

# Express in production

An Express app that answers requests locally is not an operational service. Production readiness is about lifecycle: what happens on deploy, under load, when a dependency is slow, and when the process is told to stop. Express adds little here on its own; the behavior comes from the Node HTTP server, the process model and the platform, and this skill owns the Express/Node adaptation and the evidence required to claim readiness.

## Purpose and activation

Activate when the task is:

- "drain in-flight requests on SIGTERM without dropping connections";
- "add structured request logs with correlation IDs and no PII";
- "our service uses in-memory sessions and breaks with three replicas";
- "write HTTP integration tests with Supertest against the real middleware stack";
- "add liveness/readiness endpoints and a bounded startup dependency check";
- timeouts, cluster/PM2/container model, configuration validation, or load measurement.

Outcome: a documented startup and shutdown order with deadlines, explicit shared state, redacted telemetry, health semantics, and tests that exercise the real app. Claims about capacity require a stated measurement method.

## When not to use

- CORS, proxy trust, auth or body limits: use `express-security`.
- Middleware order, router structure or async-error mechanics: use `express-routing`.
- CI/CD pipelines, rollout strategy or infrastructure provisioning: use `devops-deployment`.
- Active incident or rollback execution: use `reliability-incident-response` or `reliability-rollback`.
- Event-loop, memory or worker-thread internals: use `nodejs-runtime` or `nodejs-performance`.
- Reverse-proxy timeouts, buffering or TLS: use `reverse-proxy`.

## Project discovery

| Area | Evidence |
|---|---|
| Express/Node majors | Lockfile and `node --version`. 5.3.0/4.22.3 are the Express lines; Node 26.14.0 is Active LTS at authoring, 24/22 are Maintenance. |
| Entry point | `app.js` vs `server.js` split, `app.listen` call, server options, port binding, multiple servers. |
| Process model | Single process, `cluster`, PM2, container replicas, worker threads; `instances`/replicas; sticky sessions. |
| Signals | `SIGTERM`/`SIGINT` handlers, drain logic, deadlines, exit codes, whether the platform forwards signals. |
| Health | Liveness/readiness/startup routes, dependency checks, timeouts, what they expose. |
| Config | Environment schema, required values, fail-fast, secret injection, environment separation. |
| Logging | Logger, destination, level, request IDs, redaction, error serialization, volume. |
| State | Sessions, rate limits, caches, uploads, websockets; shared store vs process memory. |
| Server limits | `headersTimeout`, `requestTimeout`, `keepAliveTimeout`, `maxHeadersCount`, socket timeouts. |
| Tests | Runner, HTTP client, DB isolation, server teardown, shutdown/health tests. |
| Deployment | Dockerfile, command, `--init`/signal forwarding, probes, grace period, rollback constraints. |

Read-only discovery:

```bash
node --version
npm ls express --depth=0
rg -n "app\.listen|createServer|server\.(close|closeAllConnections|closeIdleConnections)|headersTimeout|requestTimeout|keepAliveTimeout" src/
rg -n "SIGTERM|SIGINT|process\.exit|beforeExit|uncaughtException|unhandledRejection" src/
rg -n "health|ready|live|/livez|/readyz" src/ Dockerfile *.yml 2>/dev/null
rg -n "pino|winston|morgan|logger|req\.id|correlation" src/
```

## Workflow

1. **Discover the operational shape.** Read the entry point, server creation, config, Dockerfile/process manager, health routes, logging and tests. Record Express and Node majors and replica count.
2. **Define the lifecycle.** Specify startup order (config → dependencies → listen → ready) and shutdown order (stop intake → drain → close dependencies → exit), with deadlines aligned to the platform's grace period.
3. **Make state explicit.** Identify in-memory state that breaks under replicas and move sessions, rate limits and caches to shared stores or make the service stateless.
4. **Instrument.** Add correlation IDs, structured request/error logs with redaction, health signals, and the metrics/traces the platform already collects. Do not log payloads by default.
5. **Test the real surface.** Exercise the HTTP app through its production middleware stack, including validation, auth, errors, health and shutdown. Isolate data and close every server.
6. **Verify under realistic conditions.** Run the built artifact, send `SIGTERM` during traffic, observe readiness transitions, and compare load results only with a stated method. Report what was and was not tested.

## Correctness, security and operations

**Lifecycle.** `server.close()` stops accepting new connections and waits for existing ones, but keep-alive sockets can hold it open; set `keepAliveTimeout` and either call `server.closeIdleConnections()` or track sockets, then enforce a hard deadline. Close database, broker and cache clients after requests drain, not before. Exit non-zero on startup failure and zero on a clean drain.

**Health.** Liveness answers "is the process wedged" and must not depend on a slow optional dependency. Readiness answers "can it serve traffic now" and may check required dependencies with a short timeout. Never hammer the database on every liveness probe, and do not expose versions, environment or secrets.

**Configuration.** Validate the environment at startup and fail fast with a clear message. Required secrets have no production defaults. Distinguish missing configuration from an unreachable dependency.

**Logging.** Emit structured JSON to stdout/stderr, one event per line, with a request/correlation ID propagated into errors and downstream calls. Redact `authorization`, `cookie`, `set-cookie` and sensitive body fields. Control volume: sampling, level policy and no per-byte logging. `console.log` to a terminal is synchronous and unsuitable for high-volume production logging.

**Timeouts and limits.** Node's HTTP server has finite timeouts for headers and keep-alive; set `requestTimeout` and socket timeouts for your traffic, and combine them with body limits from `express-security` to resist slowloris and stuck requests.

**Scaling.** Horizontal replicas require statelessness or shared stores. Each replica has its own connection pool, so size pools against the database's limit. Watch event-loop lag, heap and GC. Offload CPU-bound work to workers or separate services. Use load shedding rather than unbounded queues.

**Testing.** Test through the real app with the real middleware, against an isolated database, with global setup/teardown that closes servers and timers. Mocking the stack in an end-to-end test hides the bugs you are trying to catch.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| No signal handler | Requests dropped on deploy | Handle `SIGTERM`; drain with a deadline |
| Immediate `process.exit()` | In-flight work lost | Stop intake, drain, then exit |
| `server.close()` hangs | Keep-alive sockets | `closeIdleConnections`, track sockets, deadline |
| Dependencies closed early | Errors during drain | Close after in-flight work finishes |
| Readiness before deps | 200 while unusable | Gate readiness on startup checks |
| Liveness checks the DB | Restart loop under DB slowness | Keep liveness local; move checks to readiness |
| In-memory state | Sessions/limits lost per replica | Shared store or stateless |
| Sensitive logging | Authorization/cookies/PII in logs | Redaction and tests |
| No timeouts | Slowloris or stuck requests | Set server and socket timeouts |
| Proxy IP assumption | Wrong client identity | Correct `trust proxy` via `express-security` |
| Shared staging DB in tests | Data loss, flaky tests | Isolated test database |
| Open handles after tests | Runner never exits | Close servers/timers in teardown |
| Capacity claim from one run | Misleading throughput | Warmup, realistic payloads, percentiles |

When the platform's signal forwarding or grace period is unknown, say so and design the deadline as a parameter rather than assuming.

## Verification and completion criteria

- Shutdown test: send a request, send `SIGTERM`, assert the in-flight request completes, readiness flips to failing, and the process exits within the deadline.
- Health test: readiness fails before dependencies are ready and passes after; liveness stays up when an optional dependency is slow.
- Log assertion: a request with an `Authorization` header produces no token in the output and does carry a correlation ID.
- HTTP suite through the real app, including a denial case and an unexpected error case.
- Multi-replica check when state changed: the same session/rate-limit state is visible from two instances.
- Load measurement, when claimed: command, environment, payload, warmup, duration and percentiles recorded.
- Container check: signal reaches the app (`--init` or correct `CMD`), and the probe paths match the routes.

Complete when:

- startup and shutdown order and deadlines are written down;
- the process model and replica count are named;
- shared state is addressed;
- log redaction and health semantics are specified;
- an HTTP-level test proves the lifecycle change;
- performance claims state their method or are marked unverified.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-routing` — route/middleware behavior exercised by tests.
- `express-security` — error envelopes, proxy trust and body limits that interact with operations.
- `nodejs`, `nodejs-runtime`, `nodejs-performance` — signals, event loop, memory and timeouts.
- `backend-configuration` — environment schema and startup validation.
- `backend-resilience` — timeouts, degradation and shutdown.
- `backend-performance` — concurrency limits and profiling.
- `devops-deployment` — pipeline, rollout and environment promotion.
- `observability`, `observability-logging`, `observability-metrics`, `observability-tracing` — telemetry.
- `testing-integration`, `testing-load` — HTTP and load test strategy.
- `reverse-proxy` — proxy timeouts, buffering, TLS and upgrades.
- `reliability-incident-response`, `reliability-rollback` — only during an incident or rollback.

## External recommendations

None. `catalog/external-skills.yaml` records no verified recommendation for this capability. Use the official Express production best-practices page, the Node.js HTTP/process/cluster documentation and the platform's own shutdown and probe documentation. No process manager or logging vendor is assumed.

## Sources

- Express, *Performance best practices* (compression, sync functions, logging, `NODE_ENV`, clusters, reverse proxy, worker threads) (accessed 2026-12-08): https://expressjs.com/en/advanced/best-practice-performance.html
- Express, *Health checks and graceful shutdown* (`SIGTERM`, `server.close`, liveness vs readiness) (accessed 2026-12-08): https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html
- Express, *Security best practices* (operational parts: `NODE_ENV`, sessions, dependencies) (accessed 2026-12-08): https://expressjs.com/en/advanced/best-practice-security.html
- Express 5, *Error handling* (default handler and `headersSent`) (accessed 2026-12-08): https://expressjs.com/en/guide/error-handling.html
- Express release v5.3.0, published 2026-10-09 (accessed 2026-12-08): https://github.com/expressjs/express/releases/tag/v5.3.0
- Node.js Release Working Group schedule (26.x Active LTS, 24.x/22.x Maintenance LTS) (accessed 2026-12-08): https://github.com/nodejs/Release
- Node.js releases overview (accessed 2026-12-08): https://nodejs.org/en/about/previous-releases

Version note: server timeout defaults and `closeIdleConnections`/`closeAllConnections` availability depend on the Node.js major. Verify against the installed runtime before relying on them.

## Reference map

| File | Load when |
|---|---|
| [Lifecycle](references/lifecycle.md) | Defining startup order, signal handling, drain and exit codes. |
| [Logging and health](references/logging-and-health.md) | Designing structured logs, correlation, redaction and probes. |
| [Scaling and tests](references/scaling-and-tests.md) | Choosing a process model, shared state, HTTP tests and load measurement. |
| [Failure modes](references/failure-modes.md) | Diagnosing a deploy, shutdown, replica or logging symptom. |
| [Sources and version notes](references/sources.md) | Checking a Node/Express-gated claim or recording coverage. |
