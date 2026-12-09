# Failure modes

## Type-checker failures

| Diagnostic | Likely cause | Safe recovery |
|---|---|---|
| `value of optional type 'X?' must be unwrapped` | Optional used as `X` | `guard let`/`if let`, or change the API to non-optional after validation |
| `cannot convert value of type 'X' to expected argument type 'Y'` | Wrong overload, literal inference or a missing conversion | Annotate the expected type; do not sprinkle `as!` |
| `generic parameter could not be inferred` | Ambiguous overload | Provide type context or split the overload |
| `ambiguous use of 'foo'` | Two equally valid overloads | Disambiguate with an explicit type, or delete an overload |
| `protocol can only be used as a generic constraint` / `any` required | Existential with `Self` or associated type | Make the function generic, add primary associated types, or use `any` with constraints |
| `type does not conform to protocol` | Missing witness or wrong signature | Isolate with a minimal stub conformance |
| `cannot assign to property: 'self' is immutable` | `let` binding or non-`mutating` method | Make the binding `var` or the method `mutating`; reconsider if mutation is intended |
| `escaping closure captures 'inout' parameter` | Storing an `inout` value | Copy it or restructure the API |
| `expression is 'async' but is not marked with 'await'` | Async call in sync context | This is a concurrency concern; see `swift-concurrency` |

## Semantic mistakes

- **Force unwrap.** Crashes on the empty case. Replace with `guard let` and a real error path.
- **`try?` swallowing errors.** The failure becomes a silent no-op. Catch and propagate, or log the cause.
- **Shared reference inside a "value" type.** A struct holding a class is not deeply copied. Document or redesign.
- **Protocol explosion.** One protocol per concrete type. Collapse to a concrete type until a second conformer exists.
- **Existential performance surprise.** `any P` boxes and may allocate. Measure before optimising, but know the cost exists.
- **Builder side effects.** Statements are evaluated according to the builder, not source order. Keep builders pure.
- **Macro non-determinism.** Reading the environment at expansion time makes builds irreproducible.
- **Retroactive conformance collision.** Two modules conform the same type to the same protocol; link errors or ambiguous witnesses follow.
- **Over-broad access.** `public` locks in an API. Start `internal` or `package`.

## Version-gated syntax

Before using newer syntax, confirm the compiler and language mode:

```swift
#if swift(>=6.0)
// new syntax
#else
// fallback
#endif
```

Do not assume a feature exists because a blog post shows it. Check the Swift book's availability note and the actual `swift --version`. If the project supports an older toolchain, provide a fallback or raise the minimum version deliberately.

## Reporting blocked work

If a compiler, SDK or dependency cannot be installed, report:

- the exact command and version requested;
- what was verified instead (for example, a reduced reproduction on the available toolchain);
- the check that would close the gap.

Never describe a compile or test as passing when it was not run.
