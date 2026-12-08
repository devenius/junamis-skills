# Sources

All sources opened **2026-12-08**. Discover the project's TFM and package versions before quoting any API or default.

| Source | URL | Version/date | Used for |
|---|---|---|---|
| ASP.NET Core middleware | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0 | Updated 2026-12-03 | Pipeline semantics, automatic middleware, ordering |
| Integration tests in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0 | Updated 2026-12-03 | `WebApplicationFactory<Program>`, `WithWebHostBuilder`, test configuration |
| Enable Cross-Origin Requests (CORS) | https://learn.microsoft.com/en-us/aspnet/core/security/cors?view=aspnetcore-11.0 | Updated 2026-12-04 | `UseCors` placement, preflight, credentials rules |
| What's new in ASP.NET Core in .NET 11 | https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0 | Updated 2026-11-23 | Version-specific changes |
| .NET and .NET Core Support Policy | https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core | Updated 2026-11-10 | Release and support dates |

## Version register

- .NET 11: STS, released 2026-11-10, supported until 2028-11-14.
- .NET 10: LTS, released 2025-11-11, supported until 2028-11-14.
- .NET 8/9: end of support 2026-11-10.

## Caveats

- The docs use a version selector; `aspnetcore-11.0` content may describe APIs absent from an older TFM.
- No performance figures are quoted here. Measure in the target environment.
