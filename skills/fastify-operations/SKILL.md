---
name: fastify-operations
description: "Use when running Fastify in production: structured Pino logging and redaction, request IDs, metrics and tracing, liveness and readiness, graceful shutdown, security and server limits, clustering or containers, credible benchmarks, or diagnosing stalls, 503s and memory growth. Fastify 5 behavior is the orientation point; the installed major is verified first."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastify
  category: backend
  kind: capability
---

# Fastify operations

## Purpose and activation

Own the runtime behavior of a Fastify service: what it logs, what it exposes, how it stops, how it behaves under load, and how an operator can tell a healthy process from a ready one.

The deliverable is an operational contract: log fields and redaction rules, correlation IDs, health semantics, shutdown ordering with a deadline, edge controls, resource limits, a measurement method for any performance claim, and evidence from a real signal or failure exercise.

Fastify 5.12.8 is the version anchor (2026-11-02). Discover the installed Fastify, Node.js and plugin majors before relying on a default. Fastify 6 was pre-release and changes behavior; plugin majors track the framework major. Inspection is read-only: the user changes runtime configuration, container manifests and deployment settings and runs the signal, load and probe exercises.

## When not to use

- **Plugin structure, decorators or hook ownership.** Use `fastify-architecture`; this skill consumes the lifecycle it defines.
- **Request/response schemas, serialization or OpenAPI.** Use `fastify-contracts`; only the error/log interaction belongs here.
- **Generic incident command, rollback or SLO design.** Use `reliability` / `reliability-incident-response`; this skill supplies Fastify evidence.
- **Pipeline, rollout and release verification.** Use `devops` / `devops-deployment`; here the concern is the process contract.
- **Application security review, secrets or authorization.** Use `security` / `security-secrets`; here the concern is edge configuration.
- **Cluster provisioning or Kubernetes manifests.** Use `kubernetes` / `cloud`; this skill states what the process needs from them.
- **A live outage.** Stabilize and roll back first; return to hardening afterwards.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | `fastify` and `node` versions, package manager, TypeScript/JavaScript, process manager. |
| Logging | Logger enabled or disabled, level, destination, serializers, redaction paths, pretty transport, request logging. |
| Correlation | `requestIdHeader`, `genReqId`, proxy-provided trace headers, log label, downstream propagation. |
| Lifecycle | Signal handlers, `close()` await, `preClose`/`onClose` hooks, forced-connection setting, exit codes. |
| Health | Routes, probe configuration, readiness gate, dependency checks, caching, authentication. |
| Edge | Reverse proxy, TLS termination, trusted hops, CORS, security headers, rate limiting, body limits. |
| Server limits | `bodyLimit`, `connectionTimeout`, `keepAliveTimeout`, `requestTimeout`, `handlerTimeout`, `pluginTimeout`, HTTP version. |
| Telemetry | Metrics backend, tracing SDK, error reporting, version/commit metadata, dashboard ownership. |
| Deployment | Container base, PID 1, CPU/memory limits, replica count, autoscaling signal, termination grace period. |
| Performance | Existing benchmarks, workload shape, hardware, runtime flags, percentiles, regression gate. |

Read the actual entry point and deployment manifest. A `Dockerfile` that uses a shell wrapper can swallow `SIGTERM` even when the Node code handles it correctly.

## Workflow

1. **Write the lifecycle contract.** Startup: load and validate configuration, register plugins, await `ready()`, then listen. Shutdown: receive signal, stop intake, drain in-flight work, close resources, exit. Name the owner of each step.
2. **Define log fields before enabling them.** Choose a stable set: timestamp, level, `reqId`, method, route pattern, status, duration, error code. Add user or tenant identifiers only with a retention decision.
3. **Configure correlation and redaction.** Decide whether to trust an inbound request ID; if yes, validate its shape and length. Redact `authorization`, `cookie`, `set-cookie`, API keys and known personal fields at the logger, not at each call site.
4. **Keep development and production logging different.** Pretty output is a development convenience and a separate dependency; containers should write structured JSON to stdout and let the platform collect it.
5. **Separate liveness from readiness.** Liveness answers "is this process wedged?" Readiness answers "should traffic be routed here?" Readiness may check required dependencies with a short timeout and a cached result; liveness should not fail because a database is slow.
6. **Implement graceful shutdown.** On `SIGTERM`/`SIGINT`, stop accepting new work, allow in-flight requests to finish, close WebSockets/SSE explicitly in `preClose` when used, release pools in `onClose`, enforce a hard deadline, then exit non-zero only for a failed shutdown.
7. **Harden the edge deliberately.** Configure only the controls the topology requires: trusted proxy addresses, CORS allowlist, security headers, CSRF for cookie auth, rate-limit store and key, body and upload limits, request timeouts.
8. **Instrument and verify.** Expose metrics and traces through the project's existing stack; exercise a dependency failure, a signal under traffic, a redaction assertion and a probe transition. Report what was actually run.

