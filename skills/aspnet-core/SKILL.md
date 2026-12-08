---
name: aspnet-core
description: "Use for broad or mixed ASP.NET Core work: discovering the installed .NET SDK, target framework and hosting model; reading Program.cs composition, configuration sources, dependency-injection lifetimes and middleware order; and routing a request to the web, data, security or operations capability. Entry point to the ASP.NET Core family; it owns composition and version discovery, not C# language design, database engines or identity protocol design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aspnet-core
  category: backend
  kind: framework
---

# ASP.NET Core

## Purpose and activation

ASP.NET Core is a hosting model, a dependency-injection container, a configuration system and a request pipeline that compose in `Program.cs`. Most defects live at those seams: an SDK that differs from the one the project was written for, a scoped service captured by a singleton, a configuration key that loses to a lower-priority provider, or middleware registered in an order that breaks challenges or CORS preflight.

The outcome is a version-aware decision: what the project actually targets, how the host is composed, which child capability owns the work, and a minimal verified change that does not duplicate a child skill.

Activate when:

- the request names ASP.NET Core but the concern is not yet clear ("make this service production-ready", "our API returns 401");
- SDK, target framework, hosting model, configuration, DI or middleware order interact;
- a change may cross the web, data, security or operations boundary and must be routed;
- an upgrade changes assumptions between .NET majors;
- the same symptom could belong to application code, DI lifetime, pipeline order or environment configuration.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single endpoint or query change.

Version anchor, verified 2026-12-08: .NET 11 is an STS release published 2026-11-10 (latest patch 11.0.0), supported until 2028-11-14. .NET 10 is the LTS release published 2025-11-11 (latest patch 10.0.15), supported until 2028-11-14. .NET 8 and .NET 9 reached end of support on 2026-11-10. ASP.NET Core ships with the .NET release, and EF Core releases align with it; EF Core 11 requires .NET 11. These are orientation points, not the project's versions.

## When not to use

- **C# language, nullable analysis, records, pattern matching or source generators only**: use `csharp` (planned); apply this skill's method and record the gap.
- **HTTP surface only** (minimal APIs versus controllers, binding, validation, filters, `ProblemDetails`, OpenAPI): use `aspnet-core-web`.
- **EF Core modelling, migrations, query shape, transactions or concurrency only**: use `aspnet-core-data`.
- **Authentication schemes, Identity, authorization policies, CORS, antiforgery, data protection or secrets only**: use `aspnet-core-security`.
- **Configuration precedence, options, health checks, telemetry, graceful shutdown, containers or deployment only**: use `aspnet-core-operations`.
- **Protocol-level identity design** (OIDC flows, token lifetimes, session strategy across platforms): use `authentication`, `authentication-oauth-oidc` or `authentication-sessions`; this family implements the ASP.NET Core side.
- **Database engine, schema design or SQL tuning**: use `database`, `database-performance` or `postgresql-queries`.
- **A live incident**: stabilise and roll back with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence before advising. A remembered "typical ASP.NET Core app" is not evidence.

| Area | Evidence to collect |
|---|---|
| SDK and runtime | `dotnet --info`, `dotnet --list-sdks`, `dotnet --list-runtimes`; `global.json` (SDK band, roll-forward) |
| Target framework | `TargetFramework`/`TargetFrameworks` in every `*.csproj`; `Directory.Build.props`; `Directory.Packages.props` |
| Hosting model | Top-level `Program.cs` with `WebApplication.CreateBuilder`, or `Startup.ConfigureServices`/`Configure`; whether both exist |
| Packages | `PackageReference` versions for `Microsoft.AspNetCore.*`, `Microsoft.EntityFrameworkCore.*`, authentication and test packages |
| Pipeline | Middleware calls in registration order; automatic middleware added by `WebApplication`; terminal middleware |
| DI | Service registrations and lifetimes; `ValidateScopes`/`ValidateOnBuild`; factory registrations |
| Configuration | `appsettings*.json`, `Properties/launchSettings.json`, user secrets, environment-variable names (never values) |
| Environments | Names actually present (`Development`, `Staging`, `Production`, others); which files and branches depend on them |
| Data and auth | `DbContext` registration and provider; authentication schemes and authorization policy names |
| Tests | Test project, framework (xUnit/MSTest/NUnit), `WebApplicationFactory<Program>` availability |
| Acceptance | One observable check per change: failing test, status/headers, startup log or configuration dump without secrets |

```bash
dotnet --info
dotnet --list-sdks
dotnet --list-runtimes
cat global.json 2>/dev/null
rg -n "TargetFramework|PackageReference" --glob "*.csproj" --glob "Directory.*.props"
rg -n "CreateBuilder|Use[A-Z]|Map[A-Z]|Add[A-Z][A-Za-z]+\(" Program.cs Startup.cs 2>/dev/null
```

