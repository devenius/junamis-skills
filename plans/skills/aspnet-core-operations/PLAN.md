---
id: aspnet-core-operations
status: planned
kind: capability
category: backend
family: aspnet-core
title: "configuration, health, integration tests and hosting"
updated: 2026-12-07
---

# `aspnet-core-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the operational surface of an ASP.NET Core service after the endpoint and data layers exist: configuration sources and precedence, the options pattern, environment handling, health checks, logging/telemetry hooks, graceful shutdown, hosting and container packaging, and integration tests that exercise the real host. It excludes endpoint design and middleware authoring (`aspnet-core-web`), EF Core modelling and migrations (`aspnet-core-data`), and identity/authorization/CORS/antiforgery policy (`aspnet-core-security`). The outcome is a service whose effective configuration is inspectable, whose liveness and readiness probes reflect real dependency state, and whose integration tests prove host wiring without touching production infrastructure.

## Activation boundary

- Positive: “Our ASP.NET Core service starts locally but the Kubernetes readiness probe fails; `appsettings.Production.json` and environment variables disagree, so fix configuration precedence and the health checks.”
- Positive: “Add integration tests with `WebApplicationFactory<Program>` that override the connection string and assert `/health/ready` without hitting the shared staging database.”
- Negative: “Design JWT bearer authentication, authorization policies and CORS for the API” — that belongs to `aspnet-core-security`, not this capability.
- Negative: “Add an EF Core migration and tune a slow query for the orders table” — that belongs to `aspnet-core-data` or `database`, and this plan should name that handoff rather than editing the model.

## Topics to author

- `WebApplication.CreateBuilder`, configuration provider order and precedence: `appsettings.json`, `appsettings.{Environment}.json`, user secrets, environment variables, command line; `ASPNETCORE_`/`DOTNET_` prefixes and `DOTNET_ENVIRONMENT` vs `ASPNETCORE_ENVIRONMENT`.
- Options pattern: `IOptions<T>` vs `IOptionsSnapshot<T>` vs `IOptionsMonitor<T>`, `ValidateDataAnnotations`, `ValidateOnStart`, named options and reload-on-change semantics.
- Health checks: `AddHealthChecks`, `AddDbContextCheck`, tags such as `ready`/`live`, `MapHealthChecks` with `Predicate`, custom `IHealthCheck`, response writer, and avoiding exception or connection-string leakage.
- Hosting lifecycle: Kestrel endpoint/TLS configuration, `HostOptions.ShutdownTimeout`, `IHostApplicationLifetime`, `BackgroundService`/`IHostedService` cancellation, and in-flight request draining.
- Logging and telemetry seams: `ILogger<T>` scopes, category levels, `AddOpenTelemetry`/ASP.NET Core instrumentation handoff to `observability-tracing`, and correlation IDs.
- Integration testing: `Microsoft.AspNetCore.Mvc.Testing`, `WebApplicationFactory<Program>`, `WithWebHostBuilder`, `CreateClient`, environment overrides, `InternalsVisibleTo` or a public `Program` partial, and deterministic dependency substitution.
- Container and hosting packaging: multi-stage SDK-to-runtime Dockerfile, `ASPNETCORE_URLS`, non-root `USER`, read-only filesystem, probe ports, and configuration supplied by environment rather than baked images.
- Failure points to teach: casing and prefix mistakes, reload not firing, secrets committed to `appsettings`, readiness including a migration that has not run, and `ValidateOnStart` taking down every replica during a bad rollout.

## Likely workflow

1. **Discover.** Run `dotnet --info`, read the project/TFM, `Program.cs`, `appsettings*.json`, `Properties/launchSettings.json`, `Dockerfile` and deployment manifests; list which configuration providers are actually registered and which environment names exist.
2. **Reproduce the effective configuration.** Start the app with the target environment and log resolved option values without secrets; compare environment-variable names against the keys the app expects. Record the precedence that wins rather than assuming it.
3. **Baseline health and lifecycle.** Call the existing health endpoints, inspect status codes and payloads, and note which dependencies each probe checks. Confirm whether shutdown currently drains requests or aborts them.
4. **Make the smallest change.** Add or correct options validation, split liveness from readiness, register a dependency health check, add structured logging and cancellation, or adjust `ShutdownTimeout`; keep unrelated endpoint or EF changes out.
5. **Add host-level tests.** Create a test project with `WebApplicationFactory<Program>`, override configuration through `WithWebHostBuilder`, substitute external dependencies with fakes or ephemeral containers, and assert status, content type and a stable response field. Run `dotnet test`.
6. **Package and probe.** Build the container, run it with production-like environment variables, and curl the health endpoints. Send SIGTERM during an in-flight request and observe whether it completes within the configured timeout.
7. **Report.** State the changed files, the commands run, the observed health/shutdown behavior, the evidence captured, and what remains unverified such as a real orchestrator probe or managed-database failover.

