# Version-gated features

C# ships a new language version with each .NET release. A feature is usable only when the effective language version includes it, and sometimes only when the runtime or library provides supporting types. Check both.

## Language version by target

| Target | Default C# |
|---|---|
| `net11.0` | 15 |
| `net10.0` | 14 |
| `net9.0` | 13 |
| `net8.0` | 12 |
| `net7.0` | 11 |
| `net6.0` | 10 |
| `netstandard2.0` | 7.3 |
| .NET Framework | 7.3 |

The compiler can support a newer version than the TFM, but using it is unsupported. `LangVersion` overrides the default; `latest` and `preview` depend on the installed compiler and are not production settings.

## Feature table

| Feature | C# | Runtime / library note |
|---|---|---|
| Nullable reference types | 8 | Needs annotated libraries for full value |
| Records and `init` | 9 | Compiler feature; older targets may need a supporting type |
| Top-level statements, file-scoped namespaces | 9–10 | Compiler-level |
| Raw string literals, required members, generic math | 11 | Generic math needs `INumber<T>` and static abstract members |
| Collection expressions, primary constructors, inline arrays | 12 | Collection expressions need the collection types |
| `params` collections, `Lock`, ref-struct interfaces, partial properties | 13 | `System.Threading.Lock` needs the matching runtime |
| Extension members, `field`-backed properties, span conversions, null-conditional assignment | 14 | Supported on .NET 10+ |
| Union types, closed hierarchies, extension indexers, labeled `break`/`continue`, collection expression arguments | 15 | Supported on .NET 11+; memory safety is preview-only |

The compiler reports the version as the TFM default unless overridden. To see the actual value, the documented trick is `#error version`, which makes the compiler emit CS8304 with its version and the selected language version.

## Decision rules

1. Read `TargetFramework(s)` and `LangVersion` from the project; do not assume the newest.
2. Check the feature in the table and in the C# release notes for the exact version.
3. Check the runtime: a language feature that relies on a runtime capability (default interface methods, static abstract members, `Lock`) fails or behaves differently on an older runtime.
4. If the feature is unavailable, choose: raise the TFM deliberately (in `csharp-dotnet`), multi-target, or rewrite with an older construct. Do not set `latest`.
5. Preview features are for evaluation only; they may change or require preview runtime components.

## Deprecations and breaking changes

Each release has compiler breaking changes. When raising a language version, build the whole solution and read new warnings rather than suppressing them. A behaviour change in overload resolution or nullable analysis can surface as new warnings, not errors.
