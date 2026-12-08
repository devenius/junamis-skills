# Sources

All pages below were opened on **2026-12-08**. Versions are the ones stated by the page at that date; re-check before relying on a number.

| Topic | Source | Version / fact at check date | Caveat |
|---|---|---|---|
| Supported releases | https://learn.microsoft.com/en-us/dotnet/core/releases-and-support | .NET 11 (STS) and .NET 10 (LTS) currently supported, both to November 2028 | Only these two are listed as supported; an older TFM may still build |
| Default language version per TFM | https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning | `net11.0` → C# 15; `net10.0` → C# 14; `net9.0` → C# 13; `net8.0` → C# 12; `netstandard2.0` → C# 7.3 | Using a newer C# version than the TFM supports is unsupported |
| `LangVersion` configuration | https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/configure-language-version | Numeric values, `preview`, `latest`, `latestMajor`/`default` | `latest` changes with the installed compiler; avoid in production |
| C# feature history | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history | Records (9), file-scoped namespaces (10), raw strings (11), collection expressions (12), `params` collections and `Lock` (13), extension members and `field` (14), union types and closed hierarchies (15) | A feature may also need runtime or library support |
| C# 15 | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 | Released November 2026; default for `net11.0`; memory safety is preview-only | Preview features are not production advice |
| C# 14 | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14 | Released November 2025; supported on .NET 10 | Extension members and span conversions need C# 14 |
| Nullable reference types | https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/null-safety/nullable-reference-types | Compile-time only; `<Nullable>enable</Nullable>`; annotations plus flow analysis | Does not change runtime behaviour |
| GC configuration | https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector | Workstation is the standalone default; `System.GC.Server`, `System.GC.Concurrent`, heap limits | Hosted apps may choose a different default |

## Version anchors

- **.NET 11** is the current STS release (November 2026); **.NET 10** is the current LTS release (November 2025). Both are supported until November 2028.
- **C# 15** ships with .NET 11 and is the default for `net11.0`; **C# 14** is the default for `net10.0`.
- The repository under work may target any of these or an older TFM. Discovery from `TargetFramework(s)`, `global.json` and `dotnet --info` always wins over these anchors.

## Not verified

- The exact installed SDK patch version: it must be read from `dotnet --info` in the target environment.
- Any package version used by a specific project: read the project file or lock file.