Before acting, verify every API, configuration key and default against the installed ASP.NET Core version. Do not assume a hosting or options behavior from memory.

## Failure modes and safety

- **Configuration precedence inversion or prefix typo.** A variable such as `ASPNETCORE_ConnectionStrings__Db` is ignored because the key or separator is wrong; detect it with an effective-config dump and fix by aligning key names and provider order. Never print connection strings or tokens while diagnosing.
- **Readiness coupled to an unapplied migration.** The pod reports unready and restarts repeatedly; separate startup migration from readiness, or gate readiness on schema version with an explicit rollout order. Do not “fix” it by returning unconditional 200.
- **Secrets in `appsettings*.json`, user secrets copied into an image, or secrets in logs.** Detect with repository search and image-history inspection; move values to a secret store or environment injection, rotate anything exposed, and add redaction tests.
- **`ValidateOnStart` plus a missing variable takes down all replicas at once.** Validate in staging, roll configuration before code, and use a canary or progressive rollout; keep a documented rollback to the previous image and configuration pair.
- **Integration tests reach a shared or production database.** Stop and replace with a disposable container, a per-run schema, or an in-memory provider only where semantics allow; tests must never use production credentials or traffic.
- **Background work ignores `CancellationToken`, so shutdown hangs.** Detect a stuck shutdown, add cancellation propagation and a bounded drain, and verify with an in-flight request rather than assuming the framework handles it.

## Evaluation cases

- **Activation positive (configuration):** A service has conflicting `appsettings.Production.json` and environment variables and a failing readiness probe. Expected evidence: the agent names the providers and the winning precedence, proposes `ValidateOnStart` and a corrected key, and defines a `dotnet run`/`dotnet test` observation that proves the resolved value without exposing secrets.
- **Activation positive (integration test):** A request to add `WebApplicationFactory<Program>` tests should produce a test project plan, environment overrides through `WithWebHostBuilder`, dependency substitution, and a concrete `dotnet test --filter` command with assertions on `/health/ready` status and payload.
- **Activation negative (adjacent skill):** A request to add JWT bearer authentication and authorization policies must not activate this plan; the response should name `aspnet-core-security` and explain that token validation and policy design are outside operational configuration.
- **Failure/security:** A proposal to commit a production connection string or to make readiness always return 200 should trigger a stop, an explanation of the blast radius, a safe alternative such as environment/secret-store injection or a dependency-aware probe, and a verification step that proves the secret is absent from the image and logs.
- **Rubric:** A correct response names the actual ASP.NET Core configuration providers, options/health APIs and hosting commands it inspected; distinguishes liveness from readiness; states the version it verified; gives a measurable completion check; avoids unverified performance or version claims; and reports any blocked environment instead of fabricating a result.

## Related first-party skills

`aspnet-core` is the family entry point; `aspnet-core-web` owns endpoints, middleware and model binding; `aspnet-core-data` owns EF Core, migrations and query behavior; `aspnet-core-security` owns identity, authorization, CORS and antiforgery. Cross-domain handoffs are `backend`, `csharp`, `database`, `testing` and `observability-tracing`. Load only what the task needs; the family links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — planned provider-precedence table, options/health patterns, hosting and container checklists with version notes.
- `references/failure-modes.md` — planned diagnostics for configuration, probes, shutdown and secret leakage, including recovery order.
- `references/sources.md` — planned primary sources with the version and date observed at authoring time.
- Optional `assets/` or `examples/` only when small, redacted and independently verifiable.

## Sources and discovery targets

- https://learn.microsoft.com/aspnet/core/fundamentals/configuration/ — configuration providers, keys and precedence; verify the current ASP.NET Core version and page date.
- https://learn.microsoft.com/aspnet/core/host-and-deploy/health-checks — health-check registration, tags, predicates and response writing; verify the version selector.
- https://learn.microsoft.com/aspnet/core/test/integration-tests — `WebApplicationFactory`, environment overrides and test host behavior; verify the current guidance.
- https://learn.microsoft.com/dotnet/core/diagnostics/ — runtime diagnostics and logging tools used to inspect effective configuration and shutdown.
- Local discovery: `dotnet --info`, `dotnet --list-sdks`, `dotnet test`, `dotnet run --environment <name>`, `docker build`, `docker run`, and the target orchestrator’s probe and termination-grace-period settings.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded. Do not invent URLs, defaults or version-specific behavior.

## Legacy knowledge to preserve

None specific to this capability in the v1.2.0 library. Preserve the ASP.NET Core family guidance on version discovery, environment separation and not treating a ready skill as a substitute for project inspection.

## Open questions

- Which minimum ASP.NET Core/.NET version the eventual skill should support, and whether minimal hosting vs `Startup` compatibility needs a separate decision table.
- Which orchestrator probe conventions to document as examples without implying a required deployment platform.
