# Language model

## Represent invalid states as impossible

The first design move in Swift is usually the type, not the algorithm.

| Weak shape | Stronger shape | Why |
|---|---|---|
| `var name: String?` plus `var hasName: Bool` | `enum Name { case missing, present(String) }` or a validated `struct` | One source of truth |
| Two optionals that must be set together | Enum with associated values, or a struct with a non-optional pair | Prevents half-initialised state |
| `Result<T, Error>` returned but error ignored | `throws` with a typed error | The compiler enforces handling |
| Stringly-typed identifiers | Newtype `struct UserID: RawRepresentable` | Prevents mixing IDs |
| Boolean flags controlling mode | Enum with cases | Exhaustive switches |

## Value and reference semantics

- `struct`, `enum`, tuples and most standard-library collections are value types.
- `class`, `actor` and functions/closures are reference types.
- Value assignment copies the value. For collections the copy is copy-on-write: the buffer is shared until one side mutates.
- A struct that stores a class shares that class's identity. If you call it "a value type", say which parts are deep.
- A `class` needs a reason: identity, shared mutable state, Objective-C interop, or lifetime tied to a resource.
- `final` on a class the project does not subclass can help the optimiser and documents intent.
- `indirect enum` boxes associated values; useful for recursive data, but each indirection is an allocation.

## Optionals

`Optional<Wrapped>` is an enum with `.some(Wrapped)` and `.none`. Consequences:

- Optional chaining short-circuits: `a?.b?.c` yields `nil` if any link is `nil`.
- `??` takes an autoclosure, so the default is evaluated only when needed.
- `map`/`flatMap`/`compactMap` move branching into the type; `compactMap` also filters.
- `try?` wraps a thrown error into `nil`, losing the error.
- Implicitly unwrapped optionals (`T!`) are still optionals; they crash on `nil` access.
- Comparing an optional to `nil` is cheap; unwrapping with `if case .some(let value)` is rarely needed.

## Error design

- Conform to `Error` with an enum for a fixed set of failures, or a struct for open-ended context.
- Add `LocalizedError` when a user-facing message is needed, and keep the underlying cause accessible.
- `rethrows` documents a function that only throws when its closure throws.
- Typed throws narrows the error type; it is only useful when callers actually switch exhaustively.
- Avoid `catch { fatalError(...) }` at library boundaries.
- Use `defer` for cleanup; it runs on every exit, including throws.

## Access control

`private` < `fileprivate` < `internal` (default) < `package` < `public` < `open`.

- `public` members of a public type are API; changing them is a breaking change.
- `open` allows subclassing outside the module; use it only when intended.
- `package` shares across targets in one package without making the API public.

## Exhaustiveness and evolution

- Switches over enums the module owns are exhaustive; adding a case is a compile error at every switch, which is usually desirable.
- Switches over enums from another module need `@unknown default` to stay source-compatible.
- Frozen enums (`@frozen`) promise never to add cases; do not freeze a library enum casually.