If the SDK cannot be reproduced, the target framework is ambiguous, or the hosting model cannot be determined, stop and report the missing evidence before changing behaviour.

## Workflow

1. **Establish the runtime.** Run the discovery commands, read `global.json` and every project file, and record the TFM, SDK band, hosting model and package versions. Distinguish the installed SDK from the runtime that executes the app.
2. **Map the request to a child.** List the endpoint, data, security and operations concerns in the request and name the owning child IDs. Mark anything left over as family-level composition.
3. **Trace the pipeline.** Read `Program.cs` top to bottom and write the effective middleware order. Confirm it with a failing request (401, 404, CORS preflight) rather than trusting source layout.
4. **Check composition boundaries.** Inspect DI lifetimes, options validation, configuration sources and `DbContext` registration. Resolve only lifetime, configuration and ordering defects here.
5. **Make the smallest integration change.** Adjust builder configuration, middleware placement or shared policy registration. Hand implementation detail to the named child.
6. **Verify with a host-level test.** Add or run a `WebApplicationFactory<Program>` scenario that exercises the real pipeline, then `dotnet test`.
7. **Report the routing decision.** State selected children, files changed, observed status and headers, remaining risk, and whether the work is complete or blocked.

### Child selection

All four children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `aspnet-core-web` | Routing, minimal APIs versus controllers, binding, validation, filters, `ProblemDetails`, OpenAPI or content negotiation dominate | The defect is persistence, trust or hosting | `aspnet-core-data`, `aspnet-core-security`, `aspnet-core-operations` |
| `aspnet-core-data` | `DbContext`, EF Core model, migrations, query shape, tracking, transactions or concurrency dominate | The task is only an endpoint contract or a token policy | `aspnet-core-web`, `aspnet-core-security` |
| `aspnet-core-security` | Authentication schemes, Identity, authorization policies, CORS, antiforgery, data protection or secrets dominate | The task is only middleware placement for an already-designed policy | `aspnet-core-web`, `authentication` |
| `aspnet-core-operations` | Configuration precedence, options, health checks, logging/telemetry, shutdown, containers or deployment dominate | The task is only a request/response contract | `aspnet-core-web`, `devops-deployment` |

### Hosting model

| Shape | Use when | Watch |
|---|---|---|
| Minimal hosting: `WebApplication.CreateBuilder(args)` | New apps on .NET 6 or later | `WebApplication` injects routing, auth, authorization and (on .NET 11) CSRF middleware automatically; explicit calls change order |
| `Startup` with `ConfigureServices`/`Configure` | Existing apps, libraries, or code shared with older TFMs | Registration order and `Use*` order still decide behaviour; do not mix models without recording which runs |
| `Host.CreateDefaultBuilder` / generic host | Workers, console services, shared host construction | Web-specific defaults may be absent; add them deliberately |

### Configuration precedence

For a default `WebApplication.CreateBuilder` app, app configuration wins in this order (highest first): command-line arguments; environment variables without the `ASPNETCORE_`/`DOTNET_` prefix; user secrets in `Development`; `appsettings.{Environment}.json`; `appsettings.json`; fallback host configuration. `ASPNETCORE_`/`DOTNET_`-prefixed variables participate in host configuration. Environment-variable keys use `__` for the `:` separator. Never print secret values while diagnosing precedence.

### Middleware order

A conventional pipeline runs: forwarded headers (when behind a proxy), exception handling, HSTS, HTTPS redirection, static files, routing, CORS, authentication, authorization, antiforgery/CSRF, rate limiting or output caching as needed, then endpoints. `UseCors` must run after `UseRouting` and before `UseAuthentication`/`UseAuthorization`. Antiforgery runs after authentication and authorization and before endpoints. Measure the order that actually runs; do not infer it from comments.

## Correctness, security and operations

**Correctness.** DI lifetimes are scoped per request: a singleton that captures a scoped `DbContext` or request service is a captive dependency that fails intermittently. Enable scope and build validation in non-production and read the startup exception. Async all the way down: `.Result`/`.Wait()` in a request path starves the thread pool. Configuration is a last-wins stack, so a key in the wrong provider silently loses.

**Security.** Keep HTTPS redirection and HSTS enabled outside development, and never enable the developer exception page outside `Development`. Do not combine `AllowAnyOrigin` with `AllowCredentials`; the framework rejects the combination and bypassing the check is a security defect. Cookie-authenticated state-changing endpoints need antiforgery or the .NET 11 automatic CSRF middleware; token-authenticated APIs generally do not. Secrets belong in user secrets locally and a secret store in deployed environments.

**Operations.** Separate liveness from readiness; a dependency in liveness turns an outage into a restart loop. Validate options at startup in staging so a bad variable cannot take down every replica at once. Log the effective configuration with secrets redacted. Confirm the production command, environment name and shutdown timeout rather than assuming development defaults apply.

