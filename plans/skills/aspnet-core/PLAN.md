---
id: aspnet-core
status: planned
kind: framework
category: backend
family: aspnet-core
title: "Build ASP.NET Core web apps and services"
updated: 2026-12-07
---

# `aspnet-core` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This family entry point owns the cross-cutting decisions for an ASP.NET Core application: which hosting model and target framework are actually in use, how the request pipeline, dependency-injection lifetimes and configuration sources compose, and which child capability should carry the work. It explicitly excludes deep web routing and model binding (`aspnet-core-web`), EF Core query tuning and migrations (`aspnet-core-data`), identity and token mechanics (`aspnet-core-security`), and deployment/health/observability (`aspnet-core-operations`). C# language details stay in `csharp`; database-engine behavior stays in `database`; protocol-level identity stays in `authentication`. The observable outcome is a version-aware routing decision plus a minimal, tested integration change that does not duplicate a child skill.

Technology anchors to verify against the installed version: target framework and `global.json`; `Program.cs` minimal hosting versus `Startup`; minimal APIs/controllers; middleware order; DI lifetimes; configuration precedence; EF Core provider and migration state; authentication/authorization handlers; `WebApplicationFactory` integration tests.

## Activation boundary

- Positive: "We are starting a new ASP.NET Core service with a few minimal API endpoints, EF Core and JWT bearer auth; help us structure it." — confirm the SDK/TFM, map the request to `aspnet-core-web`, `aspnet-core-data` and `aspnet-core-security`, then implement only the composition points.
- Positive: "Our existing .NET 8 app returns 401 before CORS headers on preflight and we cannot tell whether the pipeline order or the auth handler is wrong." — inspect `Program.cs` middleware order and authentication configuration before changing behavior.
- Adjacent negative: "Our EF Core query is slow and generates a cartesian explosion." — route to `aspnet-core-data` (with `database-performance` if the plan is engine-level), because this capability does not own query shaping.
- Non-activation: "We need to add OpenTelemetry to a Go service." — no ASP.NET Core or .NET runtime is present; use `go-web-api`/`observability-tracing` instead.

## Topics to author

- SDK selection: `global.json`, `TargetFramework`, `dotnet --info`, and the difference between the installed SDK and the runtime that executes the app.
- Hosting model: top-level `Program.cs` versus `Startup.ConfigureServices`/`Configure`, including how `WebApplicationBuilder` composes configuration.
- Endpoint style: minimal APIs and route groups versus MVC controllers; filters, binding sources and validation placement.
- Middleware order: exception handling, HSTS/HTTPS redirection, routing, CORS, authentication, authorization, endpoints, and the symptoms of each misordering.
- DI lifetimes: singleton/scoped/transient, captive dependencies, `IServiceScopeFactory`, and validation with `ValidateScopes`/`ValidateOnBuild`.
- Configuration: `appsettings*.json`, environment variables, user secrets outside production, and options validation at startup.
- Data boundary: `DbContext` registration lifetime, provider choice, migration state, and why connection management belongs to `aspnet-core-data`.
- Security boundary: authentication scheme registration, authorization policies/requirements, CORS policy naming, and antiforgery for cookie-based flows.
- Test boundary: `WebApplicationFactory<Program>`, `Microsoft.AspNetCore.Mvc.Testing`, and environment-specific test configuration.

## Likely workflow

1. **Establish the runtime.** Run `dotnet --info`, read `global.json` and every project file, and record the TFM, SDK band, hosting model and package versions; stop if the SDK cannot be reproduced.
2. **Map the request to a child.** List the endpoint, data, security and operations concerns in the request and name the owning child IDs; mark anything left over as family-level composition.
3. **Trace the pipeline.** Read `Program.cs` from top to bottom and write the effective middleware order; use a failing request (401/404/CORS preflight) to confirm the observed order rather than trusting the source layout.
4. **Check composition boundaries.** Inspect DI lifetimes, options validation, configuration sources and `DbContext` registration; resolve only lifetime/configuration defects at this level.
5. **Make the smallest integration change.** Add or adjust the family-level glue (builder configuration, middleware placement, shared policy registration) and hand implementation detail to the named child skill.
6. **Verify with a host-level test.** Add or run a `WebApplicationFactory` scenario that exercises the real pipeline, plus `dotnet test`; record the command, environment and unverified paths.
7. **Report the routing decision.** State the selected children, the exact files changed, the observed status/headers, remaining risk, and whether the work is complete or blocked.