### Shutdown sequence in Fastify 5

`fastify.close()` performs these steps in order: mark the server closing (new requests get `503` and `Connection: close` when `return503OnClosing` is true), run `preClose` hooks while in-flight requests continue, drain connections according to `forceCloseConnections` (default `"idle"` when supported), stop accepting TCP connections and wait for in-flight requests, then run `onClose` hooks. Child-plugin `onClose` hooks run before parent hooks, so a database plugin closes before a root-level hook.

Consequences:

- Await `close()`; do not call `process.exit()` immediately after sending the signal.
- `onClose` is the right place for pools, queues and clients because no new requests will arrive.
- WebSocket and SSE connections are not tracked by the HTTP server and can prevent `server.close()` from completing. Close them in `preClose`.
- `forceCloseConnections: true` destroys connections without checking whether requests completed. Use it only as a deadline mechanism, not as the normal path.
- A hard deadline shorter than the platform's grace period leaves no time for `onClose`; a deadline longer than it gets killed externally.

### Edge controls

| Control | Owns | Failure to avoid |
|---|---|---|
| Trusted proxy | Correct client IP and protocol | `trustProxy: true` behind an untrusted hop lets clients spoof `X-Forwarded-*` |
| CORS | Which browser origins may call | Wildcard origin with credentials is invalid and unsafe |
| Security headers | CSP, HSTS, frame and content-type protections | Copying a CSP that breaks the actual asset and API origins |
| CSRF | Cookie-authenticated state changes | Treating a JSON API with bearer tokens as if it needed cookie CSRF |
| Rate limit | Abuse and noisy-neighbor control | In-memory store across replicas; keying on a spoofable IP |
| Body limit | Payload size | Disabling limits to make one upload work |
| Timeouts | Slow clients and stuck handlers | A zero timeout exposed directly to the internet |

Fastify 5's `trustProxy` no longer supports hop-count-only numbers; use an IP/CIDR string, an array, or a validating function. Values derived from forwarding headers are untrusted input unless the proxy chain is known.

## Correctness, security, performance and operability

**Logging**

- Fastify uses Pino. Logging is disabled by default; once disabled it cannot be enabled at runtime. Set the level explicitly.
- `requestIdHeader` is `false` by default. Enabling it lets a caller choose `reqId` with no validation; accept only a bounded, validated format, or generate your own ID and propagate it separately.
- Serializers must never throw; a throwing serializer can terminate the process. Guard properties that may not exist on a partially constructed reply.
- The request body is not available when the request serializer runs. Log a parsed body only in a hook, and only after a redaction decision.
- Log the route pattern, not the raw URL, when the URL contains identifiers. Raw URLs explode metric and log cardinality and can contain secrets.
- 4xx logs are not automatically errors. A flood of validation failures is a signal about a client or an attack; sample or aggregate deliberately.

**Metrics and tracing**

- Instrument at the route pattern level. Labels such as user ID, email, raw path or trace ID create unbounded cardinality.
- Measure request duration at the server boundary and distinguish handler time from queueing, serialization and network time.
- Export runtime signals: event-loop delay, heap usage, active handles, GC pauses where available. A fast handler on a blocked event loop is still slow.
- Propagate trace context through inbound headers and outbound clients. Do not invent a header name; follow the project's tracing SDK.
- A metrics endpoint is an information-disclosure surface. Authenticate it, bind it to an internal interface, or isolate it on a separate port.

**Health**

- Readiness must not report ready before plugins have loaded. `listen()` waits for `ready()`, but a hand-written health route can answer earlier if it is mounted outside that guarantee.
- Check only dependencies the instance needs to serve traffic. A recommendation service outage may degrade a feature without making the instance unready.
- Bound every check with a timeout and cache the result briefly; an unbounded probe under load becomes a self-inflicted denial of service.
- Do not return versions, environment names, connection strings, build paths or dependency topology in a public health body.
- Liveness should detect a wedged event loop or dead process, not a transient dependency error. A liveness check that restarts every instance during a database blip turns a degradation into an outage.

