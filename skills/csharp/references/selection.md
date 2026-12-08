# Selection and routing

Use this reference when a C# request mixes concerns or when it is not obvious which capability should own the work.

## Principle

Load the family when the technology is identified but the concern is not. Load a child when the concern is known. Add a cross-domain skill only when the task genuinely needs it. Relationships are advisory; they never trigger recursive loading.

## Concern matrix

| Question in the task | Primary owner | Add only if |
|---|---|---|
| Why does the compiler warn about a possible null dereference? | `csharp-language` | The fix changes a public API contract |
| Should this be a `record`, a `class` or a `struct`? | `csharp-language` | The choice is driven by allocation measurements, then `csharp-performance` |
| Why does this LINQ query run twice? | `csharp-language` | The cost is measured and matters, then `csharp-performance` |
| Should this method return `Task` or `ValueTask`? | `csharp-language` | A benchmark proves the allocation claim, then `csharp-performance` |
| Which TFM should the project target? | `csharp-dotnet` | A runtime feature is unavailable on the chosen TFM, then `csharp-language` |
| Restore fails only in CI | `csharp-dotnet` | The cause is a package version conflict, then `software-engineering-dependency-management` |
| A singleton captured a scoped service | `csharp-dotnet` | The symptom is a concurrency bug, then `software-engineering-concurrency` |
| The published app crashes but `dotnet run` works | `csharp-dotnet` | The cause is a removed reflected member, then `csharp-language` |
| The service allocates heavily under load | `csharp-performance` | The allocation is a language-level pattern, then `csharp-language` |
| GC pauses dominate latency | `csharp-performance` | The hosting configuration sets GC mode, then `csharp-dotnet` |
| HTTP pipeline, auth, routing | `aspnet-core` / `aspnet-core-*` | The C# seam itself needs review |
| EF Core query or transaction | `database-*` / `orm-patterns` (planned) | The mapping choice changes a C# type |

## Escalation and de-escalation

- **Escalate to the family** when two children have plausible claims and the evidence cannot yet separate them. Discover first, then choose.
- **De-escalate from the family** as soon as one concern remains. Carrying unused capabilities adds noise and can pull advice out of context.
- **Cross-domain first** when the real question belongs to a framework, database or deployment: `aspnet-core-*`, `database-*`, `devops-*`. Keep the C# change thin at that seam.
- **Fallback** when a named skill is not ready: apply the closest family guidance, say which specialist content is missing, and record the gap in the report. Never present planned guidance as implemented.

## Review split

For a mixed review, produce one section per concern with its own evidence:

1. Language contract: nullability, generics, records, patterns, async.
2. Build and hosting: TFM, packages, DI, configuration, deployment.
3. Performance: baseline, allocations, GC, measurement.
4. Cross-domain: framework, data, security, operations.

Do not let a style observation hide inside a correctness section, and do not report a performance claim without its measurement method.
