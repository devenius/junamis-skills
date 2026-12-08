---
name: csharp
description: "Use when a C# or .NET task is broad or mixed: the SDK, target framework, language version, runtime or nullable posture is unclear, or the failure could belong to the language, the .NET build/hosting layer or performance. Family entry point that discovers the toolchain and project shape, applies cross-cutting C# rules, and routes to csharp-language, csharp-dotnet or csharp-performance without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: csharp
  category: languages
  kind: language
---

# C# and .NET

## Purpose and activation

Use this family to build and maintain C# applications whose behaviour can be reproduced from the project file, SDK, target framework and command line. It owns the connections usually learned separately: the language model (nullability, generics, records, patterns, async), the .NET build and hosting layer (TFMs, NuGet, dependency injection, configuration, trimming, deployment), and the performance model (allocations, GC, spans, benchmarking).

The outcome is a scoped decision or change that names the SDK, target framework (TFM), language version and runtime, selects the matching capability, and is verified with the project's own `dotnet` commands. Never assume an API, flag or default from memory; discover it from the repository and the installed toolchain.

Activate when:

- the task names C# or .NET but not a specific concern ("review this service", "make this idiomatic");
- several concerns interact, such as a nullable warning that is really a bad API contract, or a memory spike caused by an async pattern;
- a new project, TFM, solution layout or deployment mode must be chosen;
- the same symptom could be language, build/hosting or performance (works locally, fails in publish; compiles, but allocates);
- a review must separate a compiler guarantee from a runtime or deployment assumption.

Deactivate once the task resolves to one concern; load that capability directly rather than carrying the whole family.

## When not to use

- **Nullability, records, pattern matching, generics, LINQ, async/await or `ValueTask`:** use `csharp-language`.
- **Project files, TFMs, NuGet, hosting, dependency injection, configuration, trimming, Native AOT or packaging:** use `csharp-dotnet`.
- **Allocations, GC modes, `Span<T>`, pooling, benchmarking or profiling:** use `csharp-performance`.
- **HTTP routing, middleware, minimal APIs, controllers, auth or a web framework:** use `aspnet-core` or an `aspnet-core-*` capability.
- **Schema, query plans, transactions or migrations:** use `database` or a `database-*` capability; use `orm-patterns` (planned) for EF Core-style mapping decisions.
- **Container platform, pipeline or rollout:** use `devops` or a `devops-*` capability.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with the reliability skills first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| SDK | `dotnet --info`; `dotnet --list-sdks`; `dotnet --list-runtimes`; `global.json` (`sdk.version`, `rollForward`); installed SDK feature band. |
| Target frameworks | `TargetFramework` / `TargetFrameworks` in each project; `Directory.Build.props`; per-TFM `#if` symbols; which TFM CI actually builds. |
| Language version | Effective `LangVersion` (unset, numeric, `latest`, `latestMajor`, `preview`); the default implied by each TFM. Never set `latest` for production. |
| Runtime | Framework-dependent or self-contained; runtime identifier (RID); `runtimeconfig.json` properties; roll-forward policy; container base image. |
| Nullable posture | `<Nullable>` (`enable`, `annotations`, `warnings`, `disable`); `#nullable` directives; warnings-as-errors; public vs internal annotations. |
| Dependencies | `PackageReference` versions, `Directory.Packages.props` central versions, `packages.lock.json`, private feeds, `NuGet.config`. |
| Build | `dotnet build`, `dotnet test`, `dotnet publish` commands used in CI; analyzers (`EnableNETAnalyzers`, `AnalysisLevel`); current result on an unmodified tree. |
| Acceptance | The observable guarantee: a build warning removed, a failing test, a smaller published artifact, a measured allocation drop, a service that starts in the target image. |

Version facts checked 2026-12-08: .NET 11 (Standard Term Support) and .NET 10 (Long Term Support) are the supported releases; C# 15 is the default for `net11.0` and C# 14 for `net10.0`. The full TFM-to-language table is in `references/discovery.md`. Do not assume either SDK is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator and how it will be observed.
2. **Discover the toolchain and project.** Complete the table above. Capture a baseline build and test with the project's own commands before editing.
3. **Classify the problem.** Use the selection table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in C#.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, build and performance changes separate where possible so each can be verified.
6. **Verify at the real edge.** Build and test with the recorded SDK and TFM, publish the real artifact when deployment is in scope, and measure only when the question is performance.
7. **Report.** State the SDK, TFM, language version and runtime facts, the class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Selection

| Signal | Capability | Typical deliverable |
|---|---|---|
| Compiler semantics: null warnings, generics, records, patterns, LINQ, async state machines | `csharp-language` | Smaller, safer API; explicit null contract; correct `ConfigureAwait`/`CancellationToken`; regression test |
| Build/hosting: TFM mismatch, restore failure, DI lifetime bug, configuration precedence, trim/AOT warnings, packaging | `csharp-dotnet` | Consistent TFM, clean restore, validated service graph, published artifact |
| Hot path: allocations, GC pauses, large strings, async overhead, no baseline | `csharp-performance` | Measured baseline, allocation profile, benchmark, before/after evidence |
| Web application: routing, middleware, auth, request pipeline | `aspnet-core` / `aspnet-core-*` | Delegate the framework decision; keep the C# seam thin |
| Data access: query shape, transaction, migration | `database-*` / `orm-patterns` (planned) | Delegate the data decision; keep the repository boundary clear |
| General engineering: process, review, refactoring | `software-engineering` | Hand off; do not invent a C#-specific cause |

