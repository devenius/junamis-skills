# LINQ and generics

## Deferred execution

A LINQ query is a plan, not a result. `IEnumerable<T>` sequences from `Where`, `Select`, `Take`, `Skip` and similar operators run when enumerated. Others execute eagerly or buffer:

| Operator | Behaviour |
|---|---|
| `Where`, `Select`, `SelectMany`, `Take`, `Skip`, `Distinct` | deferred, streaming |
| `OrderBy`, `ThenBy`, `GroupBy`, `Reverse` | deferred, but buffer the whole source on first enumeration |
| `ToList`, `ToArray`, `ToDictionary`, `Count`, `Any`, `First` | execute immediately |
| `AsEnumerable` | no execution, changes the static type |

Consequences:

- A query enumerated twice repeats the work and may see different data.
- Exceptions from a query are thrown at enumeration, not at the line that built it.
- Captured variables are read at enumeration time.
- `IQueryable` (e.g. EF Core) translates to another language; an unsupported method may throw or silently switch to client evaluation depending on the provider. Keep the boundary visible.

Rules: return materialised collections from methods that promise stability; stream only when one consumer needs one pass; materialise before the source can change.

## Common mistakes

```csharp
// Runs the query per item and may change between iterations.
var expensive = source.Where(IsValid);
foreach (var x in expensive) { ... }
foreach (var x in expensive) { ... }

// Single pass.
var materialised = source.Where(IsValid).ToList();
```

- `Count() == 0` instead of `Any()`.
- `Where(...).FirstOrDefault()` instead of `FirstOrDefault(predicate)`.
- Sorting inside a loop.
- Casting to `IEnumerable<T>` and losing `IQueryable` translation.
- Closing over a mutated loop variable: `for` shares one variable, while `foreach` is per-iteration since C# 5. Be explicit.

## Generics

- **Constrain for the implementation, not the caller.** `where T : notnull` when nulls are invalid; `where T : class` only when a reference is required; `where T : unmanaged` for pointer work.
- **Variance** is on interfaces and delegates: `IEnumerable<out T>`, `IComparer<in T>`. A `List<T>` is invariant.
- **Type inference** works from arguments, not return types. If callers must write type arguments, the API is probably wrong.
- **`default(T)`** is null for reference types; use `default!` only with a documented invariant.
- **Generic math** (`where T : INumber<T>`) is C# 11+ and needs the matching runtime.
- **Static abstract members** in interfaces are C# 11+ and need runtime support.

## Choosing the abstraction

Prefer the smallest interface that the implementation needs: `IEnumerable<T>` for input, `IReadOnlyList<T>` when indexing is required, a concrete type for output unless an abstraction is a promise. Interfaces belong where they are consumed, not where they are produced.

## Records, patterns and equality

Records synthesise member-wise equality, `ToString`, deconstruction and `with`. A record containing an array or a mutable reference compares that member by reference; if value equality is intended, use immutable members or implement equality explicitly. Pattern matching on a record uses its positional or property patterns; adding a new case should ideally make a switch fail to compile (closed hierarchies in C# 15 make that possible).
