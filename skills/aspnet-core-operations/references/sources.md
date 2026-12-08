# Sources

All sources opened **2026-12-08**. Confirm the project's TFM and package versions before quoting an option or default.

| Source | URL | Version/date | Used for |
|---|---|---|---|
| Configuration in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-11.0 | Updated 2026-12-03 | Provider precedence, `__` separator, environments, options guidance |
| Health checks in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks?view=aspnetcore-11.0 | Updated 2026-12-03 | `AddHealthChecks`, tags, predicates, status codes, liveness/readiness, response writer |
| Integration tests in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0 | Updated 2026-12-03 | `WebApplicationFactory<Program>`, `WithWebHostBuilder`, configuration, service substitution |
| ASP.NET Core middleware | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0 | Updated 2026-12-03 | Ordering, forwarded headers, health-check placement, shutdown-adjacent behaviour |
| .NET and .NET Core Support Policy | https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core | Updated 2026-11-10 | .NET 11 STS / .NET 10 LTS dates |

## Version register

- .NET 11: STS, released 2026-11-10, supported until 2028-11-14.
- .NET 10: LTS, released 2025-11-11, supported until 2028-11-14.
- .NET 8/9: end of support 2026-11-10.

## Caveats

- Base-image tags, `ShutdownTimeout` defaults and OpenTelemetry package APIs are version-dependent. Verify the tag on the registry and the default against the installed TFM before quoting it.
- Orchestrator probe conventions are examples, not a required platform.
- No container build, probe or shutdown test was executed during authoring.
