---
name: aspnet-core-operations
description: "Use for the operational surface of an ASP.NET Core service: configuration providers and precedence, the options pattern with startup validation, environment handling, liveness versus readiness health checks, logging and OpenTelemetry seams, graceful shutdown and request draining, container packaging, deployment and rollback, and WebApplicationFactory integration tests that prove host wiring without touching production infrastructure."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aspnet-core
  category: backend
  kind: capability
---

# ASP.NET Core operations

## Purpose and activation

This capability owns what happens around the endpoints and data layer: how configuration resolves, how options are validated, how health is reported, how telemetry is emitted, how the process shuts down, and how the artefact is packaged and rolled out. The outcome is a service whose effective configuration is inspectable, whose probes reflect real dependency state, and whose tests prove host wiring with disposable dependencies.

Activate when:

- a service starts locally but a readiness probe fails, or `appsettings.{Environment}.json` and environment variables disagree;
- options are read at first use and fail in production instead of at startup;
- health endpoints must be split into liveness and readiness;
- logging, correlation IDs or OpenTelemetry instrumentation must be wired;
- shutdown hangs, in-flight requests are aborted, or a `BackgroundService` ignores cancellation;
- a container image, non-root user, port or probe configuration is the subject;
- integration tests need `WebApplicationFactory<Program>`, environment overrides and dependency substitution.

## When not to use

- **Endpoint design, middleware authoring, binding or validation**: use `aspnet-core-web`.
- **EF Core modelling, migrations or query tuning**: use `aspnet-core-data`.
- **Authentication, authorization, CORS, antiforgery or keys**: use `aspnet-core-security`.
- **SDK and hosting-model discovery across concerns**: start with `aspnet-core`.
- **Cluster, ingress, Terraform or CI mechanics**: use `kubernetes`, `devops-deployment`, `terraform` or `github-actions`.
- **Telemetry backend and query design**: use `observability-tracing`, `observability-metrics` or `observability-logging`.
- **C# language details**: use `csharp` (planned).
- **A live incident**: use `reliability-incident-response`; rollback procedure is `reliability-rollback`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | `dotnet --info`, TFM, SDK band, runtime identifier |
| Entry point | `Program.cs`/`Startup`, builder type, environment handling |
| Configuration | `appsettings*.json`, `Properties/launchSettings.json`, user secrets, environment-variable names, `ASPNETCORE_`/`DOTNET_` prefixes |
| Options | `IOptions<T>`/`IOptionsSnapshot<T>`/`IOptionsMonitor<T>`, `ValidateDataAnnotations`, `ValidateOnStart`, named options |
| Health | `AddHealthChecks`, registered checks and tags, `MapHealthChecks` predicates and response writer |
| Logging | Providers, categories and levels, scopes, structured fields, correlation |
| Telemetry | OpenTelemetry packages, traces/metrics/log exporters, instrumentation, sampling |
| Hosting | Kestrel endpoints/TLS, `HostOptions.ShutdownTimeout`, `IHostApplicationLifetime`, hosted services |
| Packaging | `Dockerfile`, base images, `ASPNETCORE_URLS`, `USER`, read-only filesystem, probe ports |
| Deployment | Manifests, env injection, secret source, rollout strategy, termination grace period |
| Tests | Test project, `Microsoft.AspNetCore.Mvc.Testing`, `WebApplicationFactory<Program>`, container availability |
| Acceptance | A resolved configuration value (no secrets), probe status/payload, shutdown observation, `dotnet test` result |

```bash
dotnet --info
rg -n "CreateBuilder|AddOptions|ValidateOnStart|AddHealthChecks|MapHealthChecks|AddOpenTelemetry|UseSerilog|ShutdownTimeout|Configure<|GetSection" --glob "*.cs"
cat Dockerfile 2>/dev/null
```

If the effective environment or configuration source cannot be established, stop and report what is missing rather than assuming a value.

## Workflow

