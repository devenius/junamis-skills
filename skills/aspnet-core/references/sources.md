# Sources

All sources were opened on **2026-12-08**. Versions are orientation points; always discover the project's installed SDK, TFM, ASP.NET Core and EF Core versions from `global.json`, `*.csproj`, `Directory.Packages.props` and `dotnet --info`.

## Version register

| Component | Verified fact | Source |
|---|---|---|
| .NET 11 | STS, released 2026-11-10, latest patch 11.0.0, supported until 2028-11-14 | .NET support policy |
| .NET 10 | LTS, released 2025-11-11, latest patch 10.0.15, supported until 2028-11-14 | .NET support policy |
| .NET 8, .NET 9 | End of support 2026-11-10 | .NET support policy |
| ASP.NET Core | Ships with the matching .NET release; documentation version selector `aspnetcore-11.0` | ASP.NET Core docs |
| EF Core 11 | Requires the .NET 11 SDK to build and .NET 11 runtime to run | EF Core 11 what's new |

## Primary sources

| Source | URL | Version/date | Used for |
|---|---|---|---|
| .NET and .NET Core Support Policy | https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core | Last updated 2026-11-10 | Release dates, LTS/STS distinction, end-of-support dates |
| ASP.NET Core middleware | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0 | Updated 2026-12-03 | Pipeline semantics, automatic `WebApplication` middleware, ordering table |
| Configuration in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-11.0 | Updated 2026-12-03 | Provider precedence, `__` separator, host versus app configuration |
| Integration tests in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests?view=aspnetcore-11.0 | Updated 2026-12-03 | `WebApplicationFactory<Program>`, `WithWebHostBuilder`, test configuration sources |
| What's new in ASP.NET Core in .NET 11 | https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0 | Updated 2026-11-23 | Version-specific ASP.NET Core changes, including automatic CSRF middleware |
| EF Core releases and planning | https://learn.microsoft.com/en-us/ef/core/what-is-new/ | Page updated 2025-11-20 | Stable release alignment with .NET; EF Core 10 targets .NET 10 |
| What's New in EF Core 11 | https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew | Updated 2026-08-10 | EF11 .NET 11 requirement and provider changes |

## Caveats

- The EF Core release index was last updated before the .NET 11 GA; it lists EF Core 10 as the current stable release and EF Core 11 as planned. The .NET support policy is the authority for .NET 11 availability. Confirm the exact EF Core patch version from NuGet or the project's package lock.
- Documentation pages carry a version selector. A page viewed at `aspnetcore-11.0` can describe APIs unavailable on an older TFM; check the project before quoting a default.
- This register records pages actually opened during authoring. Do not cite it as evidence for a claim that was not checked.
