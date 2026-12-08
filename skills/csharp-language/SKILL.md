---
name: csharp-language
description: "Use for C# language design and semantics: nullable reference types and annotations, records and pattern matching, generics and constraints, async/await with CancellationToken and Task versus ValueTask, LINQ deferred execution and multiple enumeration, spans in synchronous code, and deciding whether a feature is available at the project's language version. Applies to API design, compile warnings and behaviour that is explained by the language rather than by the build or the hot path."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: csharp
  category: languages
  kind: capability
---

# C# language

## Purpose and activation

Shape C# code so that its types express its contracts and the compiler can enforce them. This skill owns the language-level decisions: nullability, records versus classes versus structs, exhaustive patterns, generic constraints, async signatures and lifetime, deferred LINQ pipelines, and span use where it is safe.

The outcome is code whose intent is visible in its signature and whose correctness is checked by the compiler where possible and by a test where not. Version-gated features are used only after confirming the effective language version and the runtime support they need.

Activate for:

- nullable warnings, `!`, `?`, `[NotNullWhen]` and API annotation work;
- choosing `record`, `class`, `struct`, `readonly struct` or a primary constructor;
- pattern-heavy code, switch expressions and exhaustiveness;
- generic APIs, constraints, variance or type inference problems;
- async method design: return type, cancellation, `ConfigureAwait`, `IAsyncEnumerable`, `ValueTask`;
- LINQ queries that execute at the wrong time or more than once;
- `Span<T>`/`ReadOnlySpan<T>` in synchronous code and the limits that come with them;
- whether a feature such as collection expressions, extension members, `field` or union types is usable here.

## When not to use

- **MSBuild, TFM choice, NuGet, hosting, DI, configuration, trimming or packaging:** use `csharp-dotnet`.
- **Measured allocation, GC or benchmark work:** use `csharp-performance`. This skill may recommend a shape, but a performance claim needs that skill's evidence.
- **Web framework behaviour:** use `aspnet-core` or `aspnet-core-*`.
- **Query, schema or transaction design:** use `database-*` or `orm-patterns` (planned).
- **General refactoring or review process:** use `software-engineering` or `software-engineering-code-review`.
- **Concurrency primitives and thread-safety design:** use `software-engineering-concurrency` for the general model; this skill covers the C#/async expression of it.

## Project discovery

| Area | Evidence |
|---|---|
| TFM and language | `TargetFramework(s)`, effective `LangVersion`, default from the TFM |
| Nullable | `<Nullable>` value, `#nullable` directives, warnings-as-errors, public API annotations |
| Analyzers | `AnalysisLevel`, `.editorconfig` severity overrides, style rules in force |
| Conventions | Existing use of records, primary constructors, `ConfigureAwait`, cancellation, `ValueTask`, collection expressions |
| Runtime | Installed runtime; some language features need matching library support |
| Compatibility | Is this a public library with a `netstandard2.0` target? That limits language and BCL features |
| Acceptance | A warning removed, a test passing, an API that a consumer cannot misuse without a warning |

Version anchors checked 2026-12-08: C# 15 is the default for `net11.0`, C# 14 for `net10.0`, C# 13 for `net9.0`, C# 12 for `net8.0`. Confirm the project's own values; do not assume any of these.

## Workflow

1. **Read the signature before the body.** Types, nullability and constraints usually explain the defect.
2. **Establish the version.** Effective language version, runtime, and whether the feature is preview-only.
3. **Reproduce with the compiler.** Build with warnings visible; record the exact diagnostic (CSxxxx) rather than paraphrasing it.
4. **Choose the smallest contract change.** Prefer a better annotation, a tighter generic constraint or a null check over a suppression.
5. **Keep the async boundary honest.** Correct return type, cancellation token, no blocking, no `async void` outside event handlers.
6. **Make pipelines single-pass.** Materialise once when several consumers need the data; stream when one does.
7. **Add a test for behaviour the compiler cannot prove.** Null-flow across method boundaries, pattern exhaustiveness after a new case, cancellation.
8. **Report.** Version, diagnostics, change, evidence and what was not checked.

## API design checklist

Before accepting a public signature, check:

- **Nullability:** every parameter and return states whether null is valid, and the attributes describe conditional contracts.
- **Mutability:** records for data, classes for identity and behaviour, `readonly struct` for small values; `init` rather than a settable property when the value is fixed after construction.
- **Generics:** the constraint is the weakest that the implementation needs; a caller cannot pass a type that compiles but breaks the contract.
- **Async:** the method is async only if it actually awaits; it takes a `CancellationToken` when the work is cancellable; it does not return `void` or a bare `ValueTask` without reason.
- **Streaming:** the return type says whether the result is materialised (`IReadOnlyList<T>`, `T[]`) or lazy (`IEnumerable<T>`, `IAsyncEnumerable<T>`).
- **Exhaustiveness:** a closed set of cases is modelled so a new case is a compile error, not a silent default.
- **Span safety:** a `Span<T>` parameter is consumed synchronously and never stored; `Memory<T>` is used when the data outlives the call.
- **Version:** the feature is available at the project's effective language version and runtime.

A signature that needs a paragraph of comments to explain its null and lifetime behaviour should be changed, not documented.

## Correctness, security and operations

