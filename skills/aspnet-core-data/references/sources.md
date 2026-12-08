# Sources

All sources opened **2026-12-08**. Confirm the project's EF Core, provider and database versions before quoting an API or default.

| Source | URL | Version/date | Used for |
|---|---|---|---|
| EF Core releases and planning | https://learn.microsoft.com/en-us/ef/core/what-is-new/ | Page updated 2025-11-20 | Stable releases and .NET alignment; EF Core 10 targets .NET 10 |
| What's New in EF Core 11 | https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew | Updated 2026-08-10 | EF11 requires the .NET 11 SDK/runtime; migrations and provider changes |
| Efficient Querying | https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying | Updated 2026-12-02 | Indexes, projection, pagination, cartesian explosion, lazy loading, tracking, raw SQL, async |
| Migrations Overview | https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/ | Updated 2026-08-11 | Migration creation, history table, deployment guidance |
| .NET and .NET Core Support Policy | https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core | Updated 2026-11-10 | .NET 11 STS / .NET 10 LTS dates |

## Version register

- .NET 11: STS, released 2026-11-10, supported until 2028-11-14.
- .NET 10: LTS, released 2025-11-11, supported until 2028-11-14.
- EF Core 11 requires .NET 11; EF Core 10 aligns with .NET 10.

## Caveats

- The EF Core release index was updated before .NET 11 GA and still lists EF Core 10 as current. Confirm the exact EF Core patch from NuGet or the package lock.
- Migration SQL, concurrency tokens and type mappings differ by provider (PostgreSQL/Npgsql, SQL Server, SQLite) and by database version. Provider documentation is authoritative for those details.
- No benchmark or query timing is claimed in this skill. Measure in the target environment.
