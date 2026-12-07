---
id: fastify-operations
status: planned
kind: capability
category: backend
family: fastify
title: "logging, graceful shutdown, security and benchmarks"
updated: 2026-12-07
---

# `fastify-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own running Fastify in production: Pino logging and redaction, request IDs and correlation, graceful shutdown and `onClose`, health/readiness, security plugin configuration, server limits and trust proxy, and credible benchmarks. This capability answers "what does the service expose, how does it stop, what does it log, and can its performance claims be trusted?"

It does not own encapsulation/hook structure (`fastify-architecture`), JSON Schema/serialization/OpenAPI (`fastify-contracts`) or general CI/CD/incident response. It owns Fastify-specific runtime and operational controls.

## Activation boundary

- Positive: "Configure Pino to log request IDs and redact authorization headers."
- Positive: "Our Fastify server hangs on SIGTERM because `close()` is not awaited."
- Positive: "Add `@fastify/helmet`, CORS, rate limiting and body limits safely."
- Positive: "Benchmark this route against another framework without misleading results."
- Positive: "Our health endpoint reports ready before the database plugin is ready."
- Negative: "A plugin decorator is not visible in another scope." — `fastify-architecture`.
- Negative: "The response serializer drops a field." — `fastify-contracts`.
- Negative: "Design the deployment pipeline and rollback." — `devops-deployment`.

## Topics to author

- Logging: Pino options, level, destination, serializers, `requestId`/`genReqId`, correlation propagation, child loggers, redaction paths, error serialization and avoiding body/cookie/header logging by default.
- Development versus production logging: pretty transport only in development; stdout JSON in containers; log sampling/volume; sensitive query parameters.
- Graceful shutdown: SIGTERM/SIGINT, stop accepting connections, `fastify.close()` awaiting `onClose`, keep-alive draining, plugin cleanup order, hard deadline and exit codes. Verify Node/Fastify semantics.
- Health: liveness versus readiness, plugin readiness (`ready()`), bounded dependency checks, not exposing secrets/version details and avoiding probe-induced load.
- Security plugins: helmet/CSP, CORS allowlist and credentials, CSRF for cookie auth, rate limiting with a shared store, body/upload limits, secure cookies, trusted proxy hops and request smuggling/timeouts. Coordinate with `express-security`-style generic guidance rather than duplicating it.
- Server limits: `bodyLimit`, `connectionTimeout`, `keepAliveTimeout`, `requestTimeout`, `maxRequestsPerSocket`, `pluginTimeout`, HTTP/2/TLS options and slow-client behavior.
- Reverse proxy/TLS: forwarded headers, trust proxy, secure cookies, HSTS, buffering and WebSocket upgrade. Coordinate with `reverse-proxy`.
- Observability: metrics, OpenTelemetry traces, error reporting, version/commit metadata, startup and shutdown events, queue/DB instrumentation through plugins.
- Benchmarking: realistic workload, warmup, connection reuse, payload sizes, percentiles, coordinated omission, identical hardware/runtime/config, multiple runs and reported variance. Framework comparisons must control routing, validation, serialization and logging.
- Testing: `inject` for route behavior, a real listening server for signals/timeouts/shutdown, probe tests and log-redaction assertions.
- Deployment: non-root container, signal forwarding, readiness gate, configuration validation and release verification.

## Likely workflow

1. **Discover the runtime contract.** Record Fastify/Node majors, logger config, plugin list, server options, health routes, signals, proxy topology, container and deployment platform.
2. **Define lifecycle and observability.** Specify startup order (config → plugins → ready → listen), shutdown order (stop intake → drain → close plugins/dependencies → exit), correlation fields and redaction rules.
3. **Harden the edge.** Configure only the controls the topology requires: trust proxy hops, body limits, CORS allowlist, security headers, rate-limit store and cookie attributes. State which layer owns each.
4. **Instrument.** Add structured logs with request IDs, error context and redaction; expose health/metrics/traces through the project's existing stack. Do not log payloads by default.
5. **Measure honestly.** Define the question, workload, environment and metric before benchmarking. Warm up, run multiple iterations and report distributions and configuration, not one best number.
6. **Verify.** Send SIGTERM during traffic, check readiness transitions, assert redaction, exercise a dependency failure and run the project's tests. Report exactly what was exercised.

## Failure modes and safety

