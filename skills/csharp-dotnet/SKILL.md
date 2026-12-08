---
name: csharp-dotnet
description: "Use for .NET project and runtime plumbing in a C# repository: csproj and props files, target frameworks and multi-targeting, NuGet restore and central versions, Generic Host with dependency injection and configuration, trimming and Native AOT, single-file publishing and deployment packaging. Applies when the symptom is a build, restore, hosting or published-artifact problem rather than a language or hot-path question."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: csharp
  category: languages
  kind: capability
---

# .NET project, hosting and deployment

## Purpose and activation

Make a C# codebase build reproducibly, compose its services correctly and package into the artifact that actually runs. This skill owns the MSBuild and SDK layer, package resolution, the Generic Host (dependency injection, configuration, logging, options), and the publish path (trimming, Native AOT, single file, RID-specific output).

The outcome is evidence-backed: a restore that works from the committed sources, a TFM decision that matches the runtime, a service graph with valid lifetimes, and a published artifact tested in its target shape. Version-dependent behaviour is confirmed from the project and the installed SDK, never assumed.

Activate for:

- a `csproj`, `Directory.Build.props`, `global.json`, `NuGet.config` or lock-file change;
- choosing or reconciling target frameworks, RIDs or runtime settings;
- restore, build or publish failures, including trim and AOT warnings;
- dependency injection lifetime bugs, missing registrations or startup validation;
- configuration precedence, options binding or environment-specific settings;
- packaging a library for NuGet or an app for a container or self-contained deployment.

## When not to use

- **Nullability, records, patterns, generics, LINQ or async semantics:** use `csharp-language`.
- **Allocation, GC-mode, span or benchmarking work:** use `csharp-performance`; this skill owns only the build and runtime settings those measurements depend on.
- **Web routing, middleware, authentication or a framework feature:** use `aspnet-core` or `aspnet-core-*`.
- **Database schema, query or transaction design:** use `database-*` or `orm-patterns` (planned).
- **Pipeline, container orchestration or rollout:** use `devops-*`.
- **A breakthrough that needs package vulnerability triage:** pair with `security-supply-chain`.
- **General refactoring or review discipline:** use `software-engineering` or `software-engineering-code-review`.

## Project discovery

Collect facts before editing. Record them so later claims can cite them.

| Area | Evidence |
|---|---|
| SDK | `dotnet --info`, `dotnet --list-sdks`, `global.json` (`sdk.version`, `rollForward`) |
| TFM | `TargetFramework`/`TargetFrameworks`, per-TFM conditions, `Directory.Build.props` |
| Language | Effective `LangVersion`, `Nullable`, `ImplicitUsings` |
| Packages | `PackageReference`, `Directory.Packages.props`, `packages.lock.json`, `NuGet.config`, private feeds |
| Hosting | `Program.cs`, `Host.CreateApplicationBuilder`, service registrations, `appsettings*.json`, user secrets presence (never values) |
| Publish | `RuntimeIdentifier(s)`, `SelfContained`, `PublishAot`, `PublishTrimmed`, `PublishSingleFile`, `InvariantGlobalization`, container base image |
| Verification | The exact CI commands and their current result on an unmodified tree |

At the 2026-12-08 check, .NET 11 (STS) and .NET 10 (LTS) are the supported releases; C# 15 is the default for `net11.0` and C# 14 for `net10.0`. Read the actual TFM from the project rather than assuming either.

## Workflow

1. **State the artifact and its consumer.** A library on a feed, a container image, a native binary or a desktop app implies different constraints.
2. **Discover.** Complete the table. Run `dotnet restore` then a Release build and test to capture a baseline.
3. **Classify.** Project/build, hosting/DI/configuration, or publish/deployment. Keep the classes separate.
4. **Choose the smallest change.** Prefer one property, one package version or one registration over a project-wide rewrite. Use central package management if the repository does.
5. **Respect TFM compatibility.** Multi-target when a library must serve older consumers; use conditional `ItemGroup`/`PropertyGroup` rather than raising every TFM.
6. **Validate the graph.** In development, scope validation catches captive dependencies and scoped-from-root resolution at startup.
7. **Publish and run the artifact.** Trimmed/AOT output must be tested, not just built. Confirm the runtime, globalization and content files it needs.
8. **Report.** SDK, TFM, package versions, configuration order, publish settings, commands run, results and remaining risk.

## Decision points

| Decision | Default | Change only when |
|---|---|---|
| TFM | Match the installed, supported runtime (LTS for stability) | A dependency, platform or runtime feature requires another |
| Single vs multi-target | Single TFM for apps | A shared library serves consumers on older frameworks |
| SDK pin | `global.json` with `latestPatch` | CI needs a wider or narrower roll-forward |
| Package versions | Central management | A project legitimately needs an isolated version |
| DI lifetime | Scoped for request state, singleton for stateless services | Ownership or concurrency proves otherwise |
| Configuration source | Environment variables in deployment | The platform provides a managed secret store |
| Publish mode | Framework-dependent unless a host constraint exists | Startup, size or JIT restrictions justify self-contained/AOT |
| Trimming/AOT | Off until warnings are resolved | The artifact has been tested in that shape |
| GC mode | Host default | A measurement shows a problem the mode addresses |

Record the decision and its reason; an undocumented override becomes folklore.

## Correctness, security and operations