**Security and limits**

- Security plugin majors must match the installed Fastify major. Verify peer dependencies; a plugin built for Fastify 4 may install but fail at runtime.
- Rate limiting needs a shared store for multi-instance deployments and a key that cannot be spoofed. Behind a proxy, the key depends on correct `trustProxy` configuration.
- The default body limit is 1 MiB. Raise it per route for a known upload, not globally; configure multipart limits separately.
- `connectionTimeout`, `keepAliveTimeout`, `requestTimeout` and `handlerTimeout` address different layers: socket inactivity, idle keep-alive, receiving the entire request, and the application lifecycle. Do not treat one as a substitute for another.
- `handlerTimeout` is cooperative: it sends a 503 and aborts `request.signal`, but the handler's asynchronous work can continue. Pass the signal to database and HTTP clients.
- TLS and HSTS belong at the terminator unless the process really serves TLS. Secure cookies require the request protocol to be derived correctly.

**Performance**

- Define the question before benchmarking: throughput at a latency budget, tail latency under a fixed rate, or memory per connection.
- Control the comparison: same hardware, Node version, Fastify version, logging level, validation, serialization, payload size, connection count and duration.
- Warm up, run multiple rounds, report p50/p95/p99 and variance. A single mean or best-of-one number is not evidence.
- Use a load generator that can sustain the target rate; otherwise you measure the generator, not the server. Coordinated omission inflates results under closed-loop load.
- Do not compare frameworks using different serialization or logging. Fastify's response schemas and Pino settings change the result materially.
- Measure the production build and configuration. Development transports, source maps and debug logging are not representative.

**Clustering and containers**

- Prefer one Node process per container and scale with replicas unless the platform or workload justifies `cluster`. Multiple workers in one container complicate signals, memory limits and probe semantics.
- Every worker needs its own shutdown path and must be drained before the process exits. A parent that exits before workers finish causes dropped requests.
- Do not keep sessions, rate-limit counters, caches or job locks in process memory if more than one replica serves traffic.
- Use exec-form container commands so PID 1 is Node or a signal-forwarding init. A shell wrapper may not forward `SIGTERM`.
- Set the platform grace period longer than the application's drain deadline, and make the readiness check fail before the process stops accepting connections if the platform needs that signal.
- CPU limits affect the event loop and libuv thread pool. A CPU-starved container shows latency spikes that look like application defects.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `close()` not awaited | Process hangs on `SIGTERM`, platform kills it | Await `close()`, add a deadline, test with real traffic |
| Pool closed too early | In-flight requests fail during deploy | Close pools in `onClose`, not in the signal handler before draining |
| WebSocket/SSE not closed | `server.close()` never completes | Track connections and close them in `preClose` |
| Ready before plugins | Traffic arrives before routes or pools exist | Gate readiness on `ready()` and required dependencies |
| Liveness checks the database | All replicas restart during a database blip | Keep liveness local; move dependency checks to readiness |
| Authorization header logged | Credentials in logs and log aggregation | Redact at the logger, rotate exposed credentials, audit retention |
| Pretty logging in production | CPU overhead, multiline JSON, broken parsing | Use JSON to stdout; keep `pino-pretty` in development |
| Trust proxy too broad | Spoofed client IP, wrong rate-limit key, insecure cookies | Trust explicit proxy addresses; test a direct request |
| In-memory rate limit | Limit multiplied by replica count | Use a shared store and a stable key |
| Body limit disabled globally | Memory exhaustion from large payloads | Restore the limit; raise it per route with a parser limit |
| Unbounded health checks | Probe traffic amplifies an outage | Add timeouts, caching and a cheap liveness path |
| Benchmark without warmup | Misleadingly low throughput | Warm up, run rounds, report distributions |
| Container swallows signals | No graceful drain despite correct code | Use exec form or a signal-forwarding init |
| Health endpoint leaks topology | Public version and dependency details | Minimize the body; restrict the route |

If a signal, timeout or probe cannot be exercised in the available environment, say so. A code review is not evidence that shutdown works.

## Verification and completion criteria

Run the project's commands and record **passed**, **failed** and **not run**. The user executes the build, signal, probe, load and container exercises; this skill supplies the method and interprets the evidence.

