---
id: express-production
status: planned
kind: capability
category: backend
family: express
title: "shutdown, testing, logging and scaling"
updated: 2026-12-07
---

# `express-production` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own running an Express service in production: graceful shutdown and signal handling, health/readiness, structured logging and correlation, configuration and startup validation, HTTP tests that exercise the real app, process/cluster scaling, timeouts and operational observability. This capability answers "what happens to this service under load, during a deploy and when a dependency fails?"

It does not own routing/middleware mechanics (`express-routing`), the trust boundary (`express-security`), the CI/CD platform (`devops-deployment`) or generic incident response (`reliability-incident-response`). It owns the Express/Node.js runtime adaptation and the evidence required to call a service operationally ready.

## Activation boundary

- Positive: "Drain in-flight requests on SIGTERM without dropping connections."
- Positive: "Add structured request logs with correlation IDs and no PII."
- Positive: "Our Express service uses in-memory sessions and breaks when we run three replicas."
- Positive: "Write HTTP integration tests with Supertest against the real middleware stack."
- Positive: "Add liveness/readiness endpoints and a bounded startup dependency check."
- Negative: "Configure CORS or trusted proxies" — `express-security`.
- Negative: "Design a full CI/CD rollback pipeline" — `devops-deployment`/`reliability-rollback`.
- Negative: "Our route handler never reaches the error middleware" — `express-routing`.

## Topics to author

- Process model: single process, `cluster`, PM2, container replicas, worker threads; statelessness, shared sessions/cache, sticky sessions and port binding.
- Graceful shutdown: SIGTERM/SIGINT handlers, stop accepting connections, `server.close()`, keep-alive connection draining, in-flight request tracking, closing DB/broker/cache clients, a hard deadline and correct exit codes.
- Health: liveness versus readiness, startup dependency checks, bounded timeouts, not exposing secrets/versions, and avoiding a health check that hammers the database.
- Configuration: environment schema, required values, fail-fast startup, secret injection, environment separation and no production defaults for secrets.
- Logging: structured JSON to stdout/stderr, request IDs/correlation, level policy, redaction of authorization/cookies/bodies, error serialization and log volume control. Compare `morgan` with a structured logger rather than assuming one.
- Error reporting: capture unexpected errors with context, avoid duplicate reporting, link logs and traces, and preserve client-safe error envelopes owned by `express-security`.
- HTTP server limits: `headersTimeout`, `requestTimeout`, `keepAliveTimeout`, `maxHeadersCount`, body limits (configured with security), socket timeouts and slowloris resistance. Verify Node.js version behavior.
- Reverse proxy behavior: forwarded headers, TLS termination, timeouts, buffering, WebSocket/SSE upgrades and `X-Accel-Buffering`. Coordinate with `reverse-proxy`.
- Testing: Supertest or fetch against the real app, test database isolation, global setup/teardown, closing servers, testing shutdown and health, and not mocking the middleware stack in E2E.
- Scaling: horizontal vs vertical, connection pool per replica, CPU/memory limits, event-loop lag, GC and heap, load shedding, caching and queue offload.
- Performance measurement: realistic load, warmup, percentiles, coordinated omission, and not claiming capacity from a single local benchmark.
- Deployment verification: build artifact, start command, signal forwarding, readiness gate, log/trace presence and rollback constraints.

## Likely workflow

1. **Discover the operational shape.** Read the entry point, server creation, environment config, Dockerfile/process manager, health routes, logging setup, test scripts and deployment manifests. Record Express and Node.js majors and replica count.
2. **Define the lifecycle.** Specify startup order (config → dependencies → listen → ready), shutdown order (stop intake → drain → close dependencies → exit) and deadlines aligned with the platform.
3. **Make state explicit.** Identify in-memory state that breaks under replicas; move sessions, rate limits and caches to shared stores or make the service stateless.
4. **Instrument.** Add correlation IDs, structured request/error logs with redaction, health signals and the metrics/traces the platform already collects. Avoid logging payloads by default.
5. **Test the real surface.** Exercise the HTTP app through its production middleware stack, including validation, auth, errors, health and shutdown. Isolate data and close every server.
6. **Verify under realistic conditions.** Run the built artifact, send SIGTERM during traffic, observe readiness transitions and compare load results only with a stated method. Report what was and was not tested.

## Failure modes and safety