1. **Discover.** Read the project/TFM, `Program.cs`, `appsettings*.json`, `launchSettings.json`, `Dockerfile` and manifests. List the providers actually registered and the environment names that exist.
2. **Reproduce the effective configuration.** Start with the target environment and log resolved option values without secrets. Compare environment-variable names against the keys the app expects. Record which provider wins.
3. **Baseline health and lifecycle.** Call the health endpoints, note status codes and payloads, and list which dependencies each probe checks. Determine whether shutdown drains or aborts.
4. **Make the smallest change.** Correct options validation, split liveness from readiness, register a dependency check, add structured logging and cancellation, or adjust `ShutdownTimeout`. Keep unrelated endpoint or EF changes out.
5. **Add host-level tests.** Use `WebApplicationFactory<Program>` with `WithWebHostBuilder` overrides, substitute external dependencies with fakes or ephemeral containers, and assert status, content type and a stable field. Run `dotnet test`.
6. **Package and probe.** Build the container, run it with production-like environment variables, and curl the health endpoints. Send SIGTERM during an in-flight request and observe whether it completes within the timeout.
7. **Report.** State changed files, commands run, observed health and shutdown behaviour, evidence captured, and what remains unverified (a real orchestrator probe, managed-database failover).

## Correctness, security and operations

**Configuration.** Default precedence is command line, non-prefixed environment variables, user secrets (Development), `appsettings.{Environment}.json`, `appsettings.json`, then host fallback. `ASPNETCORE_`/`DOTNET_` variables participate in host configuration. Use `__` for hierarchy in environment variables. Key names are case-insensitive; a typo silently loses the value. Never log values for secrets.

**Options.** `IOptions<T>` is a singleton read once; `IOptionsSnapshot<T>` is scoped and recomputed per request; `IOptionsMonitor<T>` supports change callbacks. Validate with data annotations and `ValidateOnStart` in staging, but plan the rollout: a missing variable can take down every replica at once. Prefer a canary and keep the previous image/configuration pair for rollback.

**Health.** Liveness answers "is the process alive?" and must not check the database or a remote dependency, or an outage becomes a restart loop. Readiness answers "can it serve traffic?" and may check required dependencies. Use tags and `MapHealthChecks` predicates, return a stable minimal payload, and never leak exception text or connection strings. Do not make readiness always return 200 to silence a failing probe.

**Observability.** Use `ILogger<T>` with structured fields, not string concatenation. Keep correlation IDs in scopes and propagate them to outbound calls. Wire OpenTelemetry instrumentation for ASP.NET Core, `HttpClient` and EF Core, and export to the environment's collector; sampling and backend choice belong to `observability-*`.

**Lifecycle.** `HostOptions.ShutdownTimeout` bounds shutdown. `BackgroundService` must honour `stoppingToken`; in-flight requests drain within the grace period. Verify with a slow request plus SIGTERM, not by reading the framework source.

**Containers.** Multi-stage SDK-to-runtime build, pinned base image, non-root `USER`, read-only filesystem where possible, `ASPNETCORE_URLS`, no secrets or user secrets in the image, and health probes on the intended port. Configuration comes from the environment, not the image.

**Version-dependent advice.** Configuration defaults, options validation, health-check APIs, OpenTelemetry packages and container base tags change between majors. .NET 11 is STS; .NET 10 is LTS. Confirm against the installed TFM.

### Deployment and rollback

| Change | Safe sequence | Rollback |
|---|---|---|
| Configuration value | Add the key everywhere, validate in staging, roll configuration before code | Restore the previous configuration pair |
| New required option | Ship with a default or optional binding, then tighten validation in a later release | Previous image still starts |
| Schema migration | Expand, deploy compatible code, backfill, contract later | Forward-fix; do not edit an applied migration |
| Health-check change | Observe both probes in a canary before the full rollout | Previous probe paths remain mapped |
| Base-image upgrade | Pin the tag, build, scan, run the full integration suite | Redeploy the previous digest |