- **Logs:** a request produces one structured entry with a correlation ID, route pattern, status and duration; an authorization header and cookie are absent; a thrown error is serialized without a stack in the response.
- **Correlation:** the ID is either generated safely or accepted only in a validated format, and it appears in downstream calls.
- **Shutdown:** send `SIGTERM` during sustained traffic; new requests receive 503 or connection close, in-flight requests complete, `onClose` runs, and the process exits within the deadline.
- **Readiness:** before `ready()` the probe fails; after startup it succeeds; during shutdown it fails before connections are refused, if the platform relies on that.
- **Limits:** an oversized body, a slow request and a rate-limited client each produce the documented status without crashing the process.
- **Metrics/traces:** one request appears under the route pattern with bounded labels and a complete trace.
- **Performance:** the method, environment, workload, rounds and percentiles are recorded; no number is presented as a framework comparison without controlled conditions.
- **Container:** the process runs as non-root where required, receives signals, and exits cleanly under the platform's grace period.

Complete when the lifecycle, log fields, redaction, health semantics, edge controls and measurement method are written down and at least one real shutdown, probe and redaction check has been exercised or explicitly marked unverified.

## Related first-party skills

- `fastify` — family entry point and discovery.
- `fastify-architecture` — plugin scope, lifecycle hooks and `onClose` ownership.
- `fastify-contracts` — error shape, serialization and schema-related logging.
- `nodejs` / `nodejs-runtime` / `nodejs-performance` — signals, event loop, memory and timeouts.
- `backend-configuration` — validated environment and secret loading.
- `backend-resilience` — timeouts, degradation and dependency failure behavior.
- `observability` / `observability-logging` / `observability-metrics` / `observability-tracing` — telemetry design.
- `security` / `security-web-security` / `security-secrets` — hardening, headers and secret lifecycle.
- `reverse-proxy` (planned) — trusted hops, TLS, buffering and timeouts.
- `testing-integration` / `testing-load` / `performance` — integration, load and measurement strategy.
- `devops` / `devops-deployment` / `docker` / `kubernetes` — pipeline, container and rollout mechanics.

Do not duplicate generic security or observability theory; own the Fastify configuration and the evidence.

## External recommendations

None. Use the official Fastify 5 logging, hooks, routes and server references, the installed security plugin documentation, and the Node.js HTTP and process documentation for the installed runtime. No benchmark tool, APM vendor or log platform is assumed, bundled or required. First-party fallback: this skill, its references and `observability`.

## Sources

- Fastify, *Logging* (v5.12.8 docs), https://fastify.dev/docs/latest/Reference/Logging/ — accessed 2026-12-08.
- Fastify, *Factory* (`close`, timeouts, `trustProxy`, limits) and *Hooks* (`preClose`, `onClose`, `onReady`), https://fastify.dev/docs/latest/Reference/Server/ and https://fastify.dev/docs/latest/Reference/Hooks/ — accessed 2026-12-08.
- Fastify, *Benchmarking* guide, https://fastify.dev/docs/latest/Guides/Benchmarking/ — accessed 2026-12-08.
- Node.js, *HTTP* (`server.timeout`, `keepAliveTimeout`, `requestTimeout`), https://nodejs.org/api/http.html — accessed 2026-12-08.
- Node.js, *Process* (`SIGTERM`, `SIGINT`, exit codes), https://nodejs.org/api/process.html — accessed 2026-12-08.
- Pino, *Redaction* and *Serializers*, https://getpino.io/#/docs/redaction and https://getpino.io/#/docs/api — accessed 2026-12-08.
- `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, https://github.com/fastify/fastify-helmet, https://github.com/fastify/fastify-cors, https://github.com/fastify/fastify-rate-limit — accessed 2026-12-08.

The dated register with per-claim scope is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Logging](references/logging.md) | Designing fields, correlation, redaction, error serialization and log volume |
| [Shutdown and health](references/shutdown-and-health.md) | Implementing signals, draining, deadlines, liveness and readiness |
| [Security and limits](references/security-and-limits.md) | Configuring proxy trust, CORS, headers, CSRF, rate limits and server limits |
| [Benchmarking](references/benchmarking.md) | Designing a credible latency or throughput comparison |
| [Sources](references/sources.md) | Checking the exact Fastify, Node or Pino behavior behind a claim |