- **Pin the SDK.** `global.json` makes local and CI builds comparable. A newer SDK can change analyzers, defaults and workload resolution.
- **TFM is a compatibility promise.** `netstandard2.0` serves old consumers but limits language and library features; `net11.0` is current but excludes older hosts. Multi-target deliberately.
- **Centralise package versions.** One version per package across the repository avoids diamond conflicts; commit the lock file if the repository uses locked mode.
- **DI lifetimes:** singleton lives for the process, scoped for a request or explicit scope, transient per resolution. A singleton holding a scoped or transient `IDisposable` is a captive dependency.
- **Configuration order matters.** With `Host.CreateApplicationBuilder`, later providers win: command line, environment variables, development secrets, `appsettings.{Environment}.json`, `appsettings.json`, chained configuration. Never log values from secret sources.
- **Secret hygiene.** Environment variables or a secret store in deployment; user secrets for local development only; never commit credentials or connection strings.
- **Trimming is a correctness risk.** Reflection, serialisation and dynamic loading can break silently. Treat every trim warning as a possible runtime failure until proven otherwise.
- **Native AOT has hard limits.** No dynamic loading, no runtime code generation, no C++/CLI, and it implies trimming and single-file; verify each dependency against these limits.
- **Suppress warnings narrowly.** A `NoWarn` or `RuntimeHostConfigurationOption` needs a comment and an owner; blanket suppression hides real failures.
- **Deployment settings are behaviour.** GC mode, globalization-invariant mode, heap limits and readiness all change production behaviour; record them.

Version-dependent notes: keyed DI services require .NET 8+; `GetKeyedService` with `KeyedService.AnyKey` throws from .NET 10; `ConfigurationIgnoreAttribute` is available in .NET 11; `IsAotCompatible` assembly metadata exists from .NET 10; DATAS is enabled by default from .NET 9. Confirm the runtime version before relying on any of these.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Restore differs from CI | Missing feed, credential or lock file | Compare `NuGet.config`; use locked mode; remove local sources |
| TFM and package incompatible | NU1202 or missing type at runtime | Adjust TFM, package version or multi-target |
| SDK drift | Build behaves differently on another machine | Add or tighten `global.json` |
| Captive dependency | Scoped service injected into singleton | Enable scope validation; fix lifetime or introduce a scope |
| Configuration ignored | Wrong provider order or environment name | Log the provider list; test each environment name |
| Trim/AOT crash after publish | IL2xxx/IL3xxx warnings ignored | Annotate, preserve or replace the dynamic path; re-test the published artifact |
| Native AOT build fails | Missing C/C++ toolchain or unsupported package | Install prerequisites; drop AOT for that project if unsupported |
| Container runs but is huge or slow | Wrong base image, no trimming, invariant globalization missing culture | Choose the image deliberately; measure size and startup |
| Local package path leaks | `ProjectReference` or local feed in a release | Remove or gate it; build from committed sources |

If the SDK, runtime, RID or native toolchain is unavailable, stop and report the blocker with the exact command. Never claim restore, build, publish or a container run succeeded when it did not.

## Verification and completion criteria

```bash
dotnet --info
dotnet restore --locked-mode          # if a lock file is committed
dotnet build -c Release
dotnet test -c Release --no-build
dotnet publish <project> -c Release -r <rid> --self-contained
# run the published artifact, not only the project
```

For a library: `dotnet pack -c Release` and inspect the `.nupkg` contents. For a container: build the image and start it with the production environment variables absent, then with them present.

Complete when:

- the SDK, TFM(s), package sources and publish settings are recorded;
- restore is reproducible from committed files;
- the service graph validates and the configuration order is stated;
- the published artifact starts in its target shape, or the missing platform is named;
- trim/AOT warnings are resolved or explicitly justified;
- every command is marked passed, failed or not run.

## Related first-party skills

- `csharp` — family entry for a mixed task or when the concern is not yet identified.
- `csharp-language` — the compiler semantics behind the project settings, especially nullability and async.
- `csharp-performance` — allocation/GC measurement once the build and hosting settings are known.
- `aspnet-core` and `aspnet-core-*` (ready) — the web host, middleware and framework configuration layered on the Generic Host.
- `database`, `database-*` (ready), `orm-patterns` (planned) — data access behind the DI graph.
- `devops` and `devops-*` (ready) — pipelines, containers and rollouts around the artifact.
- `security`, `security-supply-chain`, `security-secrets` (ready) — package provenance, credentials and secret handling.
- `testing`, `testing-*` (ready) — integration and regression strategy for the published artifact.
- `software-engineering`, `software-engineering-dependency-management` (ready) — general change discipline and dependency policy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry for .NET tooling at the check date. Official .NET, MSBuild, NuGet and hosting documentation are the authorities; no external skill is installed or copied.

## Sources

- .NET releases and support (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/releases-and-support
- Language versioning and TFM defaults (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning
- Dependency injection in .NET, including lifetimes, constructor selection and scope validation (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection
- Configuration in .NET, including provider precedence and binding (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/extensions/configuration
- Native AOT deployment overview, prerequisites and limitations (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/
- Trim self-contained applications (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/deploying/trimming/trim-self-contained
- Create a NuGet package (checked 2026-12-08): https://learn.microsoft.com/en-us/nuget/create-packages/creating-a-package
- GC configuration settings (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector

## Reference map

| File | Load when |
|---|---|
| [Project files and build](references/project-and-build.md) | Editing csproj/props, choosing TFMs, resolving NuGet or restore issues |
| [Hosting, DI and configuration](references/hosting-di-configuration.md) | Designing the Generic Host, service lifetimes, options and configuration precedence |
| [Trimming, AOT and packaging](references/trimming-aot-deployment.md) | Publishing trimmed, single-file or Native AOT output, or packing a NuGet/container artifact |
| [Failure modes](references/failure-modes.md) | Diagnosing restore, TFM, DI, configuration or publish symptoms |
| [Sources](references/sources.md) | Checking which page and version supports a claim |