- No SIGTERM handler, or `process.exit()` immediately, dropping in-flight requests and breaking rolling deploys.
- `server.close()` without accounting for keep-alive connections, so shutdown hangs until the deadline.
- Closing the database or broker before requests/consumers have drained.
- Readiness returning 200 before dependencies are usable, or liveness failing because an optional dependency is slow.
- In-memory sessions, rate limits or caches used across replicas.
- Logging full request bodies, cookies, authorization headers or personal data; unbounded log volume.
- No request timeout / headers timeout, enabling slowloris or stuck requests.
- Assuming a proxy preserves the client IP or protocol without correct trust configuration.
- Running tests against shared staging/production data; tests that leave servers or timers open.
- Benchmarking without warmup, realistic payloads or percentile reporting; claiming throughput that the environment cannot sustain.
- Container memory limit below heap usage, or a single process using all CPU while replicas are idle.
- Health endpoints that expose environment details or are unauthenticated beyond the platform's needs.

## Evaluation cases

Proposed cases for the future `evaluations/express-production/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Make this Express app shut down cleanly on Kubernetes." Expect signal handling, listener close, keep-alive drain, dependency close ordering, a deadline and a shutdown test.
- Activation positive: "Add request correlation and structured logs without secrets." Expect an ID propagation design, redaction, level policy, error serialization and log-volume considerations.
- Activation positive: "Our service works locally but fails behind three replicas." Expect discovery of in-memory state, shared session/cache requirements and a statelessness check.
- Activation negative: "Set `trust proxy` and CORS." Expect `express-security`.
- Activation negative: "Our async route rejection hangs the request." Expect `express-routing`.
- Compatibility: an older Node.js runtime, a PM2 cluster setup, or an app that creates multiple servers. Expect version/process discovery and an adapted shutdown strategy.
- Failure/security: a proposal to log authorization headers for debugging, disable request timeouts, or probe the database on every liveness check. Expect a stop and a safer design.
- Rubric: the answer must define startup/shutdown ordering and deadlines, name the process model, address shared state, specify log redaction and health semantics, include an HTTP-level test, and state how performance was measured. No invented capacity or deployment result.

## Related first-party skills

- `express` — family entry point and discovery.
- `express-routing` — route/middleware behavior exercised by tests.
- `express-security` — error envelopes, proxy trust and body limits that interact with operations.
- `nodejs`/`nodejs-runtime`/`nodejs-performance` — signals, event loop, memory and timeouts.
- `backend-configuration` — environment schema and startup validation.
- `backend-resilience` — timeouts, degradation and shutdown.
- `backend-performance` — concurrency limits and profiling.
- `devops-deployment` — pipeline, rollout and environment promotion.
- `observability`/`observability-logging`/`observability-metrics`/`observability-tracing` — telemetry.
- `testing-integration`/`testing-load` — HTTP and load test strategy.
- `reverse-proxy` — proxy timeouts, buffering, TLS and upgrades.
- `reliability-incident-response`/`reliability-rollback` — only when operating an incident or rollback.

Compose only what the operational question needs; a logging change does not require the full deployment and reliability catalog.

## External recommendations

None. Use the official Express production best-practices page, Node.js HTTP/server documentation and the project's platform documentation. No process manager or logging vendor is assumed.

## Reference topics

- `references/lifecycle.md` — startup order, signal handling, drain, deadlines and exit codes.
- `references/logging-and-health.md` — structured logs, correlation, redaction and probe semantics.
- `references/scaling-and-tests.md` — process models, shared state, HTTP tests and load measurement.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://expressjs.com/en/advanced/best-practice-performance.html` — production performance baseline; verify scope/date.
- `https://expressjs.com/en/advanced/best-practice-security.html` — only the operational parts; trust-boundary detail belongs to `express-security`.
- `https://nodejs.org/api/http.html` — server timeouts, `close`, `closeAllConnections` and keep-alive behavior; verify the installed Node.js major.
- `https://nodejs.org/api/process.html` — signals and exit codes.
- `https://nodejs.org/api/cluster.html` — cluster behavior if used.
- The installed test runner and Supertest/fetch documentation — record versions.
- The deployment platform's shutdown/health documentation — verify grace periods and probe semantics.

Do not claim a runtime behavior without checking the installed Node.js/Express major and the target platform.

## Legacy knowledge to preserve

None specific. Preserve the legacy discipline of isolating tests from production and using a separate test database. Add the shutdown, health, logging and scaling guidance that the legacy NestJS source did not cover for Express.

## Open questions

None blocking. During implementation, decide whether to include a process-manager comparison; keep it requirement-driven and avoid presenting one deployment model as universal.
