---
name: spring-boot-operations
description: "Use for running a Spring Boot service in production: Actuator endpoint selection and exposure, health, readiness and liveness probes, Micrometer metrics and Observation-based tracing, structured logging, externalized configuration and profiles, graceful shutdown, container images and deployment verification. Activates when a service needs health checks that a platform can act on, a metric or trace for a real symptom, a safe actuator exposure decision, a configuration that fails fast, or a container/shutdown change that must not drop in-flight requests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: capability
---

# Spring Boot operations

## Purpose and activation

Own the operational surface of a Spring Boot service: what it exposes, what it reports, how it configures itself, how it shuts down and how it is packaged. The recurring defects are operational, not syntactic: actuator endpoints exposed without a security boundary, a liveness check that includes the database and turns a dependency outage into a restart loop, a readiness probe that is green before the app can serve, metrics with unbounded tags, logs without a correlation id, configuration with a silent default, and a container that is killed mid-request because shutdown was immediate.

The outcome is a small, secured, observable surface with probes a platform can act on, configuration that fails fast, a graceful drain, and a reproducible image.

Activate when:

- Actuator endpoints, their exposure or their security need a decision;
- health, readiness or liveness must be separated or fixed;
- a metric, trace or log line is needed for a real symptom, or tag cardinality is out of control;
- configuration, profiles, `@ConfigurationProperties` validation or secret injection is in scope;
- graceful shutdown, a container image, JVM container awareness or a deployment check is the task;
- a service "works locally" but restarts, times out or loses requests in a deployed environment.

Deactivate once the task is the persistence layer (`spring-boot-data`), the security filter chain (`spring-boot-security`), or the web contract (`spring-boot-web`).

Version anchor, verified on 2026-12-08: Spring Boot 4.2.0 (released 2026-11-19) requires Java 17 and supports up to Java 27, on Spring Framework 7.1.0 or newer. Spring Boot 4 is built on Spring Framework 7 and Jakarta EE 11. Micrometer 1.18.0 is the current metrics line and 1.17.x is supported. These are orientation points: discover the installed versions from the build file before quoting a property or default.

## When not to use

- **Entity mapping, transactions, repositories or migrations**: use `spring-boot-data`.
- **Authentication, authorization, CSRF or secret lifecycle beyond injection**: use `spring-boot-security` and `security-secrets`.
- **Controller, validation or error contract**: use `spring-boot-web`.
- **Infrastructure provisioning, pipeline mechanics, Kubernetes manifests or cloud platform**: use `devops`, `devops-deployment` or `devops-ci-cd`; this skill covers the application's operational surface.
- **Generating an optimized native image in depth**: use `spring-boot-architecture` for the build shape and the GraalVM documentation for native constraints.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first.
- **Choosing metrics/tracing/semantic conventions from scratch**: use `observability`, `observability-metrics` or `observability-logging` for the design; this skill wires the Spring Boot specifics.

## Project discovery

Record evidence; a memory of "a standard actuator setup" is not evidence.

| Area | Evidence to collect |
|---|---|
| Versions | Spring Boot, Spring Framework, Micrometer, Micrometer Tracing, JDK and build tool from the build file and startup banner |
| Actuator | `spring-boot-starter-actuator` present; exposed endpoints; `management.server.port`; management context path |
| Health | Custom `HealthIndicator`s, `show-details`, `show-components`, probe groups, which dependencies are in liveness versus readiness |
| Metrics | `MeterRegistry` implementations, Prometheus/OTLP registry, common tags, `management.metrics.*`, observation conventions |
| Tracing | Micrometer Tracing bridge (Brave or OpenTelemetry), sampling probability, propagation format, exporter |
| Logging | Format (plain or structured), levels, file versus stdout, logback/log4j2 config, correlation id in MDC |
| Configuration | Sources and precedence, active profiles, `@ConfigurationProperties` with validation, secret injection path |
| Lifecycle | `server.shutdown`, `spring.lifecycle.timeout-per-shutdown-phase`, pre-stop hooks, long-running tasks |
| Packaging | Executable jar, layered jar, buildpacks or Dockerfile, base image, user, JVM flags, healthcheck |
| Platform | Kubernetes, ECS, Cloud Foundry, plain VM; probe configuration, replica count, termination grace period |
| Acceptance | The observable check: a probe flips only when it should, a metric appears with bounded tags, a deploy drains without 5xx, config fails fast when a key is missing |

```bash
./mvnw -q dependency:tree -Dincludes=org.springframework.boot,io.micrometer  # or gradle dependencies
rg -n "management\.|spring\.profiles|@ConfigurationProperties|@HealthIndicator|HealthIndicator|MeterRegistry|Observation|logging\." src/main
```

