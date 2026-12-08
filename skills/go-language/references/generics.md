# Generics and constraints

## When to load this reference

Load this when deciding whether a type parameter is warranted, writing or reviewing a constraint, or untangling a generic API that is harder to use than the concrete code it replaced.

## 1. Decision gate

Use a type parameter only when all of these are true:

1. The same algorithm or data structure serves more than one type.
2. The operations the algorithm needs can be expressed by a constraint.
3. Call sites become simpler, not noisier, with type parameters.

If any answer is no, prefer a concrete type, a small interface, or code generation.

| Smell | Replace with |
|---|---|
| A generic function used with exactly one type | Concrete function |
| `[T any]` followed by a type switch on `T` | An interface with the needed methods |
| Type arguments repeated at every call because inference fails | A non-generic wrapper or a clearer signature |
| A generic type that only stores `T` and never uses it | `any` is honest, but reconsider the design |
| A constraint with five methods for a two-line function | A narrower interface or a concrete type |

## 2. Constraint vocabulary

| Constraint | Means | Use for |
|---|---|---|
| `any` | All types | Truly type-agnostic containers and algorithms |
| `comparable` | Types usable with `==` and `!=` | Map keys, deduplication, equality |
| `~int`, `~string` | Types whose underlying type is `int` / `string` | Accepting named types without losing arithmetic or ordering |
| `int \| int64` | Exactly those type terms | A fixed set of numeric widths |
| `interface{ ~int \| ~float64 }` | Union of underlying types | Numeric helpers that must accept named types |
| Method constraint | Types implementing the methods | Algorithms over a behaviour |

Rules:

- `~T` matches a named type whose underlying type is `T`; plain `T` matches only that exact type. Most reusable numeric helpers want `~`.
- Union terms must be pairwise disjoint. `~int | MyInt` is invalid because `~int` already includes `MyInt`.
- A constraint that is not a basic interface can be used only as a constraint, not as a value type.
- Interface methods cannot declare their own type parameters. A generic method is declared on a concrete type, not on an interface.
- `comparable` is not a guarantee of `==` for all values at runtime: an interface type argument can hold a non-comparable dynamic value and panic. Prefer concrete key types.

## 3. Version gates

| Feature | Minimum language version |
|---|---|
| Type parameters, `any`, `comparable`, `~T`, unions | Go 1.18 |
| Generic type aliases | Go 1.24 |
| Self-referential type parameter constraints | Go 1.26 |
| Generic methods | Go 1.27 |

A module with `go 1.21` cannot use generic methods even when built with Go 1.27. Check the `go` directive, not only `go version`.

## 4. API design

- Put type parameters on the function or type that needs them, not on an entire package's API by reflex.
- Prefer inference-friendly signatures: a parameter of type `T` lets the compiler infer `T`; a result-only `T` usually does not.
- Keep the constraint in the signature visible. A named constraint is fine when it is reused and documented.
- Document the operations the implementation relies on. A caller should not have to read the body to know whether `T` must be ordered, comparable or convertible.
- Do not expose a generic type where a concrete one would preserve invariants. Generics trade compile-time specificity for reuse.

## 5. Testing generic code

- Instantiate the generic with at least two representative types: a named type, a numeric type, and a type with the relevant methods.
- Test the constraint boundary: a type that should not compile is a compile-fail test, kept outside the normal build or documented.
- Test nil and zero values for type parameters; `T` may be a pointer, a slice or a struct.
- Benchmark only with `B.Loop` on Go 1.24+ or a valid `b.N` loop; generic code can allocate, and intuition is not evidence.

## 6. Review questions

- Would a concrete function or a small interface be shorter and clearer?
- Does each constraint term use `~` where named types must be accepted?
- Is the feature available under the module's `go` directive?
- Are the required operations documented and tested with more than one type?
- Does the generic API leak implementation constraints into every caller?

## Sources

- Go specification, go1.27: type parameter declarations, interface type sets, `~T`, unions, `comparable`, generic methods. Accessed 2026-12-08. https://go.dev/ref/spec
- Go 1.18 Release Notes: generics, `any`, `comparable`. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.24 Release Notes: generic type aliases. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.26 Release Notes: self-referential type parameter constraints. Accessed 2026-12-08. https://go.dev/doc/go1.26
- Go 1.27 Release Notes: generic methods and interface restrictions. Accessed 2026-12-08. https://go.dev/doc/go1.27