If a child has to be skipped, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **The TFM is the contract.** The default language version follows the target framework, and using a newer language version than the TFM supports is unsupported even if it compiles. Do not raise `LangVersion` to unlock a feature without checking the runtime and library support it needs.
- **Nullable warnings are API documentation.** Treat `enable` as the default for new code; do not silence warnings with `!` where a check, an attribute or a signature change would express the real contract.
- **Async is end to end.** Return `Task`/`Task<T>` by default, flow `CancellationToken` into every cancellable operation, and never block on async work with `.Result` or `.Wait()`.
- **Dispose what owns resources.** `using`/`await using` for anything `IDisposable`/`IAsyncDisposable`; a pooled buffer must be returned exactly once.
- **DI lifetimes are a correctness property.** A singleton must not capture a scoped service; validate the container in development and on startup.
- **Configuration is ordered.** Later providers override earlier ones; never commit secrets, and never log whole configuration sections.
- **Publishing changes behaviour.** Trimming and Native AOT can remove reflection-accessed members; warnings are real risk, not noise.
- **Protect untrusted input.** Validate before conversion, use parameterised queries, bound deserialisation, and never log secrets or full tokens.
- **Measure before optimising.** State the method (BenchmarkDotNet, counters, a trace) and the baseline; a number without a method is not evidence.

Version-dependent advice: collection expressions (C# 12), `params` collections and `Lock` (C# 13), extension members, `field`-backed properties and span conversions (C# 14), union types, closed hierarchies and labeled `break`/`continue` (C# 15) all depend on the language version, and some on the runtime. Confirm both before recommending either.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `LangVersion` newer than the TFM | Build warns or fails, or a runtime feature is missing | Lower `LangVersion` or raise the TFM deliberately; never use `latest` |
| SDK differs from CI | `global.json` mismatch or different feature band | Pin the SDK in `global.json`; record the SDK used for evidence |
| Restore works on one machine only | Private feed or local package source | Record `NuGet.config` sources; commit the lock file; remove machine-local paths |
| Works in `dotnet run`, fails after publish | Trim/AOT removed a reflected member | Read trim/AOT warnings; annotate or preserve the member; test the published artifact |
| Nullable warnings suppressed wholesale | `<Nullable>disable</Nullable>` or many `!` | Enable per project, fix the contract, keep suppressions local and justified |
| DI bug seen only under load | Captive dependency or scoped-from-root resolution | Enable scope validation; fix the lifetime; add a startup check |
| "Performance fix" without a baseline | No benchmark, counter or trace | Measure first; report `unmeasured` rather than inventing a number |
| Broad refactor for a narrow defect | Diff touches unrelated projects | Bound the change; keep behaviour; verify with a characterisation test |

When the SDK, runtime, TFM or platform is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, publish or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
dotnet --info
dotnet --list-sdks
dotnet build <solution> -c Release
dotnet test <solution> -c Release --no-build
# deployment evidence, when in scope
dotnet publish <project> -c Release -r <rid>
# performance evidence, when in scope
dotnet run --project <benchmarks> -c Release
```

Complete when:

- the SDK, TFM(s), effective language version, runtime and nullable posture are recorded;
- the problem class is named and the selected child (or fallback) is justified;
- the build and tests pass with the recorded toolchain, or failures are reported honestly;
- deployment- or performance-related work has artifact or measurement evidence, or the missing environment is named;
- version-gated advice cites the version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them. If a named cross-domain skill is unavailable, apply this family's method and record the gap.

- `csharp-language` — nullable reference types, records, pattern matching, generics, LINQ deferred execution, async/await and `ValueTask`, spans, version-gated features.
- `csharp-dotnet` — project files, target frameworks, NuGet, hosting and DI, configuration, trimming, Native AOT, deployment packaging.
- `csharp-performance` — allocations and GC modes, `Span<T>`/`ArrayPool`, `StringBuilder`, struct-vs-class, async allocation, BenchmarkDotNet, profiling.
- `aspnet-core` and `aspnet-core-*` — web framework, routing, middleware, auth. Load only what the task needs.
- `database`, `database-*`, `orm-patterns` (planned) — schema, queries, transactions and object mapping behind the C# code.
- `testing`, `testing-*` — test strategy beyond `dotnet test`.
- `security`, `security-*` — threat modelling, secret handling and supply chain.
- `devops`, `devops-*` — pipeline, container and rollout mechanics.
- `software-engineering`, `software-engineering-code-review`, `software-engineering-concurrency` — general change, review and concurrency discipline.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to C# or .NET at the check date. The C# language reference, the .NET documentation and the `dotnet` CLI are the authorities; no external skill is required, bundled or silently applied.

## Sources

- .NET releases, patches and support: .NET 11 (STS) and .NET 10 (LTS) currently supported, both to November 2028. Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/core/releases-and-support
- Language versioning: default C# version per target framework, and the rule that a C# version newer than the TFM's is unsupported. Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning
- Configure language version: `LangVersion` values and why `latest` is discouraged. Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/configure-language-version
- The history of C#: feature introduction by version. Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history
- What's new in C# 15 (released November 2026) and C# 14 (November 2025). Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 and https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14
- Nullable reference types. Accessed 2026-12-08. https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/null-safety/nullable-reference-types

## Reference map

| File | Load when |
|---|---|
| [Selection and routing](references/selection.md) | Deciding between the three children and the cross-domain skills, or reviewing a mixed C# task |
| [Toolchain and version discovery](references/discovery.md) | Establishing the SDK, TFM, language version, runtime, nullable posture and package sources |
| [Failure modes](references/failure-modes.md) | Diagnosing a build, publish, DI, nullability or performance symptom that spans children |
| [Sources](references/sources.md) | Checking which page, version or release supports a claim, or recording discovery evidence |
