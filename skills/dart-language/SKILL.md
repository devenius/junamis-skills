---
name: dart-language
description: "Use for Dart language semantics: sound null safety and type promotion, classes and constructors, records and patterns, generics and variance, extension methods and types, mixins, sealed hierarchies and class modifiers, and whether a syntax feature is available at the package's language version. Covers the compile-time model, not async scheduling or pub/analyzer configuration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dart
  category: languages
  kind: capability
---

# Dart language

## Purpose and activation

Use this skill to make Dart code express its invariants in the type system and to decide what a given language version actually allows. Dart's static model is small but has sharp edges: nullability, type promotion, reified generics, structural records, extension resolution, and library-level class modifiers all interact.

The outcome is code whose types state what is true, whose switches are exhaustive where the domain is closed, and whose API can evolve without breaking callers. Version-gated syntax is treated as a compatibility decision, never as a default.

Activate when:

- a nullable value causes an analyzer error, or `!`/`late` is being used to silence one;
- a class hierarchy, constructor set, or state model needs a shape decision;
- records, patterns or switch expressions would replace ad-hoc maps or boolean flags;
- generic bounds, variance or `dynamic` need review;
- extension methods or extension types are proposed for an API;
- mixins, `sealed`, `base`, `interface` or `final` are being chosen for a library boundary;
- a feature works on one machine but not another because the language version differs.

## When not to use

- **Future/Stream scheduling, event loop, isolates, zones, cancellation:** use `dart-concurrency`.
- **pubspec, analyzer options, lints, formatting, tests, codegen:** use `dart-tooling`.
- **A broad Dart task not yet classified:** use `dart`.
- **Flutter widgets, layout, navigation or state management:** use `flutter*`.
- **General API design or review process:** use `software-engineering`; this skill only covers Dart-specific mechanics.
- **Test strategy:** use `testing*`; this skill covers how to make the code testable, not the test plan.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Language version | `environment: sdk` lower bound in each pubspec; `// @dart = x.y` overrides; generated-file language version. |
| SDK | `dart --version`; the SDK bundled with Flutter when applicable. |
| Null-safety state | Whether every library is null-safe; any legacy 2.x library. Sound null safety is enforced from Dart 3. |
| Analysis configuration | `analysis_options.yaml` includes, `strict-casts`, `strict-inference`, `strict-raw-types`, enabled lints. |
| Type conventions | Existing use of `dynamic`, `Object?`, sealed hierarchies, records, typedefs, extension types. |
| Public API surface | Exported libraries, class modifiers on public types, whether downstream packages can implement or extend them. |
| Tests | Existing tests that characterize behavior before a refactor; analyzer baseline. |
| Acceptance | The observable invariant: a compile error for invalid states, an exhaustive switch, a passing test, clean analyze. |

At authoring time (2026-12-08) the current stable Dart line is 3.14. Records, patterns, class modifiers and `mixin class` require language version 3.0 or later. Do not assume the project's language version matches the installed SDK.

## Workflow

1. **Restate the invariant.** What must never happen? "A `Payment` is either pending, captured or failed, and the UI handles every case" is an invariant.
2. **Discover the language version and analyzer settings.** A feature is available only if the package's language version allows it.
3. **Characterize the current behavior.** Add or run a test before changing types; a refactor that changes runtime behavior is a bug unless intended.
4. **Choose the smallest type-level change.**
   - Prefer a precise type over `dynamic`.
   - Prefer a sealed hierarchy when the set of cases is closed.
   - Prefer a record for a local tuple of values with no behavior.
   - Prefer a class when there are invariants, methods, identity or validation.
   - Prefer an extension for a helper on a type you do not own.
5. **Make invalid states unrepresentable.** Replace parallel booleans and nullable fields with a sealed type or a validated constructor where practical.
6. **Handle exhaustiveness.** Switch expressions over sealed types should have no default; adding a subtype should break compilation, not runtime.
7. **Document the API contract.** Class modifiers are part of the contract: `sealed` closes the hierarchy, `final` forbids subtyping, `interface` allows implement but not extend, `base` requires inheritance.
8. **Verify.** Run `dart analyze` and the tests with the recorded SDK and language version.

### Choosing a data shape

| Need | Use | Avoid |
|---|---|---|
| Multiple return values, local and short-lived | Record `(int, String)` or named record | A class with no behavior |
| Closed set of variants with different data | `sealed class`/`sealed` + subclasses, switch expression | String tags or nullable fields |
| Open set of variants | `abstract interface class` + implementations | `sealed` if callers must add types |
| Behavior attached to an existing type | Extension method or extension type | Monkey-patching via inheritance |
| Reusable implementation across hierarchies | `mixin` with abstract members | Deep inheritance chains |
| Zero-cost wrapper with a distinct static type | Extension type | A full class when no runtime representation is wanted |

### Language-version gates to confirm

| Feature | Minimum language version |
|---|---|
| Records, patterns, class modifiers, `mixin class` | 3.0 |
| Extension types | 3.3 |
| Formatter `page_width` and `dart format off` | 3.7 |
| Formatter `trailing_commas` option | 3.8 |

