# Generics, result builders and macros

## Generics and protocols

### The four ways to be "abstract"

| Form | Meaning | Use when |
|---|---|---|
| Generic parameter `<T: P>` | Caller chooses a concrete type; code is specialised | Behaviour depends on the concrete type |
| `some P` return | One hidden concrete type conforming to `P` | You want to preserve the concrete type but hide it |
| `any P` existential | A box holding any conformer | You need heterogeneous storage or dynamic dispatch |
| Protocol with associated types | A family of types | The abstraction is over operations, not values |

Rules of thumb:

- Return `some P` to keep optimisation and identity; accept `any P` when the caller may pass any conformer.
- An existential of a protocol with associated types is only usable when the associated types are constrained (primary associated types or `where` clauses on `any`).
- Prefer a concrete type until a second conformer exists. Protocol-first design often produces one-conformer protocols with six requirements.
- Constraint order: concrete type, then generic function, then protocol, then existential.
- `where` clauses and same-type requirements (`T.Element == U`) are clearer than extra generic parameters.
- `@_disfavoredOverload` and overload sets are advanced; avoid unless resolving a real ambiguity.

### Common diagnostics

| Diagnostic | Cause | Fix |
|---|---|---|
| `generic parameter 'T' could not be inferred` | No context fixes the type | Annotate the variable or split the overload |
| `protocol 'P' can only be used as a generic constraint` (older) / `any P` required | Existential with associated types or `Self` | Use `any P`, add constraints, or make the function generic |
| `type 'X' does not conform to protocol 'P'` | Missing or mismatched witness | Read the exact requirement; add a minimal stub conformance to isolate |
| `ambiguous use of ...` | Overloads equally applicable | Disambiguate with an explicit type or remove an overload |
| `associated type ... can only be used in a generic context` | Referencing `P.Assoc` from an existential | Constrain a generic parameter instead |

## Result builders

A result builder is a type annotated `@resultBuilder` whose static methods transform the statements in a closure.

Common methods and what they enable:

- `buildBlock` combines statements; overloads set arity limits.
- `buildExpression` converts each expression into the builder's element type.
- `buildOptional` supports `if` without `else`.
- `buildEither(first:)`/`buildEither(second:)` support `if`/`else` and `switch`.
- `buildArray` supports loops.
- `buildFinalResult` converts the accumulated value.
- `buildPartialBlock` supports variadic-style accumulation.

Debugging approach:

1. Reduce to a two-line closure.
2. Add a logging implementation of each method to see the call order.
3. Check which overload the compiler selected (the diagnostic names it).
4. Remember that statements may be reordered or conditionally evaluated by the builder.

Keep builder APIs stable across Swift versions; the set of overloads the compiler prefers has changed over releases.

## Macros

### Kinds

- Freestanding `#macro(...)`: expands to an expression or to declarations at file scope.
- Attached `@Macro`: adds to a declaration (members, peers, accessors, conformance, preamble).

### Structure

```
Package.swift          # macro target depends on swift-syntax; the library target uses it
Sources/MyMacros/      # implementation: public macro declarations + expansion functions
Sources/MyMacroPlugin/ # compiler plugin entry point
```

- The declaration is `public macro foo(...) = #externalMacro(module: "MyMacros", type: "FooMacro")`.
- The implementation conforms to `ExpressionMacro`, `PeerMacro`, `MemberMacro`, `AccessorMacro`, `ConformanceMacro` or `DeclarationMacro`.
- Expansion receives swift-syntax nodes and returns nodes plus diagnostics.

### Rules

- Deterministic: no clock, network, environment or file-system reads during expansion.
- Specific: emit precise diagnostics with node locations instead of returning empty output.
- Small: a macro that rewrites a whole file is hard to review; a macro that generates one conformance is testable.
- Versioned: macros require a minimum Swift and tools version; provide a manual fallback when supporting older toolchains.
- Tested: expand and compare with assertion-based tests (`assertMacroExpansion` in swift-syntax) rather than eyeballing.

### Debug order for "macro does nothing"

1. Is the macro target declared and depended on?
2. Does `#externalMacro(module:type:)` name the real module and type?
3. Does the plugin product match the package name?
4. Is the expansion function actually returning the nodes?
5. Only then inspect the generated code.
