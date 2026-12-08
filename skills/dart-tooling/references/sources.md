# Sources

All sources opened on **2026-12-08** against the Dart 3.14 documentation.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Dart SDK and release channels | Dart 3.14 docs, page updated 2025-10-27 | https://dart.dev/get-dart | SDK support policy, stable/beta/dev channels, Flutter bundles Dart |
| The pubspec file | Dart 3.14 docs, updated 2026-12-03 | https://dart.dev/tools/pub/pubspec | Required fields, SDK constraints, language version, Flutter constraint, advisories, hooks |
| What not to commit | Dart 3.14 docs | https://dart.dev/tools/pub/private-files | `.dart_tool/`, `build/`, lockfile policy for apps vs packages |
| Customizing static analysis | Dart 3.14 docs | https://dart.dev/tools/analysis | `analysis_options.yaml`, strict modes, lints, severities, suppression, formatter config |
| Linter rules | Dart 3.14 docs | https://dart.dev/tools/linter-rules | Rule sets (`lints`, `flutter_lints`), rule maturity, quick fixes |
| dart format | Dart 3.14 docs | https://dart.dev/tools/dart-format | Formatting behavior, page width, trailing commas, format-off regions, language gates |
| Dart testing | Dart 3.14 docs, updated 2026-05-15 | https://dart.dev/tools/testing | Unit/component/integration testing, `package:test`, Flutter testing |
| dart test | Dart 3.14 docs | https://dart.dev/tools/dart-test | Test runner, path/name/tag filters |
| build_runner | Dart 3.14 docs | https://dart.dev/tools/build_runner | Builders, commands, dev dependency versions, generated files |
| Language versioning | Dart 3.14 docs, updated 2026-07-31 | https://dart.dev/language/versioning | SDK lower bound as language version, per-library override |
| Dart changelog | 3.14 released 2026-11-11 | https://dart.dev/changelog | Current stable line |

## Version caveats

- The Dart team supports only the latest stable SDK. Older SDKs may still work but receive no fixes.
- The SDK constraint lower bound is a compatibility promise *and* the default language version. Raising it changes both.
- `dart format` options are language-version gated: `page_width` and format-off markers need 3.7, `trailing_commas` needs 3.8.
- `build_runner`, `lints`, `test` and builder package versions move independently of the SDK; read `pubspec.lock` rather than the documentation's example versions.
- Flutter projects use the Dart SDK bundled with Flutter; `flutter --version` is authoritative there, and `flutter test`/`flutter analyze` may differ from the standalone commands.
- Pub's advisory reporting and `ignored_advisories` behavior depend on the pub version in the SDK.
