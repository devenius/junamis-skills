# Types, interfaces and embedding

## When to load this reference

Load this when designing or reviewing a struct, interface, method set, embedding relationship or nil-sensitive API, or when callers need casts and the representation is the real problem.

## 1. Representation first

| Question | Prefer | Avoid |
|---|---|---|
| Is the value a record with a fixed set of fields? | Struct with named fields | `map[string]any` or parallel slices |
| Is the set of variants small and closed? | Concrete types with a sealed interface, or a discriminated struct | String tags checked at runtime |
| Is the value a sequence with shared backing? | Slice with documented ownership | Hidden global array |
| Is the key set open? | Map with a comparable key type | Map with `any` keys |
| Is behaviour the only contract? | Small consumer interface | Producer-side interface mirroring every method |
| Is the zero value meaningful? | Design it to be ready | Constructor that silently permits an invalid zero |

A struct should make invalid states hard to express. If two fields must change together, consider a nested type or a constructor that enforces the invariant.

## 2. Interface design checklist

- The interface lives in the package that consumes it, not the package that implements it.
- It has the smallest method set that expresses the need. One method is often enough.
- It does not expose concrete implementation details, channels or mutexes.
- It is named for behaviour (`Reader`, `Store`, `Notifier`), not for a type.
- Returning a concrete type keeps future methods available to callers.
- Accepting a narrow interface makes the function testable without a mocking framework.
- A nil interface and an interface holding a typed nil are different. If nil-ness matters, check the dynamic value or return an explicit boolean.

## 3. Method sets and receivers

| Declaration | `T` method set | `*T` method set |
|---|---|---|
| `func (t T) M()` | `M` | `M` |
| `func (t *T) M()` | — | `M` |

Consequences:

- A value stored in an interface implements only the methods in its own method set. A `T` value does not satisfy an interface that requires a pointer-receiver method.
- Use pointer receivers when the method mutates, when the struct is large, or when consistency demands it. Do not mix pointer and value receivers on the same type without a reason.
- Do not copy a value after it has been used as a lock. `go vet`'s `copylocks` analyzer catches many cases.
- Methods on a nil pointer can be valid if the method handles nil explicitly; document that contract.

## 4. Embedding

Embedding promotes fields and methods. It is composition, not inheritance.

- Embed a type when its promoted API is deliberately part of the outer API.
- Do not embed only to reuse one unexported helper; a named field is clearer.
- Ambiguous promoted names are not accessible without an explicit selector; avoid designs that depend on ambiguity.
- Embedding an interface in a struct is a common way to provide a default implementation, but calling a method on a nil embedded interface panics.
- Embedding a mutex is usually a mistake: it exposes `Lock` and `Unlock` as part of the public API and makes copying dangerous. Use a named `mu` field.

## 5. Common type traps

| Trap | Symptom | Fix |
|---|---|---|
| Typed nil in interface | `err != nil` but calling a method panics | Return an untyped nil or check the concrete value |
| Mutating a value receiver | Changes are lost | Use a pointer receiver |
| Copying a struct with a lock | Vet warning or deadlock | Keep the lock in a stable struct; pass pointers |
| Exported embedded field | Callers depend on internals | Use an unexported named field or a deliberate wrapper |
| Interface with too many methods | Every fake must implement unrelated behaviour | Split into role interfaces |
| `any` for a closed set | Runtime type switch with a missing default | Concrete types or a constrained generic |

## 6. Review questions

- Can a caller construct an invalid value without a compile error or a constructor error?
- Is the interface defined by the consumer, and is every method used?
- Does the zero value work, or is the invariant documented and tested?
- Are receivers consistent, and is any lock copied?
- Does embedding widen the public API unintentionally?
- Is a nil interface handled explicitly at the boundary?

## Sources

- Go specification, go1.27: struct types, method sets, interface types, embedding. Accessed 2026-12-08. https://go.dev/ref/spec
- Effective Go: interfaces, embedding, method sets, zero values. Accessed 2026-12-08. https://go.dev/doc/effective_go
- `go vet` documentation: `copylocks` and related analyzers. Accessed 2026-12-08. https://go.dev/cmd/go/
