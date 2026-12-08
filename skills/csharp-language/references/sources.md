# Sources

All pages were opened on **2026-12-08**. Versions are as stated by the page at that date.

| Topic | Source | Version / fact at check date | Caveat |
|---|---|---|---|
| Nullable reference types | https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/null-safety/nullable-reference-types | Compile-time only; annotations, flow analysis, attributes; `<Nullable>enable</Nullable>` | Does not add runtime checks |
| Language versioning | https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning | TFM-to-default table; C# 15 needs .NET 11+, 14 needs .NET 10+, 13 needs .NET 9+ | Newer-than-TFM is unsupported |
| C# history | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history | Records (9), raw strings (11), collection expressions (12), `params` collections and `Lock` (13), extension members and `field` (14), union types and closed hierarchies (15) | A feature may need runtime support |
| C# 15 | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 | Released November 2026; default for `net11.0`; memory safety is preview | Preview guidance is not production advice |
| C# 14 | https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14 | Released November 2025; supported on .NET 10 | Span conversions and extension members are C# 14 |
| `ValueTask<TResult>` | https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.valuetask-1 | Await once; do not call `AsTask` twice or read `Result` early; `Task` remains the default choice | The struct is larger than a `Task` reference |
| `Memory<T>`/`Span<T>` guidelines | https://learn.microsoft.com/en-us/dotnet/standard/memory-and-spans/memory-t-usage-guidelines | `Span<T>` is stack-only; `Memory<T>` for async; owner/consumer/lease model | Rule numbers are the page's own |
| Deferred execution | https://learn.microsoft.com/en-us/dotnet/standard/linq/deferred-execution-lazy-evaluation | LINQ defers evaluation; some operators buffer eagerly | The page is in the LINQ-to-XML section but the model is general |

## Version anchors

- C# 15 (.NET 11) and C# 14 (.NET 10) are the current releases at the check date; C# 13 (.NET 9) and C# 12 (.NET 8) remain common in existing projects.
- The project's effective version must be read from the TFM and `LangVersion`, not from this table.

## Not verified

- Any specific analyzer rule ID or severity: read `.editorconfig` and the analyzer package version.
- Any third-party library's annotations: check the package and its documentation.