- **Nullable annotations are not runtime checks.** They are compile-time analysis. Validate untrusted input at the boundary (`ArgumentNullException.ThrowIfNull`, model validation) because an unannotated or externally sourced value can still be null.
- **`!` is an assertion, not a fix.** Each use is a place the compiler can no longer protect you; require a reason and prefer `[NotNullWhen]`, `[MemberNotNull]` or restructuring.
- **Records are value-semantics data.** Their equality is member-wise; use `record struct` only when the value semantics and copy cost are right. A `record class` with mutable reference members has shallow equality.
- **Pattern matching must stay exhaustive.** Switch expressions warn on unhandled input; closed hierarchies (C# 15) let the compiler prove exhaustiveness. A new case added later should break the build, not the runtime.
- **Generics:** constrain as tightly as the implementation needs and no tighter for callers. Prefer `where T : notnull` when nulls are invalid. Beware variance and the difference between `IEnumerable<out T>` and `IReadOnlyList<T>`.
- **LINQ is deferred.** A query is a plan; it runs on enumeration. `OrderBy`, `GroupBy`, `ToList` and `Count()` buffer or execute eagerly. Multiple enumeration repeats the work and can observe different data.
- **Async all the way.** Return `Task`/`Task<T>` by default; `ValueTask` only after measurement or a clear hot-path reason, and never await it twice. Pass `CancellationToken` to every cancellable call. In libraries, `ConfigureAwait(false)` avoids capturing a context; in UI apps, capture deliberately.
- **`async void` cannot be observed.** Use it only for event handlers, and handle exceptions inside them.
- **Spans are stack-only.** They cannot cross `await`, be stored in a heap object (only in a `ref struct`), or be captured by iterators or lambdas. Use `Memory<T>` for async paths. A span does not transfer ownership; respect the buffer's lease.
- **Security-sensitive defaults:** use `CryptographicOperations.FixedTimeEquals` for secret comparison, parameterise data access, and never interpolate untrusted text into a query or path.

Version-dependent notes: collection expressions (C# 12), `params` collections and `Lock` (C# 13), extension members, span conversions, `field`-backed properties and null-conditional assignment (C# 14), union types, closed hierarchies and labeled `break`/`continue` (C# 15). Some also need a matching runtime or library; check both.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Null dereference despite nullable enabled | Warning suppressed, default struct, array of references, unannotated dependency | Fix the contract; check the null-state; add a runtime guard at the boundary |
| Overuse of `!` | Many suppressions in one file | Replace with checks or annotations; treat each as a bug report |
| Record equality surprises | Reference member compared by reference | Confirm the desired semantics; use a custom equality or immutable members |
| Non-exhaustive switch | Compiler warning or a default arm hiding a case | Add the case or use a closed hierarchy; test with a new case |
| LINQ query runs twice | Side effects repeat, or the source changes between enumerations | Materialise once; return a materialised type from the method |
| Deferred exception | The exception is thrown at enumeration, not at the call | Document or materialise at the call boundary |
| `ValueTask` awaited twice | Undefined behaviour | Await once; call `AsTask()` if it must be shared |
| Fire-and-forget loses exceptions | `async void` or an unobserved `Task` | Return `Task`, await it, or handle exceptions explicitly |
| Cancellation ignored | Token not passed or not checked | Thread it through; observe `OperationCanceledException` |
| Span across `await` | Compiler error | Use `Memory<T>` or restructure the async boundary |
| Newer syntax fails to compile | Language version older than the feature | Check the TFM default; decide whether to raise it in `csharp-dotnet` |

## Verification and completion criteria

```bash
dotnet build -c Release -warnaserror
dotnet test -c Release
```

For a public API, also build with the nullable annotations enabled and inspect the generated XML documentation or API surface. For pattern changes, add a test with a previously unhandled case. For async changes, test cancellation and one failure path, not only the happy path.

Complete when:

- the effective language version and runtime are recorded;
- the diagnostic before and the reason it is gone (or consciously suppressed) are stated;
- nullability, generic constraints or pattern exhaustiveness are improved at the contract level, not hidden;
- async paths pass cancellation and failure tests where they changed;
- LINQ pipelines are single-pass or their repeated evaluation is intentional and documented;
- no unrun test is reported as passed.

## Related first-party skills

- `csharp` — family entry when the concern is not yet identified or spans children.
- `csharp-dotnet` — TFM, `LangVersion`, projects, DI and hosting around this code.
- `csharp-performance` — when a language choice needs a measurement (records versus classes, `ValueTask`, spans, pooling).
- `aspnet-core` and `aspnet-core-*` (ready) — how these types are consumed by the web framework.
- `database`, `database-*` (ready), `orm-patterns` (planned) — data access and query translation.
- `testing`, `testing-*` (ready) — test strategy for compiler-unprovable behaviour.
- `software-engineering`, `software-engineering-code-review`, `software-engineering-concurrency` (ready) — general design, review and concurrency discipline.
- `security-secure-design`, `security-web-security` (ready) — threat-driven use of these APIs.

## External recommendations

None. `catalog/external-skills.yaml` has no verified C# language entry at the check date. The C# language reference and specification are the authorities; no external skill is bundled or applied.

## Sources

- Nullable reference types (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/null-safety/nullable-reference-types
- Language versioning and the TFM-to-language table (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-versioning
- The history of C# (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history
- What's new in C# 15 (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15
- What's new in C# 14 (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14
- `ValueTask<TResult>` (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.valuetask-1
- `Memory<T>` and `Span<T>` usage guidelines (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/standard/memory-and-spans/memory-t-usage-guidelines
- Deferred execution and lazy evaluation (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/standard/linq/deferred-execution-lazy-evaluation

## Reference map

| File | Load when |
|---|---|
| [Nullability](references/nullability.md) | Designing or fixing nullable annotations, flow analysis, attributes or migration |
| [LINQ and generics](references/linq-generics.md) | Debugging deferred execution, multiple enumeration, constraints or variance |
| [Async and await](references/async-await.md) | Choosing Task versus ValueTask, adding cancellation, or fixing async deadlocks |
| [Version-gated features](references/versioned-features.md) | Checking whether records, collection expressions, extension members, union types or another feature is usable |
| [Sources](references/sources.md) | Checking which page or version supports a claim |