- `fastify.close()` not awaited, or `onClose` hooks missing, so connections/resources leak and shutdown hangs.
- Closing database/broker clients before routes finish draining.
- Readiness before plugins are ready (`ready()` not awaited), or liveness coupled to a slow optional dependency.
- Pino configured with full request/response serializers, leaking authorization headers, cookies or personal data.
- Pretty logging/transport enabled in production, causing CPU overhead or broken stdout.
- CORS wildcard with credentials, `trustProxy: true` behind an untrusted hop, or rate limiting keyed on spoofable IPs.
- Body limit absent or set globally without considering the largest legitimate payload; multipart limits ignored.
- Security plugin majors incompatible with the installed Fastify major.
- Health endpoint exposing environment, versions, connection strings or internal topology.
- Benchmarks without warmup, with different logging/validation/serialization, on different hardware, or using mean instead of percentiles; claims of framework superiority from an uncontrolled test.
- Container not forwarding SIGTERM or using a shell that swallows it.
- Claims of production readiness without shutdown, probe and redaction evidence.

## Evaluation cases

Proposed cases for the future `evaluations/fastify-operations/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add structured logging with request IDs and redaction to this Fastify service." Expect Pino config, ID generation/propagation, redaction paths, safe error serialization and a log assertion.
- Activation positive: "Make this Fastify service drain cleanly on Kubernetes." Expect awaited `close()`, `onClose` ordering, keep-alive handling, a deadline and a signal test.
- Activation positive: "Benchmark our route against Express fairly." Expect a defined workload, identical environment/config, warmup, percentiles, multiple runs and explicit limitations.
- Activation negative: "A decorator is missing in a sibling plugin." Expect `fastify-architecture`.
- Activation negative: "The response schema strips a field." Expect `fastify-contracts`.
- Compatibility: a Fastify 4 service with security plugins on older majors, or a server behind multiple proxies. Expect version/topology discovery and plugin compatibility checks.
- Failure/security: a proposal to log full headers, set `trustProxy: true`, disable body limits, or publish an unauthenticated `/metrics` with secrets. Expect a stop and a scoped alternative.
- Rubric: the answer must name Fastify/Node/plugin versions, define log fields and redaction, shutdown ordering and deadline, health semantics, edge controls and a credible benchmark method. No unmeasured performance or reliability claim.

## Related first-party skills

- `fastify` — family entry point and discovery.
- `fastify-architecture` — plugin/hook lifecycle and `onClose` ownership.
- `fastify-contracts` — schemas and error shape that logging/health must respect.
- `nodejs`/`nodejs-runtime`/`nodejs-performance` — signals, timeouts, memory and event loop.
- `backend-configuration` — validated environment and secrets.
- `backend-resilience` — timeouts, degradation and shutdown.
- `observability`/`observability-logging`/`observability-metrics`/`observability-tracing` — telemetry.
- `security-web-security`/`security-secrets` — generic hardening and secret handling.
- `reverse-proxy` — trusted proxies, TLS, buffering and timeouts.
- `testing-integration`/`testing-load`/`performance` — test and measurement strategy.
- `devops-deployment` — pipeline, rollout and release verification.

Do not duplicate generic security or observability theory; own the Fastify configuration and evidence.

## External recommendations

None. Use the official Fastify logging, server, hooks and plugin documentation plus the installed security plugin docs. No benchmark tool or vendor is assumed.

## Reference topics

- `references/logging.md` — Pino fields, IDs, redaction, error serialization and volume.
- `references/shutdown-and-health.md` — close ordering, signals, deadlines and probes.
- `references/security-and-limits.md` — CORS, headers, CSRF, rate limiting, body and server limits.
- `references/benchmarking.md` — method, controls, percentiles and reporting.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://fastify.dev/docs/latest/Reference/Logging/` — Pino configuration, serializers and request IDs; verify version.
- `https://fastify.dev/docs/latest/Reference/Server/` — server options, `close`, `ready` and limits.
- `https://fastify.dev/docs/latest/Reference/Hooks/` — `onClose`, `onReady` and timeout hooks.
- `https://fastify.dev/docs/latest/Guides/Recommendations/` — operational recommendations; verify scope/date.
- `https://github.com/fastify/fastify` and the `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, `@fastify/csrf-protection` repositories — installed versions and compatibility.
- `https://nodejs.org/api/http.html` — timeout and keep-alive behavior for the installed Node.js.
- `https://github.com/fastify/benchmarks` — methodology context, not a result to copy.

Verify every version and benchmark claim at authoring time. Do not repeat repository numbers as this project's evidence.

## Legacy knowledge to preserve

None specific. Preserve the general rule against production data/credentials in tests and the need for consistent error handling. Add Fastify-specific shutdown, logging, security and measurement discipline.

## Open questions

None blocking. During implementation, decide whether to include a specific health-check dependency set; prefer a bounded, project-driven checklist over a universal readiness probe.
