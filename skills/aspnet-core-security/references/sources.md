# Sources

All sources opened **2026-12-08**. Confirm the project's TFM and authentication package versions before quoting an option or default.

| Source | URL | Version/date | Used for |
|---|---|---|---|
| Prevent Cross-Site Request Forgery (XSRF/CSRF) attacks in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-11.0 | Updated 2026-12-04 | Token antiforgery, .NET 11 automatic CSRF middleware, CORS trust, opt-out, `SameSite` |
| Enable Cross-Origin Requests (CORS) in ASP.NET Core | https://learn.microsoft.com/en-us/aspnet/core/security/cors?view=aspnetcore-11.0 | Updated 2026-12-04 | Policy options, credentials rules, preflight, middleware order |
| ASP.NET Core middleware | https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0 | Updated 2026-12-03 | Authentication, authorization and antiforgery ordering |
| What's new in ASP.NET Core in .NET 11 | https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0 | Updated 2026-11-23 | Automatic CSRF protection and related changes |
| .NET and .NET Core Support Policy | https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core | Updated 2026-11-10 | .NET 11 STS / .NET 10 LTS dates |

## Version register

- .NET 11: STS, released 2026-11-10, supported until 2028-11-14.
- .NET 10: LTS, released 2025-11-11, supported until 2028-11-14.

## Caveats

- Authentication, Identity and antiforgery options change between majors; the documentation version selector must match the project TFM.
- OIDC flow and token-lifetime recommendations come from the `authentication*` skills, not from this source table.
- No security property is claimed as tested here; the evaluation cases describe what should be verified.
