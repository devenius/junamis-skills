---
id: nestjs-deployment
status: planned
kind: capability
category: backend
family: nestjs
title: "adapters, health, logging, container builds and configuration"
updated: 2026-12-07
---

# `nestjs-deployment` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own running a NestJS application in a real environment: HTTP adapter selection and bootstrap, configuration and secret boundaries, structured logging, health/readiness, graceful shutdown, container build, process model, TLS/proxy behavior and release-time migration coordination. This capability answers "what exactly starts, what does it expose, and how does it stop safely?"

It does not own generic deployment pipelines (`devops-deployment`), container security policy (`security-supply-chain`), incident response (`reliability-incident-response`) or the application's business behavior. It owns the NestJS-specific runtime adaptation and the evidence needed to prove a release is healthy.

## Activation boundary

- Positive: "Containerize this NestJS app for Kubernetes with correct readiness, liveness and shutdown."
- Positive: "Our app returns 200 on `/health` even when the database is down."
- Positive: "Switch this NestJS service from the Express adapter to Fastify; what changes?"
- Positive: "Environment variables are read with `process.env` throughout the code and missing values fail at runtime."
- Positive: "Migrations run in every pod at startup and sometimes deadlock."
- Negative: "Design the CI/CD pipeline and rollback strategy" — `devops-deployment`/`reliability-rollback`.
- Negative: "Our queue workers duplicate jobs" — `nestjs-workers`.
- Negative: "Harden the container image and dependency supply chain" — `security-supply-chain`.

## Topics to author

- Bootstrap discovery: `main.ts`, `NestFactory.create`, adapter (`@nestjs/platform-express`/`@nestjs/platform-fastify`), global prefix, versioning, body parser settings, CORS, compression, trust proxy, shutdown hooks and standalone application mode.
- Adapter differences: request/reply types, Fastify plugin registration, raw body handling, multipart, cookies, error serialization and test parity. Record the installed adapter rather than assuming Express.
- Configuration: `ConfigModule`, namespaced config, schema validation (Joi/Zod/custom), fail-fast on missing values, environment separation, secret injection and avoiding build-time secrets in client bundles.
- Logging: Nest `Logger` versus Pino/Winston, JSON output, request/correlation IDs, log levels, redaction, stdout/stderr for containers, and not logging bodies, tokens or personal data.
- Health: liveness versus readiness, dependency checks (database, broker, cache), timeouts, not leaking versions/secrets, and the distinction between "process is up" and "can serve traffic".
- Graceful shutdown: `enableShutdownHooks()`, signal handling, HTTP server close with keep-alive, in-flight request draining, worker/consumer shutdown order and forced-exit deadline.
- Process model: single process versus cluster/PM2 versus multiple container replicas; statelessness; sticky sessions when required; file uploads and local disk.
- Containers: multi-stage build, production dependencies, non-root user, read-only filesystem, correct `NODE_ENV`, exposed port, signal forwarding, image size and reproducible installs.
- Reverse proxy and TLS: trusted proxy hops, forwarded headers, secure cookies, HSTS, timeouts, request size limits and WebSocket upgrade behavior.
- Release coordination: migrations as a separate job, backward-compatible rollout, readiness gating, canary/rolling strategy and rollback constraints.
- Observability: metrics endpoint or push, OpenTelemetry traces, error reporting, version/commit metadata, and startup/shutdown events.

## Likely workflow

1. **Discover the runtime contract.** Read `main.ts`, module configuration, adapter, environment schema, Dockerfile, process manager and deployment manifests. Record the Nest major, Node major, adapter, port, health paths, shutdown timeout and migration mechanism.
2. **Validate configuration at startup.** Define the required environment, types and defaults; fail before opening the port if a required value is missing or invalid. Keep secrets out of logs and images.
3. **Separate liveness, readiness and dependency checks.** Make readiness reflect the ability to serve traffic within a bounded timeout. Do not let a slow optional dependency flap the whole deployment.
4. **Implement shutdown.** Stop accepting new work, drain HTTP keep-alive and background consumers, close database/broker clients, then exit. Align the deadline with the orchestrator's termination grace period.
5. **Build and run.** Use a deterministic multi-stage image, non-root user, production dependencies and correct signal handling. Document how migrations run before the new version receives traffic.
6. **Verify.** Start the built artifact, exercise readiness before and after dependencies are available, send SIGTERM during a request, inspect logs/metrics, and run the project's health/E2E checks. State what was tested locally versus in the target platform.

## Failure modes and safety