The table is a prompt to check, not a substitute for the changelog: read the package's SDK lower bound and the current feature page before claiming a feature is available.

## Correctness, security and operations

- **Nullability is a design statement.** `String?` means absence is valid. If absence is an error, throw or require the value; do not push `!` to every caller.
- **`late` is a promise, not a default.** A `late` field that is read before assignment throws at runtime. Prefer a constructor-initialized final field unless lazy initialization is required.
- **Type promotion is limited.** A field or getter is not promoted by a null check unless it is final/local; use a local variable or a pattern.
- **Generics are reified.** `List<String> is List<int>` is false at runtime; a `dynamic` cast can still fail later. Bound type parameters (`T extends Object`) when null must be excluded.
- **Records are structural and immutable.** Two records with the same shape are the same type; named-field order does not affect equality. Do not use a record as a public API type without a typedef.
- **Extensions resolve statically.** They do not work on `dynamic`, and a conflict is resolved by import scope, explicit application or prefix.
- **Class modifiers are a compatibility contract.** Adding `final` or `sealed` to a public class is breaking for implementers; removing a modifier is usually safe. Decide intentionally.
- **Exhaustive switches are a safety property.** A `default` over a sealed type hides new cases. Omit it so the compiler reports the missing branch.
- **Const and immutability reduce risk.** Prefer `final`, `const` constructors and unmodifiable collections for value types.
- **Version-gated syntax:** records and patterns (3.0), class modifiers and `mixin class` (3.0), `interface`/`base`/`final`/`sealed` (3.0), extension types (3.3), and newer features in later language versions. Verify in the language changelog before claiming support.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `!` used to silence a real null | Runtime `Null check operator used on a null value` | Decide whether null is valid; model it with `?`, a sealed type, or an early return |
| `late` field never initialized | `LateInitializationError` | Initialize in the constructor, make it nullable, or use a lazy getter with a clear contract |
| Type promotion does not happen | Analyzer says the value is still nullable | Copy to a local, use a pattern, or make the field final |
| Exhaustive switch breaks at runtime | A `default` swallows a new subtype | Remove the default; switch over a sealed type |
| Extension silently not applied | Method resolves to another extension or fails on `dynamic` | Check the static type, imports, `hide`/`show`, and explicit application |
| API change breaks implementers | Downstream compile failure after adding `final`/`sealed` | Treat modifiers as semver-relevant; add a new type instead |
| Generic `dynamic` leaks | Runtime cast error far from the source | Add bounds, annotate collection literals, enable `strict-raw-types` |
| Record used as a mutable DTO | Confusing equality or naming | Use a class with named fields and validation |

When the SDK or language version required for a feature is unavailable, say so and give the compatible alternative. Never claim a compile or test result that was not produced.

## Verification and completion criteria

```bash
dart --version
dart analyze
dart test
dart format --output=none --set-exit-if-changed .
```

Complete when:

- the language version and analyzer settings are recorded;
- the invariant is stated and encoded in types where practical;
- exhaustive switches have no hiding `default`;
- no new `!`, `late` or `dynamic` was introduced without a stated reason;
- the change compiles at the project's language version, or the required upgrade is explicit;
- tests characterize the behavior before and after;
- remaining risk is listed and no unrun check is reported as passed.

## Related first-party skills

- `dart` — family entry when the concern is not yet identified or spans several areas.
- `dart-concurrency` — async ownership when the type change affects futures, streams or isolates.
- `dart-tooling` — analyzer rules, strict modes, formatter and test configuration that enforce the language decisions.
- `flutter*` — when the code is Flutter UI rather than language semantics.
- `software-engineering-code-review` — review severity and general design discipline.
- `testing*` — test strategy beyond the Dart runner.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Dart entry as of 2026-12-08. The Dart language documentation and language specification are the authorities.

## Sources

- Dart overview: static typing, soundness and null safety (Dart 3.14). Accessed 2026-12-08. https://dart.dev/overview
- Sound null safety. Accessed 2026-12-08. https://dart.dev/null-safety
- Records: https://dart.dev/language/records; patterns: https://dart.dev/language/patterns; generics: https://dart.dev/language/generics; mixins: https://dart.dev/language/mixins; class modifiers: https://dart.dev/language/class-modifiers; extension methods: https://dart.dev/language/extension-methods. All accessed 2026-12-08.
- Language versioning. Accessed 2026-12-08. https://dart.dev/language/versioning
- Dart changelog. Accessed 2026-12-08. https://dart.dev/changelog

## Reference map

| File | Load when |
|---|---|
| [Null safety and type promotion](references/null-safety.md) | Diagnosing nullability errors, `!`/`late` use, or promotion failures |
| [Records, patterns and classes](references/records-patterns-classes.md) | Choosing a data shape, designing constructors, or writing exhaustive switches |
| [Generics and extensions](references/generics-extensions.md) | Reviewing bounds, variance, `dynamic`, extension resolution or extension types |
| [Mixins, sealed types and class modifiers](references/class-modifiers-mixins.md) | Designing a library boundary or a closed/open hierarchy |
| [Sources](references/sources.md) | Checking which language feature is gated on which version, or recording evidence |