If the deployment platform or the actuator configuration cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** Which operator or platform must be able to observe, probe or stop the service, and how that is observed.
2. **Inventory the surface.** List exposed endpoints, probes, registries, log sinks, configuration sources and shutdown settings.
3. **Trace one request and one deploy.** Follow a request through metrics, logs and traces; follow a pod from start to termination.
4. **Classify the change.** Actuator/health, observability, configuration or packaging/lifecycle. Name the sibling concern not touched.
5. **Apply the smallest safe change.** One endpoint, one probe, one metric, one config property, one shutdown setting.
6. **Secure what you expose.** Actuator can reveal environment, beans, heap dumps and config; never expose it publicly.
7. **Verify with the platform's own check.** A probe response, a scrape, a log line with a correlation id, a missing-key startup failure, a drain test.
8. **Report.** Versions, endpoints and exposure, probes and their dependencies, metric names and tags, config changes, evidence run, and what remains unverified.

### Decision points

| Question | Default direction | Escape hatch |
|---|---|---|
| Which endpoints to expose over HTTP? | `health`, `info`, then only the ones a consumer needs (`metrics`, `prometheus`) | Expose more on a separate management port bound to an internal interface |
| What belongs in liveness? | Only whether the process can make progress | Nothing external: no database, broker or remote call |
| What belongs in readiness? | Dependencies required to serve traffic | Optional dependencies stay out, or degrade instead of failing readiness |
| Metrics backend? | Whatever the platform already scrapes | Prometheus pull or OTLP push, not both by accident |
| Tracing? | W3C propagation plus one exporter | Sample fractionally; never sample everything in production |
| Shutdown? | Graceful with a bounded phase timeout | Immediate only for stateless, fast jobs |

## Correctness, security and operations

**Actuator exposure is a security boundary.** By default only a small set is exposed over the web; `env`, `configprops`, `beans`, `heapdump`, `threaddump`, `sessions` and `shutdown` reveal or change the running system. Expose the minimum, bind the management port to an internal interface or separate port, and authorize the rest. `shutdown` is disabled by default and must stay behind authentication if enabled. Treat actuator responses as sensitive.

**Probes have different meanings.** Liveness answers "should this process be restarted"; readiness answers "should this instance receive traffic". Putting a database or broker in liveness converts a dependency outage into a crash loop. Readiness may include required dependencies, but should fail closed only for what the service cannot serve without. Spring Boot exposes `liveness` and `readiness` groups, enabled automatically on Kubernetes and available with a property elsewhere.

**Metrics need bounded cardinality.** Never tag a metric with a user id, request path with unbounded ids, email or raw error message. Use the Observation API so one instrumentation feeds metrics and traces, and keep high-cardinality data in traces or logs. Prefer RED (rate, errors, duration) for request paths and USE (utilization, saturation, errors) for resources.

**Tracing.** Micrometer Tracing with a Brave or OpenTelemetry bridge; propagate W3C `traceparent`/`tracestate`, and sample fractionally. A trace without propagation across async or messaging boundaries is a broken trace; verify the context actually crosses the boundary.

**Logging.** Configure levels per package, not globally at DEBUG. Log to stdout for containers. Include a correlation id from the tracing context in the MDC. Structured logging (JSON/ECS/GELF) is a deployment decision; confirm the supported format property in the installed version. Never log secrets, tokens, full PANs or personal data.

**Configuration.** Boot's precedence is roughly command line > environment variables (relaxed binding) > profile-specific files > base files, plus `@ConfigurationProperties` binding. Validate `@ConfigurationProperties` with `@Validated` and `jakarta.validation` so a missing or malformed key fails startup instead of surfacing as a partial feature. Keep secrets out of files and images; inject at runtime. Profiles select environment, not features hidden in code.

**Lifecycle and containers.** Set `server.shutdown=graceful` and a bounded `spring.lifecycle.timeout-per-shutdown-phase`; a pre-stop hook or a readiness flip before termination drains traffic. In containers, size the heap against the cgroup limit (`-XX:MaxRAMPercentage`) rather than assuming the host's memory, set a non-root user, and prefer layered jars or buildpacks for cacheability. Native images change startup and reflection constraints; verify hints rather than assuming.

**Version-dependent advice.** Spring Boot 3 moved to `jakarta.*` and Spring Framework 6; Boot 4 uses Spring Framework 7 and Jakarta EE 11. Property names, actuator endpoint defaults and structured-logging support differ across majors. Confirm each property in the installed version's appendix of common application properties.

## Failure modes and recovery

