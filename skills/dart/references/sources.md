# Sources

All sources opened on **2026-12-08**. Upstream versions move; re-check before repeating a number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Dart overview | Dart 3.14 docs | https://dart.dev/overview | Language model, native/web platforms, Flutter relationship, core libraries |
| Get the Dart SDK | Dart 3.14 docs, page updated 2025-10-27 | https://dart.dev/get-dart | Release channels, latest-stable support policy, Flutter bundles the Dart SDK |
| Dart changelog | 3.14 released 2026-11-11 | https://dart.dev/changelog | Current stable line and release date |
| Dart SDK stable changelog | 3.14.3 latest entry | https://dart.googlesource.com/sdk/+/stable/CHANGELOG.md | Patch releases 3.14.1–3.14.3 and their fixes |
| Language versioning | Dart 3.14 docs, updated 2026-07-31 | https://dart.dev/language/versioning | SDK constraint lower bound, per-library `@dart` overrides, version-gated features |
| Concurrency in Dart | Dart 3.14 docs, updated 2026-12-01 | https://dart.dev/language/concurrency | Event loop, futures, streams, isolates, message types, web limitations |
| Sound null safety | Dart 3.14 docs | https://dart.dev/null-safety | Non-nullable by default, soundness, Dart 3 enforcement |
| Isolates | Dart 3.14 docs | https://dart.dev/language/isolates | `Isolate.run`, ports, two-way messaging, sendability |
| Asynchronous programming | Dart 3.14 docs | https://dart.dev/language/async | `async`/`await`, futures, `await for`, streams |
| dart:async library | Dart 3.14 docs | https://dart.dev/libraries/dart-async | Future/Stream API, parallel waits, `ParallelWaitError` |
| The pubspec file | Dart 3.14 docs, updated 2026-12-03 | https://dart.dev/tools/pub/pubspec | SDK constraints, language version source, Flutter constraints |
| What not to commit | Dart 3.14 docs | https://dart.dev/tools/pub/private-files | Commit `pubspec.lock` for apps, not for regular packages |
| Dart testing | Dart 3.14 docs, updated 2026-05-15 | https://dart.dev/tools/testing | Unit/component/integration testing, `package:test`, Flutter testing |
| Customizing static analysis | Dart 3.14 docs | https://dart.dev/tools/analysis | `analysis_options.yaml`, strict modes, lints, formatter config |
| dart format | Dart 3.14 docs | https://dart.dev/tools/dart-format | Formatting, page width, trailing commas, language-version gates |
| build_runner | Dart 3.14 docs | https://dart.dev/tools/build_runner | Builders, `build`/`watch`/`serve`/`test`, dev dependency setup |
| dart test | Dart 3.14 docs | https://dart.dev/tools/dart-test | Test runner, path/name/tag filters |
| Records | Dart 3.14 docs | https://dart.dev/language/records | Record syntax, structural typing, equality, multiple returns (language 3.0+) |
| Patterns | Dart 3.14 docs | https://dart.dev/language/patterns | Matching, destructuring, switch, algebraic data types (language 3.0+) |
| Generics | Dart 3.14 docs | https://dart.dev/language/generics | Reified generics, bounds, generic methods |
| Mixins | Dart 3.14 docs | https://dart.dev/language/mixins | `mixin`, `mixin class`, `on`, abstract members (mixin class 3.0+) |
| Class modifiers | Dart 3.14 docs | https://dart.dev/language/class-modifiers | `abstract`, `base`, `interface`, `final`, `sealed`, combinations (3.0+) |
| Extension methods | Dart 3.14 docs | https://dart.dev/language/extension-methods | Static resolution, API conflicts, generic extensions |
| Flutter release dataset | Independent, updated 2026-12-06 | https://flutterreleases.com/llms-full.txt | Flutter-to-Dart bundling (3.50.2 bundles Dart 3.14.2); not an official source |

## Version caveats

- The Dart team supports only the latest stable SDK. "Supported" does not mean older SDKs stop working; it means fixes are not promised.
- The language version is not the SDK version. It comes from the pubspec lower bound (or `// @dart`), so a Dart 3.14 SDK can compile a Dart 2.19-language package.
- Flutter bundles its own Dart SDK, which can lag the standalone SDK. Read `flutter --version` from the project.
- The Flutter version above comes from an independent release dataset, not the Flutter project; verify with `flutter --version` before relying on it.
- Package versions (`test`, `lints`, `build_runner`, `analyzer`, `flutter_lints`) change frequently; read `pubspec.lock` rather than assuming a version from these docs.
- WebAssembly support depends on the browser and on the code's feature use; "Dart compiles to Wasm" does not mean every package runs there.