- Health endpoint returns 200 for liveness and readiness alike, so traffic reaches an instance that cannot query the database.
- `enableShutdownHooks()` missing, or the process exits before in-flight requests and workers drain; rolling deploys drop traffic or jobs.
- Database migrations run concurrently in every replica, deadlock, or run after the new code starts.
- Configuration read ad hoc from `process.env` with no validation; a missing secret becomes `undefined` and fails only on first request.
- Secrets baked into the image or exposed through build args, logs, health payloads or error responses.
- Assuming Express when the app uses Fastify (or vice versa) for body parsing, cookies, multipart or reply APIs.
- Container runs as root, includes dev dependencies, or does not forward SIGTERM.
- `trust proxy` misconfigured, producing wrong client IPs, insecure cookies or bypassed rate limits.
- Memory limits below actual usage; no GC/heap visibility; unbounded upload or response buffers.
- Health checks hitting an external dependency on every probe and causing load or cascading failure.
- Logging full request bodies, authorization headers or personal data to stdout.
- A "successful" deploy claim based on a local `start` rather than the built artifact and platform behavior.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-deployment/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Make this NestJS service production-ready on Kubernetes." Expect adapter/runtime discovery, validated config, structured logs, split liveness/readiness, graceful shutdown, non-root image and a migration job, with verification steps.
- Activation positive: "Our readiness probe passes before the database connection is usable." Expect a bounded dependency check, startup state, probe timeouts and a test that simulates an unavailable dependency.
- Activation positive: "Migrate from Express to Fastify adapter." Expect a compatibility inventory: body parsing, cookies, multipart, error handling, Swagger, tests and any raw request assumptions.
- Activation negative: "Design blue/green deployment and rollback for all services" — `devops-deployment`/`reliability-rollback`.
- Activation negative: "Jobs are processed twice after a deploy" — `nestjs-workers`, with shutdown as one contributing factor.
- Compatibility: a NestJS app using standalone application mode, an older adapter, or a platform that does not send SIGTERM. Expect version/platform discovery and an explicit shutdown strategy.
- Failure/security: a proposal to expose `/health` with database credentials, run the container as root, or skip config validation because "the platform sets it". Expect a stop and a safe alternative.
- Rubric: the answer must name the adapter and process model, define config validation, log redaction, liveness/readiness semantics, shutdown ordering and deadline, image/runtime hardening, migration ordering, and a concrete verification. No claim that a deployment succeeded unless observed.

## Related first-party skills

- `nestjs` — family entry point and discovery.
- `nestjs-architecture` — lifecycle hooks and module-level resource ownership.
- `nestjs-security` — CORS/proxy/cookie/header configuration and error leakage.
- `nestjs-persistence` — connection pooling, migration mechanics and startup dependencies.
- `nestjs-workers` — consumer shutdown, drain and multi-replica scheduling.
- `nestjs-testing` — bootstrap parity and health/E2E checks.
- `devops-deployment` — pipeline, environment promotion and release verification.
- `nodejs`/`nodejs-runtime` — process signals, event loop, memory and container behavior.
- `backend-configuration` — environment schema and secret boundaries.
- `backend-resilience` — timeouts, readiness and graceful degradation.
- `observability`/`observability-logging`/`observability-metrics`/`observability-tracing` — telemetry.
- `security-secrets` — secret injection and rotation.
- `security-supply-chain` — image and dependency hardening.
- `reverse-proxy` — trusted proxies, TLS, timeouts and WebSocket upgrades.

Compose only what the deployment shape requires. A local container check does not need the full observability stack.

## External recommendations

None. Use the official NestJS deployment, configuration, logging, health-check and lifecycle documentation plus the platform's own documentation. The optional `nestjs-community` family recommendation is not a deployment authority.

## Reference topics

- `references/runtime-contract.md` — adapter, bootstrap, config and process-model discovery.
- `references/health-and-shutdown.md` — probe semantics, drain ordering and deadlines.
- `references/containers-and-release.md` — image hardening, migrations and rollout.
- `references/security-and-observability.md` — proxy trust, secrets, logs, metrics and traces.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/first-steps` — bootstrap and adapter defaults.
- `https://docs.nestjs.com/techniques/configuration` — `ConfigModule` and schema validation.
- `https://docs.nestjs.com/techniques/logger` — Nest logger integration.
- `https://docs.nestjs.com/recipes/terminus` — health checks; verify package compatibility and installed version.
- `https://docs.nestjs.com/fundamentals/lifecycle-events` — shutdown hooks and signal handling.
- `https://docs.nestjs.com/faq/raw-body` and adapter-specific documentation — raw body and platform differences.
- `https://docs.nestjs.com/recipes/prisma` or the installed data-layer documentation — migration deployment, when applicable.
- `https://github.com/nestjs/nest` — release notes for adapters and runtime behavior.

Verify all versions and platform assumptions at authoring time. Do not claim that a probe, signal or adapter feature works without checking the running artifact.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0) has no deployment section. Preserve its rule against using production data or credentials in tests and its insistence on consistent error handling. Add validated configuration, probe semantics, graceful shutdown, container hardening and release coordination, which the legacy omitted.

## Open questions

None blocking. During implementation, decide whether adapter migration deserves its own reference or a subsection; keep it tied to the installed adapter and avoid presenting one adapter as universally better.