- **Actuator publicly exposed.** `/actuator/env`, `/heapdump` or `/shutdown` reachable from the internet. Restrict the management port, authorize the chain, and rotate anything leaked.
- **Liveness restart loop.** The database is down and every pod restarts. Remove external dependencies from liveness; keep them in readiness at most.
- **Readiness too early or too broad.** Traffic arrives before the context can serve, or an optional dependency stops all traffic. Use `ApplicationReadyEvent`-appropriate readiness and only required dependencies.
- **Metric-cardinality explosion.** A tag carries an id or path variable and the registry grows without bound. Remove the tag; use traces for the detail.
- **Broken trace propagation.** Async, `@Async`, messaging or a thread pool loses the context. Propagate explicitly and assert the trace id in the child span.
- **Silent config default.** A missing secret falls back to a default and the app runs degraded or insecure. Remove the default, require the key, fail fast.
- **Immediate shutdown.** In-flight requests are cut on deploy. Enable graceful shutdown and size the timeout to the slowest request under the platform's grace period.
- **Container OOM.** The JVM sizes against host memory and the container is killed. Set `MaxRAMPercentage`, leave headroom, and check the limit.
- **Unverified claim.** Never report a probe, scrape or deploy as observed when it was not. Mark the task `blocked` with the missing platform or environment.

Recovery: restore the last known-good configuration, roll back the deploy, and re-check the probe semantics before re-enabling traffic.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
./mvnw -q test
./mvnw -q spring-boot:run &
curl -s localhost:8080/actuator/health | jq .
curl -s localhost:8080/actuator/health/liveness
curl -s localhost:8080/actuator/health/readiness
curl -s localhost:8080/actuator/prometheus | head
```

Add task-specific evidence:

- a probe test: liveness stays UP with the database down; readiness goes DOWN;
- a missing-config test: startup fails with a clear message;
- a metric assertion: the expected meter and bounded tag set appear after one request;
- a trace assertion: one request produces a span with the propagated trace id;
- a drain test: in-flight request completes during a graceful shutdown;
- an actuator exposure check: the sensitive endpoints are unreachable from an untrusted caller.

Complete when versions are recorded; the exposed endpoints and their authorization are listed; liveness and readiness dependencies are explicit; metrics and logs have bounded cardinality and a correlation id; configuration fails fast; graceful shutdown is bounded; the image builds reproducibly; and checks run are reported with results while unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `spring-boot`, `spring-boot-architecture`, `spring-boot-web` — bootstrap, configuration/beans and the web layer the actuator monitors.
- `spring-boot-security` — securing actuator and management endpoints.
- `spring-boot-data` — pool and transaction health that feeds health indicators.
- `observability`, `observability-metrics`, `observability-logging`, `observability-tracing` — metric, log and trace design this skill wires into Boot.
- `devops`, `devops-deployment`, `devops-ci-cd`, `kubernetes`, `kubernetes-operations` — platform, manifests and pipeline.
- `reliability`, `observability-reliability`, `reliability-incident-response` — SLOs and incident handling.
- `security-secrets` — secret injection and redaction.
- `testing`, `testing-integration` — test harness and Testcontainers.
- `java` (planned) — JVM flags and language behavior; record the gap.

## External recommendations

None. Actuator, Micrometer and the platform's own documentation are the authority; no external skill is required, bundled or silently applied. First-party fallback: this skill, its references and the related observability and devops skills.

## Sources

- Spring Boot 4.2.0, *System Requirements* (Java 17–27, Spring Framework 7.1.0+). https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Boot, *Production-ready Features* (Actuator endpoints, health, metrics, tracing). https://docs.spring.io/spring-boot/reference/actuator/index.html — accessed 2026-12-08.
- Spring Boot, *Graceful Shutdown*. https://docs.spring.io/spring-boot/reference/web/graceful-shutdown.html — accessed 2026-12-08.
- Micrometer documentation, 1.18.0 line. https://micrometer.io/docs — accessed 2026-12-08.
- Spring Framework project page, 7.1.0. https://spring.io/projects/spring-framework — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Actuator and health](references/actuator-and-health.md) | Choosing endpoints and exposure, securing them, or designing liveness/readiness groups and custom indicators |
| [Observability](references/observability.md) | Adding metrics, traces or structured logs, controlling tag cardinality, or propagating context across async and messaging |
| [Configuration and deployment](references/configuration-and-deployment.md) | Externalized configuration, profiles, validated properties, graceful shutdown, containers, JVM sizing or a deployment check |
| [Failure modes](references/failure-modes.md) | An operational symptom needs a cause, a detection method and a safe recovery |
| [Sources](references/sources.md) | Confirming a version, property or page behind a claim, or recording review evidence |
