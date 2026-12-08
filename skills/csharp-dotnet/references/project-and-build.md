# Project files and build

## What a modern project file is

An SDK-style `csproj` imports a workload SDK (`Microsoft.NET.Sdk`, `Microsoft.NET.Sdk.Web`, `Microsoft.NET.Sdk.Worker`) and describes the project declaratively. The SDK supplies defaults; your file should override only what differs from them.

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  </PropertyGroup>
</Project>
```

Do not hand-write what the SDK already generates: `obj/` contents, assembly info, default item globs. Use the property or item instead.

## TFM decisions

- **Application**: pick the runtime the deployment actually has. `net10.0` (LTS) for stability; `net11.0` (STS) for current features. Both are supported at the 2026-12-08 check.
- **Library**: target the oldest framework you must serve, often `netstandard2.0`, and add a modern TFM for analyzers and APIs: `<TargetFrameworks>netstandard2.0;net8.0;net10.0</TargetFrameworks>`. Multi-targeting is a compatibility promise, not free: condition code with `#if`.
- **Platform-specific**: append the platform (`net10.0-windows`) only when the project needs it.
- **Language version**: follows the TFM by default. Raise it only with a reason and a check that the runtime and library support the feature.

## Layout

- `Directory.Build.props` for shared properties, `Directory.Packages.props` for central package versions, `Directory.Build.targets` for shared targets.
- `global.json` pins the SDK:
  ```json
  { "sdk": { "version": "11.0.100", "rollForward": "latestPatch" } }
  ```
  Use the installed version; the example is a shape, not a fact about your machine.
- Solution files group projects; they do not affect build semantics of each project.

## NuGet

- `PackageReference` with an explicit version, or a version from `Directory.Packages.props` (`ManagePackageVersionsCentrally`).
- `packages.lock.json` makes restore deterministic; `dotnet restore --locked-mode` fails if the graph drifts.
- `NuGet.config` lists sources. Keep private feeds out of the repository or reference them by name with credentials from the environment.
- Avoid mixing `packages.config` with `PackageReference`.
- `dotnet list package --vulnerable` and `--outdated` need a network; report if unavailable.

## Runtime settings

| Property | Effect | Caution |
|---|---|---|
| `RuntimeIdentifier` | self-contained target | one deployment per RID |
| `SelfContained` | bundles the runtime | larger artifact |
| `PublishTrimmed` | removes unused IL | self-contained only; reflection risk |
| `PublishAot` | ahead-of-time native build | implies trim and single file; toolchain required |
| `PublishSingleFile` | one executable | extraction and size tradeoffs |
| `InvariantGlobalization` | no culture data | breaks culture-specific formatting; verify date, number and collation needs |
| `ServerGarbageCollection` | server GC | may hurt many small processes; measure |

## Build hygiene

- Keep warnings visible; fix them or suppress individually with a comment.
- Enable analyzers (`EnableNETAnalyzers`, `AnalysisLevel`) deliberately; a new SDK may raise the default level.
- Use `-warnaserror` in CI if the project is clean.
- Build `Release` for any performance or publish claim.
- Do not commit `bin/`, `obj/` or local package caches.