Keep the previous image digest and configuration together, and confirm the orchestrator's termination grace period exceeds `ShutdownTimeout` before rolling out.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Configuration precedence inversion or prefix typo | Effective-config dump shows the wrong value; expected key absent | Align key names and provider order; validate at startup; never print secrets |
| Readiness coupled to an unapplied migration | Pod unready and restarting | Separate startup migration from readiness or gate on schema version; explicit rollout order |
| Secrets in `appsettings`, image or logs | Repository or image-history search | Move to a secret store, rotate, redact, add a redaction test |
| `ValidateOnStart` takes down all replicas | Every replica exits after a config change | Validate in staging, roll configuration first, canary, keep rollback pair |
| Integration tests hit a shared database | Tests depend on staging data or credentials | Disposable container, per-run schema, or in-memory only where semantics allow |
| Shutdown hangs | SIGTERM never completes; orchestrator kills after grace | Propagate cancellation, bound background work, adjust timeout, verify in-flight request |
| Liveness checks the database | Outage causes a restart loop | Move dependency checks to readiness |
| Probe reveals internals | Health payload contains exception or connection details | Minimal stable payload; log details server-side |

## Verification and completion criteria

```bash
dotnet build
dotnet test --filter "FullyQualifiedName~Integration"
dotnet run --environment Production
curl -i http://localhost:<port>/healthz/live
curl -i http://localhost:<port>/healthz/ready
docker build -t app:test .
docker run --rm -e ASPNETCORE_ENVIRONMENT=Production -p 8080:8080 app:test
```

Evidence to capture: the providers and winning precedence (values redacted); liveness and readiness status before and after; the `dotnet test --filter` command and result; the container user and port; the shutdown observation with an in-flight request; and the deployment/rollback pair.

Complete when the configuration is inspectable without secrets, probes distinguish process from dependency health, integration tests exercise the real host with substituted dependencies, shutdown is bounded and observed, and unverified environment behaviour is labelled. Never claim an unrun test, probe or container build.

## Related first-party skills

- `aspnet-core` — family entry point.
- `aspnet-core-web` — endpoints and middleware.
- `aspnet-core-data` — persistence and migrations.
- `aspnet-core-security` — identity, authorization, CORS and keys.
- `backend`, `backend-configuration`, `backend-resilience` — service configuration and resilience conventions.
- `testing`, `testing-integration`, `backend-testing` — test strategy.
- `observability-tracing`, `observability-metrics`, `observability-logging` — telemetry design.
- `devops-deployment`, `docker`, `docker-images`, `kubernetes` — packaging and rollout.
- `reliability-rollback`, `reliability-incident-response` — rollback and live failure.
- `csharp` (planned) — language features.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies. First-party fallback: this skill, the family entry and the `observability*`/`devops*` skills.

## Sources

All opened 2026-12-08.

- Configuration in ASP.NET Core, updated 2026-12-03 (provider precedence, `__` separator, options guidance). https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-11.0
- Health checks in ASP.NET Core, updated 2026-12-03 (registration, tags, predicates, status codes, liveness/readiness). https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks?view=aspnetcore-11.0
- Integration tests in ASP.NET Core, updated 2026-12-03 (`WebApplicationFactory`, `WithWebHostBuilder`, configuration overrides, service substitution). https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0
- ASP.NET Core middleware, updated 2026-12-03 (ordering, forwarded headers, health-check placement). https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0
- .NET and .NET Core Support Policy, updated 2026-11-10. https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Configuration and options](references/configuration-and-options.md) | Resolving precedence, designing validated options or diagnosing an environment mismatch |
| [Health, observability and hosting](references/health-observability-and-hosting.md) | Splitting probes, wiring telemetry, bounding shutdown or packaging a container |
| [Integration tests and containers](references/integration-tests-and-containers.md) | Adding `WebApplicationFactory` tests, overriding configuration or substituting dependencies |
| [Sources](references/sources.md) | Confirming a version, page or date behind a claim |