**Version-dependent advice.** `WebApplication` automatic middleware differs across releases; .NET 11 adds automatic CSRF protection enabled by default. Minimal API binding, `TypedResults`, antiforgery APIs and OpenAPI defaults have all changed between majors. Always confirm against the installed TFM before quoting an API or default.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Captive dependency | Intermittent state leakage or a scope-validation exception at startup | Move the dependency into a per-request scope or inject `IServiceScopeFactory`; re-run with validation on |
| Pipeline order defect | 401 without a challenge, missing CORS headers on preflight, truncated error body | Write the effective order, reproduce the failing request, reorder, and add allowed/denied integration tests |
| Sync-over-async | Thread-pool starvation and latency under load; `.Result`/`.Wait()` on the path | Make the chain asynchronous and pass `CancellationToken`; re-measure |
| Configuration drift | A production value comes from an unexpected provider or is read only at first use | Fail fast with options validation; document precedence; dump sanitised keys |
| SDK/TFM mismatch | Build or runtime error after upgrade; `dotnet --info` differs from `global.json` | Pin the SDK band, record the TFM, and decide upgrade versus compatibility before editing |
| Boundary violation | Family-level edits reimplement child behaviour | Stop and route to `aspnet-core-web`, `-data`, `-security` or `-operations` |

Blocked or unverified work must be reported as such: name the command not run, the environment missing, and the assumption that remains unproven.

## Verification and completion criteria

```bash
dotnet build --no-restore
dotnet test --no-build --filter "FullyQualifiedName~Integration"
dotnet run --environment Development
curl -i https://localhost:<port>/<endpoint>
```

Adjust to the repository's own commands and never claim an unrun check passed. Complete when:

- SDK, TFM, hosting model and package versions are recorded with evidence;
- the request is mapped to named children, and deliberately unloaded siblings are stated;
- the effective middleware order and configuration precedence were inspected, not assumed;
- the change is limited to composition glue, or a boundary violation was routed;
- one host-level test exercises the real pipeline, including a failure or denial path;
- checks that ran are reported with results, and unrun or environment-blocked checks are labelled;
- residual risk and any required integration work are listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `aspnet-core-web`, `aspnet-core-data`, `aspnet-core-security`, `aspnet-core-operations` — select with the table above.
- `backend`, `backend-architecture`, `backend-configuration`, `backend-http-api` — server-side context this family implements.
- `csharp` (planned) — language features used in handlers and middleware; record the gap.
- `database`, `database-transactions`, `database-migrations` — schema, transaction and migration mechanics behind `aspnet-core-data`.
- `authentication`, `authentication-authorization`, `authentication-oauth-oidc`, `authentication-sessions` — protocol and policy design consumed by `aspnet-core-security`.
- `testing`, `testing-integration`, `backend-testing` — test strategy beyond the `WebApplicationFactory` harness.
- `devops-deployment`, `docker`, `kubernetes`, `observability-tracing` — deployment and telemetry around `aspnet-core-operations`.
- `api-design`, `api-design-rest`, `api-design-versioning` — resource, status and compatibility contracts implemented by `aspnet-core-web`.
- `reliability-incident-response`, `reliability-rollback` — live failure and rollback.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to ASP.NET Core, and nothing is installed, bundled or required. First-party fallback: this family, its references and the selected child.

## Sources

All pages opened 2026-12-08.

- .NET and .NET Core Support Policy, last updated 2026-11-10 (release table, STS/LTS policy). https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core
- ASP.NET Core middleware, updated 2026-12-03 (pipeline construction, automatic `WebApplication` middleware, ordering table). https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0
- Configuration in ASP.NET Core, updated 2026-12-03 (default provider precedence, `__` separator, host versus app configuration). https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-11.0
- Integration tests in ASP.NET Core, updated 2026-12-03 (`WebApplicationFactory<Program>`, `WithWebHostBuilder`, test configuration). https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0
- What's new in ASP.NET Core in .NET 11, updated 2026-11-23 (version-specific changes). https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0
- EF Core releases and planning (EF Core 10 aligns with .NET 10; EF Core 11 is the next major). https://learn.microsoft.com/en-us/ef/core/what-is-new/
- What's New in EF Core 11, updated 2026-08-10 (EF11 requires the .NET 11 SDK and runtime). https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Hosting and configuration](references/hosting-and-configuration.md) | Deciding between minimal hosting and `Startup`, mapping configuration providers, or validating options |
| [Middleware and DI](references/middleware-and-di.md) | Writing the effective pipeline order, diagnosing captive dependencies, or choosing service lifetimes |
| [Child selection](references/child-selection.md) | A request mixes several concerns and must be split across the four capabilities |
| [Failure modes](references/failure-modes.md) | A symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
