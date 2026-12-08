# Toolchain and version discovery

Record evidence before advising. This file gives the commands and the interpretation rules.

## Commands

```bash
dotnet --info                 # OS, runtime, SDK, environment
dotnet --list-sdks            # installed SDKs and feature bands
dotnet --list-runtimes        # installed runtime versions
dotnet --version              # SDK selected by global.json, if present
cat global.json               # pin and rollForward policy
dotnet build -c Release       # baseline
dotnet test -c Release        # baseline
```

Read the project files for `TargetFramework(s)`, `LangVersion`, `Nullable`, `ImplicitUsings`, `PublishAot`, `PublishTrimmed`, `ServerGarbageCollection`, `InvariantGlobalization` and package references. Check `Directory.Build.props`, `Directory.Packages.props` and `NuGet.config` before assuming a value.

To confirm the language version the compiler is actually using, the documented trick is to place `#error version` in a file: the compiler reports CS8304 with its version and the selected language version. Remove it afterwards.

## TFM to default language version

The default follows the target framework. Using a newer language version than the TFM supports is unsupported.

| Target | Default C# version |
|---|---|
| `net11.0` (.NET 11) | C# 15 |
| `net10.0` (.NET 10) | C# 14 |
| `net9.0` (.NET 9) | C# 13 |
| `net8.0` (.NET 8) | C# 12 |
| `net7.0` | C# 11 |
| `net6.0` | C# 10 |
| `net5.0` | C# 9 |
| .NET Core 3.x | C# 8 |
| .NET Core 2.x | C# 7.3 |
| `netstandard2.1` | C# 8 |
| `netstandard2.0` / `1.x` | C# 7.3 |
| .NET Framework (all) | C# 7.3 |

`LangVersion` overrides the default. Numeric values are stable; `latest`, `latestMajor`/`default` and `preview` depend on the installed compiler. Production projects should use a numeric version or the TFM default.

## Runtime selection

- **Framework-dependent**: the app needs a compatible .NET runtime on the host. `runtimeconfig.json` records the TFM and framework name.
- **Self-contained**: the runtime ships with the app; a RID is required. Larger artifact, fewer host assumptions.
- **Roll-forward**: patch roll-forward is automatic; major roll-forward is not by default. Check the configured policy before assuming which runtime a deployment uses.
- **Container**: the base image's runtime, ICU and globalization mode are part of the behaviour (`DOTNET_SYSTEM_GLOBALIZATION_INVARIANT`), not just the OS.
- **GC mode**: hosted apps often inherit server GC from the host; standalone apps default to workstation GC. Confirm from configuration rather than assuming.

Supported releases at the 2026-12-08 check: .NET 11 (STS) and .NET 10 (LTS). An older TFM can still build, but it may be out of support; say so instead of treating it as current.

## Nullable posture

| Setting | Meaning |
|---|---|
| `enable` | Annotations and warnings on. |
| `annotations` | Annotations only; no warnings. |
| `warnings` | Warnings only; no annotations. |
| `disable` | Neither. |

Record the setting per project, any `#nullable` directives, whether warnings are errors, and whether the project's public API is annotated. An unannotated dependency means the compiler cannot help across that boundary.

## What to write down

Before changing code, record: SDK version and feature band, TFM(s), effective language version, runtime and RID, nullable posture, package source state, the exact build/test command and its current result. Every later claim should point back to one of these facts.
