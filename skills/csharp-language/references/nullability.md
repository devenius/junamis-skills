# Nullability

## The model

Nullable reference types are a compile-time feature. `string` and `string?` are both `System.String` at runtime; the annotation expresses intent and drives warnings. Three pieces work together:

- **annotations** (`string` vs `string?`) on declarations;
- **flow analysis** tracking each expression as *not-null* or *maybe-null*;
- **attributes** describing contracts the type alone cannot express.

## Context

`<Nullable>enable</Nullable>` turns on annotations and warnings. `annotations`, `warnings` and `disable` exist for staged migration. `#nullable enable`/`disable`/`restore` scope the setting per file or region. Warnings-as-errors makes the contract enforceable.

New projects should start with `enable`. Existing projects should migrate file by file, keeping the context explicit rather than leaving it to a project-wide default that changes silently.

## Reading a warning

- On a non-nullable variable: the value assigned may be null. Fix the producer or the annotation.
- On a nullable variable: the value is dereferenced without a check. Add a check, restructure, or annotate the guard.

Flow analysis follows `if (x is not null)`, pattern matching, early returns and loops. It does not cross method boundaries unless the method's signature carries the information.

## Attributes

| Attribute | Meaning |
|---|---|
| `[NotNullWhen(true)]` | When the method returns true, the argument is not null |
| `[MaybeNullWhen(false)]` | When it returns false, the out value may be null |
| `[NotNull]` | The argument is not null on return |
| `[MemberNotNull(nameof(Field))]` | The named member is not null on return |
| `[DoesNotReturn]` | The method never returns (throw helper) |
| `[NotNullIfNotNull(nameof(arg))]` | The return is not null if the argument is not null |

Prefer these over `!` because they teach the compiler and every caller.

## `!` and runtime checks

`!` asserts not-null and silences the warning. Each use is a proof obligation you take on. Use it only where an invariant is guaranteed by something the compiler cannot see (a factory postcondition, a validated framework input), and keep it next to the justification.

At trust boundaries (HTTP input, deserialisation, interop, reflection, `default` structs, arrays of references), add a real runtime check:

```csharp
ArgumentNullException.ThrowIfNull(input);
```

A non-nullable field of a struct created via `default` is null at runtime with no warning; arrays of references start full of nulls. Initialise them or use required members.

## Migration

1. Enable `annotations` first, then `warnings`.
2. Annotate public API boundaries: parameters, returns, properties.
3. Fix the highest-traffic warnings by category, not file order.
4. Keep suppressions local and dated.
5. Add tests for the runtime checks at boundaries; the annotations themselves need no test.

## Limits

- An unannotated (oblivious) dependency gives no information.
- Reflection, serialisation and dynamic code bypass the analysis.
- Exceptions and `null` from external libraries still happen; the compiler is not a validator.
