# Sources

All pages were opened on **2026-12-08**. Numbers are as stated by the page at that date.

| Topic | Source | Version / fact at check date | Caveat |
|---|---|---|---|
| .NET releases and support | https://learn.microsoft.com/en-us/dotnet/core/releases-and-support | .NET 11 (STS) and .NET 10 (LTS) supported, both to November 2028 | Older TFMs may build but be unsupported |
| TFM language defaults | https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning | `net11.0` → C# 15; `net10.0` → C# 14; `net8.0` → C# 12 | `LangVersion` can override, but newer-than-TFM is unsupported |
| Dependency injection | https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection | Built-in container, lifetimes, constructor selection, scope validation, keyed services | The page's examples target current .NET |
| Configuration | https://learn.microsoft.com/en-us/dotnet/core/extensions/configuration | Provider precedence, binding rules, `ConfigurationIgnoreAttribute` from .NET 11 | Precedence is for `Host.CreateApplicationBuilder` |
| Native AOT | https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ | `PublishAot`, RID required, prerequisites and limitations | Platform support differs by RID |
| Trimming | https://learn.microsoft.com/en-us/dotnet/core/deploying/trimming/trim-self-contained | `PublishTrimmed`, self-contained only, supported since .NET 6 | Reflection can break at runtime |
| NuGet packaging | https://learn.microsoft.com/en-us/nuget/create-packages/creating-a-package | Package layout, identifier/version rules, `.nuspec` role | The page focuses on non-SDK projects; SDK projects use `dotnet pack` |
| GC configuration | https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector | Workstation default for standalone apps; server GC opt-in; DATAS default from .NET 9 | Hosted apps may choose differently |

## Version anchors

- .NET 11 (STS, November 2026) and .NET 10 (LTS, November 2025) are supported at the check date.
- C# 15 is the default for `net11.0`; C# 14 for `net10.0`.
- The installed SDK patch is environment-specific and must be read from `dotnet --info`.

## Not verified

- Exact package versions referenced by any project: read the project or lock file.
- Whether a specific third-party package is trim- or AOT-compatible: check its documentation and the publish warnings.