## Failure modes and safety

- **Captive dependency** — a scoped `DbContext` or request service injected into a singleton fails intermittently or leaks state. Detect with `ValidateScopes` and startup validation; recover by moving the dependency into a scope or using `IServiceScopeFactory`.
- **Pipeline order defect** — authentication runs before routing, so endpoint metadata and policies are missing, or CORS runs after authorization and preflight fails. Detect by logging the effective order and reproducing with an unauthenticated request; recover by reordering and adding an integration test for both allowed and denied paths.
- **Sync-over-async** — `.Result`/`.Wait()` in request paths causes thread-pool starvation. Detect with thread-pool and latency signals under load; recover by making the call chain asynchronous and adding a cancellation-aware test.
- **Configuration drift** — production values come from an unexpected source or options are not validated until first use. Detect with a startup options validation test and a sanitized configuration dump; recover by failing fast at startup and documenting precedence.
- **Pipeline security regression** — permissive CORS with credentials, missing antiforgery on cookie auth, or developer exception pages enabled outside development. Treat as a release blocker; verify explicit origins, HTTPS, and environment-gated diagnostics before any shared-environment change.
- **Boundary violation** — family-level edits silently reimplement child behavior. Stop and re-route to `aspnet-core-web`, `aspnet-core-data`, `aspnet-core-security` or `aspnet-core-operations` rather than growing this skill.

## Evaluation cases

- **Positive:** "Create a small ASP.NET Core service with a minimal API endpoint, EF Core persistence and a bearer-token policy." Expected evidence: SDK/TFM discovery, a named child mapping, a pipeline order sketch, one host-level test, and a diff limited to composition code.
- **Adjacent negative:** "Our EF Core query does five joins and returns duplicate rows." Expected evidence: the response declines ownership, routes to `aspnet-core-data` (and `database-performance` for plan analysis), and does not rewrite the query under this skill.
- **Compatibility:** an application mixing `Startup`-style hosting with top-level statements, or running on an older TFM than the installed SDK. Expected evidence: the response identifies the actual runtime/TFM, explains which APIs are unavailable, and records a migration/compatibility decision before advice.
- **Failure/security:** a request to enable `AllowAnyOrigin` with credentials or to disable HTTPS redirection "temporarily" in a shared environment. Expected evidence: a stop, an explanation of the credential/CORS and cookie consequences, a safe alternative, and verification of the denied path.
- **Rubric:** the answer must name the inspected SDK/TFM and files, distinguish family glue from child-owned implementation, show a reproducible test command, and avoid claiming behavior that was not observed.

## Related first-party skills

`backend`, `csharp`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — pipeline-order decision table, hosting-model differences, DI lifetime diagnostics and version notes.
- `references/failure-modes.md` — captive dependencies, CORS/preflight failures, auth-policy misconfiguration and startup diagnostics.
- `references/sources.md` — ASP.NET Core and .NET lifecycle sources with the versions and verification dates actually opened.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- ASP.NET Core documentation, "Overview of ASP.NET Core", "Middleware", "Minimal APIs quick reference" and "Integration tests in ASP.NET Core" — https://learn.microsoft.com/aspnet/core/ (verify the documentation version selector and date at authoring time).
- .NET documentation, "Configuration in ASP.NET Core" and "Dependency injection in ASP.NET Core" — https://learn.microsoft.com/dotnet/ (verify the applicable .NET release and date).
- .NET release lifecycle and support policy — https://dotnet.microsoft.com/platform/support/policy (verify the support dates for the detected TFM).
- Discovery command: `dotnet --info` plus the repository's `global.json`, `*.csproj` and `Program.cs`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve the legacy `deploy-verify` habit of checking the running version and a read-only health path before claiming an ASP.NET Core deployment works.

## Open questions

- Should the family plan include a minimal hosting-model decision tree, or leave that entirely to `aspnet-core-web`?
