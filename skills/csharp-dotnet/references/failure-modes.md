# Failure modes

## Restore and build

| Symptom | Cause | Recovery |
|---|---|---|
| NU1101/NU1301 | Package or feed not found; missing credential | Check `NuGet.config` sources and credentials; do not paste secrets into logs |
| NU1605 downgrade | Version conflict | Centralise versions; inspect the dependency graph |
| NU1202 | Package does not support the TFM | Choose another package version or TFM |
| Works locally, fails in CI | SDK drift, local feed, cached package | Pin the SDK; use locked restore; clear machine-local sources |
| `CS8xxx` for a newer feature | TFM or `LangVersion` too old | Decide deliberately: lower the feature or raise the TFM |
| Analyzer errors after SDK update | New default analysis level | Pin the SDK or set `AnalysisLevel` explicitly |

## Hosting and DI

| Symptom | Cause | Recovery |
|---|---|---|
| `InvalidOperationException` resolving a service | Missing registration or unresolvable constructor | Register the dependency or fix the constructor |
| Scoped service in a singleton | Captive dependency | Create a scope or change the lifetime; enable scope validation |
| Configuration value ignored | Provider order or wrong environment name | Log the provider list; test the environment name |
| Options null at runtime | Section missing or not validated | Bind with `ValidateOnStart`; fail fast |
| Background service disposes early | Scoped services injected into a hosted service | Inject `IServiceScopeFactory` and create a scope |
| Startup succeeds, first request fails | `ValidateOnBuild` not enabled | Enable build-time validation in development |

## Publish and deployment

| Symptom | Cause | Recovery |
|---|---|---|
| Runs with `dotnet run`, crashes when published | Trimmed member, missing content, wrong RID | Read publish warnings; test the artifact; add annotations or content |
| IL2026/IL3050 warnings | Reflection or dynamic code is not trim/AOT safe | Replace with source generation or annotate; never blanket-suppress |
| Native AOT link error | Missing C/C++ toolchain or unsupported library | Install prerequisites; exclude the project from AOT if unsupported |
| Container starts but formatting is wrong | Invariant globalization without culture support | Remove invariant mode or accept the limitation explicitly |
| Huge image | Wrong base image or no trimming | Choose a deliberate base; measure size |
| App cannot find `appsettings.json` | Content not copied or wrong working directory | Set `CopyToOutputDirectory` or configure the base path |
| Different behaviour in production | GC mode, environment name, heap limit | Compare configuration between environments |

## Reporting

When a tool or platform is unavailable, report the exact command, the expected prerequisite and what was not verified. Do not claim that a publish, container run or restore succeeded if it was not executed.
