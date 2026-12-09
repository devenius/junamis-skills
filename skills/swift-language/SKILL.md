---
name: swift-language
description: "Use for Swift language design and correctness: optionals and nil handling, struct/enum/class value versus reference semantics, protocol and generic constraints (some vs any), result builders, macros, error propagation with throws/Result/typed throws, and version-gated syntax. Discovers the Swift language mode first so advice matches the compiler the project actually uses."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: swift
  category: languages
  kind: capability
---

# Swift language

## Purpose and activation

Use this capability when the problem is in Swift's type system or semantics rather than in concurrency, packaging or an app framework. It covers the decisions that make Swift code correct and maintainable: representing absence, choosing value or reference semantics, shaping protocols and generics, building DSLs with result builders, defining macros, and propagating errors.

The outcome is a smaller, clearer type or API that compiles in the project's actual language mode and is covered by a regression test. Version-gated syntax is used only after confirming the toolchain and mode support it.

Activate when:

- an optional is force-unwrapped, silently defaulted or used as an error channel;
- a type should be a `struct`/`enum` but is a `class`, or shared mutation is hidden behind value syntax;
- a protocol requirement, associated type, existential or generic constraint is confusing;
- `some` versus `any` changes what a function can return or accept;
- a result builder or macro expands incorrectly or is hard to debug;
- an error is swallowed by `try?`, loses its cause, or needs a typed error;
- syntax from a newer Swift version fails or warns on an older toolchain.

## When not to use

- **Actor isolation, `Sendable`, tasks, task groups, cancellation or async/await:** use `swift-concurrency`.
- **Package manifests, Xcode settings, tests, linters or Objective-C interop:** use `swift-tooling`.
- **The broad question "is this Swift at all, and which concern is it":** start with `swift`.
- **SwiftUI/UIKit screens, navigation or accessibility:** use `ios-ui` or the matching `ios-*` skill.
- **General error-handling policy across a service:** use `software-engineering-error-handling`.
- **Concurrency-adjacent data races:** `swift-concurrency`, then `software-engineering-concurrency` if the question is language-agnostic.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Swift version | `swift --version`; the compiler string, not the marketing name. |
| Language mode | `SWIFT_VERSION` or `swiftLanguageModes`; Swift 5 versus 6 changes what is an error versus a warning. |
| Upcoming features | Any `enableUpcomingFeature`/`enableExperimentalFeature` flags in the manifest or build settings. |
| Deployment target | `platforms:` in the manifest or `*_DEPLOYMENT_TARGET`; availability checks depend on it. |
| Style | Existing use of `guard`, force unwraps, `Result`, typed throws, property wrappers, macros and access control. Match it unless it is the defect. |
| Tooling | Test runner (XCTest or Swift Testing), linter/formatter and their configuration. |
| Acceptance | The failing test, the compile error that must disappear, or the public API shape that must hold. |

## Workflow

1. **Restate the language outcome.** "This parser returns a typed error instead of `nil`" or "this protocol can be used as an existential without losing its associated type" is an outcome.
2. **Discover the mode and target.** A solution that needs Swift 6 syntax is wrong on a Swift 5.9 deployment.
3. **Reduce the failure.** Write the smallest function or type that reproduces the diagnostic. Remove unrelated conformances and extensions.
4. **Choose the representation.** Prefer the type that makes the invalid state unrepresentable: an enum with associated values over parallel optionals, a newtype over a raw `String`, a non-optional after validation.
5. **Shape the API.** Decide value versus reference semantics, protocol versus concrete type, `some` versus `any`, and where errors are thrown versus handled.
6. **Implement narrowly.** Keep access control as tight as possible; do not add `public` for a test.
7. **Test the semantics, not the syntax.** Cover the empty optional, the shared-reference case, the error path and the generic edge case.
8. **Report.** State the mode, the before/after type or diagnostic, the test evidence and any unverified platform.

### Optional decision table

| Situation | Prefer | Avoid |
|---|---|---|
| A value may legitimately be absent | `Optional` with `if let`/`guard let`/`??` | Sentinel values, empty strings |
| Absence means an error | `throws` with a typed error, or `Result` | `nil` overloaded as failure |
| A property is set after init | `var` optional with a documented lifecycle, or a two-phase factory | Implicitly unwrapped optional left unguarded |
| An invariant must hold after validation | A non-optional stored property or a validated newtype | Re-checking `!= nil` everywhere |
| Optional chaining suffices | `foo?.bar?.baz` | Nested `if let` for a read-only path |

### Value and reference semantics

- `struct` and `enum` are value types; `class`, `actor` and closures are reference types. Assignment of a struct copies, but standard-library collections use copy-on-write, so the copy is cheap until mutation.
- A struct containing a class does not become deeply value-semantic. Say so when it matters.
- `inout` is exclusive access, not a reference escape. Do not store the parameter.
- `mutating` methods on value types, and `let` versus `var` bindings, explain many "cannot assign to property" errors.

### Protocols and generics

- Start with the protocol requirement that callers actually need. A protocol with six associated types is usually several protocols.
- `some P` is an opaque result: the caller knows only that it is one concrete type conforming to `P`. `any P` is an existential box: the caller can store different conformers, with limits on associated types and `Self` requirements.
- Prefer `some` for returns that preserve the concrete type and `any` when heterogeneity is the point.
- Primary associated types (`protocol Collection<Element>`) make existentials usable where the associated type is named.
- Use `where` clauses and same-type constraints before adding a new generic parameter.
- Retroactive conformances (conforming a type you do not own to a protocol you do not own) are a compatibility hazard; mark them deliberately if the language version requires it.

