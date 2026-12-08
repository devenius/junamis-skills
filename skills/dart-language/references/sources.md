# Sources

All sources opened on **2026-12-08** against the Dart 3.14 documentation. Language features are gated by a package's language version, not by the SDK alone; verify with the pubspec lower bound.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Dart overview | Dart 3.14 | https://dart.dev/overview | Static typing, soundness, null safety |
| Language versioning | Dart 3.14, updated 2026-07-31 | https://dart.dev/language/versioning | SDK constraint lower bound, `// @dart` overrides, version-gated features |
| Sound null safety | Dart 3.14 | https://dart.dev/null-safety | Non-nullable by default, soundness, Dart 3 enforcement (May 2023) |
| Records | Dart 3.14 | https://dart.dev/language/records | Record syntax, structural types, equality, multiple returns (3.0+) |
| Patterns | Dart 3.14 | https://dart.dev/language/patterns | Matching, destructuring, switch, guards, algebraic data types (3.0+) |
| Generics | Dart 3.14 | https://dart.dev/language/generics | Reified generics, bounds, F-bounds, generic methods |
| Mixins | Dart 3.14 | https://dart.dev/language/mixins | `mixin`, `mixin class` (3.0+), `on`, abstract members |
| Class modifiers | Dart 3.14 | https://dart.dev/language/class-modifiers | `abstract`, `base`, `interface`, `final`, `sealed`, combinations (3.0+) |
| Extension methods | Dart 3.14 | https://dart.dev/language/extension-methods | Static resolution, conflicts, generic extensions |
| Dart overview | Dart 3.14 | https://dart.dev/overview | Sound typing, null safety, platform model |
| Dart changelog | 3.14 released 2026-11-11 | https://dart.dev/changelog | Current stable line and feature history |
| Customizing static analysis | Dart 3.14 | https://dart.dev/tools/analysis | `strict-casts`, `strict-inference`, `strict-raw-types`, lints |

## Version gates recorded

| Feature | Minimum language version | Source |
|---|---|---|
| Null safety (opt-in) | 2.12 | dart.dev/null-safety history |
| Records, patterns, class modifiers, `mixin class` | 3.0 | feature pages above |
| Sound null safety enforced | Dart 3.0 (May 2023) | dart.dev/null-safety |
| Extension types | 3.3 | dart.dev/language (extension types) |
| Formatter `page_width`, `dart format off` | 3.7 | dart.dev/tools/dart-format |
| Formatter `trailing_commas` option | 3.8 | dart.dev/tools/dart-format |

## Caveats

- The documentation reflects Dart 3.14 at check time; the language evolves with each minor SDK release and each language version.
- A feature page describing current syntax does not mean an older package can use it. Always read the pubspec constraint.
- The Dart language specification, published from the `dart-lang/language` repository, is the normative source when documentation and behavior disagree; it was not opened for this skill.
- API details such as promotion rules can change between language versions; verify the behavior with `dart analyze` on the project's SDK.