### Result builders

- `@resultBuilder` turns a closure's statements into nested `buildBlock`/`buildExpression`/`buildOptional`/`buildEither`/`buildArray` calls.
- Debug by expanding the builder mentally into those calls, or by writing a minimal builder that logs each method.
- Do not hide side effects in a builder; they are evaluated in the order the builder dictates, not the order the reader assumes.
- Version-gated: keep the builder API small so it works across the supported range of Swift versions.

### Macros

- Macros are compile-time expansions: `@freestanding(...)` produce a value or declaration; `@attached(...)` add members, peers, accessors or conformance.
- The implementation lives in a separate macro target that depends on swift-syntax, declared with `#externalMacro(module:type:)`.
- Expansion failures are often tooling failures (missing target dependency) rather than logic failures. Check the build graph first.
- A macro should be deterministic, should not read ambient state at expansion time, and should produce diagnostics with clear messages.
- Macros require a minimum Swift version; gate their use or provide a non-macro fallback.

### Error handling

- `throws` for recoverable failure; `fatalError`/precondition only for programmer errors that cannot be recovered.
- Catch narrowly. A bare `catch {}` that swallows everything hides bugs.
- Preserve the cause with `LocalizedError`, an enum with associated context, or wrapping into a domain error.
- Typed throws (`throws(SomeError)`) narrow the error type in the signature; it is a newer feature, so confirm the mode and toolchain.
- `try?` discards the error. Use it only when absence is genuinely equivalent to failure.
- `defer` runs on every exit path, including thrown errors; use it for cleanup.

### Version-gated features

Check the language mode and compiler before using newer syntax. Useful gates:

```swift
#if swift(>=6.0)
// newer syntax
#else
// fallback
#endif
```

Common gates worth confirming rather than assuming: typed throws, noncopyable (`~Copyable`) types and `consuming`/`borrowing` parameters, macros, `package` access, primary associated types, and if/switch expressions. The Swift book records the availability of each.

## Correctness, security and operations

- **Force unwrapping is a crash site.** In library code it needs a proven invariant and a comment; in tests it needs a clear failure message.
- **Error messages must not leak secrets or personal data.** Redact before wrapping and logging.
- **Access control is an API contract.** `public` is a promise; `package` and `internal` are often enough.
- **Retroactive conformances can collide.** Two modules conforming the same type to the same protocol produce a duplicate-symbol or ambiguous-witness failure.
- **Macros and builders run at compile time.** Keep them deterministic and free of network, clock or environment reads.
- **Do not claim a generic abstraction is "free".** Measure if performance matters; existential boxing and indirect enums have cost.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Force unwrap crash in production | Crash log points at `!` | Replace with `guard let` plus an error path or a precondition with a clear message |
| `try?` hides a real failure | Behaviour silently no-ops | Catch and propagate; log the cause |
| Protocol becomes unusable as an existential | `any P` error about associated types | Split the protocol, name a primary associated type, or use generics |
| Generic constraint sprawl | Every call needs explicit type annotations | Introduce a concrete type or simplify the protocol |
| Macro fails to expand | "external macro implementation type not found" | Check the macro target dependency and module name before the logic |
| Result builder builds the wrong thing | Unexpected order or missing branch | Write a minimal builder or inspect the expanded code |
| Copy of a struct mutates the original | A nested class reference is shared | Make the nested type a value type or document reference semantics |
| New syntax rejected on CI | Local compiler newer than CI | Gate with `#if swift(>=...)` or raise the requirement deliberately |

When the compiler or SDK needed to reproduce a case is unavailable, report the exact version gap rather than guessing.

## Verification and completion criteria

```bash
swift --version
swift build
swift test
swift test --filter <TestName>
```

Complete when:

- the language mode, deployment target and toolchain are recorded;
- the before/after diagnostic or API shape is stated;
- a regression test covers the optional, reference-sharing, error or generic edge case;
- no new force unwrap, `try?` or suppressed diagnostic was introduced without justification;
- version-gated syntax is gated or the minimum version is raised deliberately;
- unverified platforms or modes are named.

## Related first-party skills

- `swift` — family entry for mixed or unidentified concerns.
- `swift-concurrency` — isolation and `Sendable` whenever a language change crosses an isolation boundary.
- `swift-tooling` — manifests, build settings, test runners, macros' build wiring.
- `ios` / `ios-*` — app-level UI and platform behaviour.
- `software-engineering-error-handling` and `software-engineering-refactoring` — language-agnostic error and refactor policy.
- `testing` / `testing-unit` — broader test strategy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Swift entry as of 2026-12-08; the Swift book and Swift Evolution proposals are the authorities.

## Sources

- The Swift Programming Language: language guide, including optionals, protocols, generics, macros, result builders and error handling. Accessed 2026-12-08. https://docs.swift.org/swift-book/
- Swift.org install and release table: Swift 6.4.x line, current download 6.4.3 (2026-11-20). Accessed 2026-12-08. https://www.swift.org/install/macos/
- Xcode 27 release notes: Xcode 27 includes Swift 6.4. Accessed 2026-12-08. https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes

## Reference map

| File | Load when |
|---|---|
| [Language model](references/language-model.md) | Choosing representations, value versus reference semantics, optionals and error design |
| [Generics, builders and macros](references/generics-and-macros.md) | Protocol/generic constraints, `some` vs `any`, result-builder debugging and macro structure |
| [Failure modes](references/failure-modes.md) | Diagnosing a type-checker, optional, macro or version-gating failure |
| [Sources](references/sources.md) | Checking the exact version context behind a claim |
