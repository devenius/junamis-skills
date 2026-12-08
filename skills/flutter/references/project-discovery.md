# Project discovery for Flutter

Establish the actual SDK, dependencies and targets before giving version-specific advice. Discovery is cheap; a wrong-version recommendation is expensive.

## SDK and toolchain

```bash
flutter --version          # Flutter and Dart versions, channel, engine revision
dart --version             # Dart SDK actually on PATH
flutter doctor -v          # toolchains, devices, platform SDKs
flutter config --list      # enabled platforms and CLI behavior
which flutter dart          # detect FVM shims or a global SDK
```

- **FVM or global?** A `.fvmrc` or `.fvm/` directory means the project pins a Flutter version. Run `fvm flutter ...` (or the project's wrapper) so the pinned SDK is used; the global `flutter` may be a different major.
- **Channel?** Stable is expected for production. A beta or main channel changes available APIs and is worth calling out.
- **Orientation, not assumption:** the 3.50 line (Dart 3.14) is the current stable at authoring time, with 3.50.2 (Dart 3.14.2) the latest patch (2026-12-05). Always read the project's own version.

## `pubspec.yaml`

```yaml
name: my_app
environment:
  sdk: ^3.14.0        # Dart constraint
  flutter: ">=3.50.0"  # optional Flutter constraint
dependencies:
  flutter:
    sdk: flutter
  material_ui: ...      # present when the project uses the Material package
  cupertino_ui: ...     # present when the project uses the Cupertino package
  cupertino_icons: ^1.0.8
dev_dependencies:
  flutter_test:
    sdk: flutter
  integration_test:
    sdk: flutter
  flutter_lints: ^6.0.0
flutter:
  uses-material-design: true
  assets: [...]
  fonts: [...]
```

Read for:

- **`environment.sdk`** and any `environment.flutter` floor: they bound which APIs are legal.
- **`dependencies` vs `dev_dependencies`**: a runtime package in `dev_dependencies` (or vice versa) is a latent failure.
- **`dependency_overrides`**: they silently change resolution and must be explained.
- **`flutter:` section**: `uses-material-design`, assets, fonts, shaders, flavors.
- **`material_ui` / `cupertino_ui`**: recent Flutter versions expose Material and Cupertino as packages; confirm what the project actually imports rather than assuming `package:flutter/material.dart`.

## `pubspec.lock`

The lockfile is the resolved truth, not the constraint:

- exact versions of `flutter_riverpod`, `provider`, `flutter_bloc`, `go_router`, `dio`, `http`, `drift`, `sqflite`, `hive`, `shared_preferences`, `freezed`, `json_serializable`, and their transitive `collection`/`meta` pins;
- the `sdks:` block recording the resolved Dart and Flutter versions;
- whether a package is pinned to an old major because of a transitive constraint.

Never edit the lockfile by hand; change `pubspec.yaml` and run `flutter pub get` (or `flutter pub upgrade <pkg>` deliberately).

## Project structure

| Path | Meaning |
|---|---|
| `lib/main.dart` | Conventional entry point; may be `lib/app.dart` in layered projects. |
| `lib/` | Application code; note feature-first vs layer-first organization. |
| `test/` | Unit and widget tests (`flutter test`). |
| `integration_test/` | On-device integration tests (`integration_test` package). |
| `android/`, `ios/`, `web/`, `macos/`, `linux/`, `windows/` | Platform runners; presence indicates supported targets. |
| `*.g.dart`, `*.freezed.dart`, `*.mocks.dart` | Generated; edit the source and regenerate. |
| `assets/`, `fonts/` | Declared in the pubspec or they are not bundled. |
| `.fvmrc`, `.fvm/` | Pinned SDK. |
| `melos.yaml`, workspace files | Multi-package or monorepo layout. |

## Targets and build modes

- **Targets:** which platform folders exist and are maintained. Web and desktop often lag mobile support.
- **Modes:** debug (hot reload, slow), profile (performance measurement, no debug overhead), release (shipping, AOT, tree-shaken).
- **Flavors:** `--flavor` plus `--dart-define`/`--dart-define-from-file` for environment selection; check Android product flavors and iOS schemes match.
- **Artifacts:** APK/AAB, IPA, web bundle, desktop installers. Name the one that actually ships.

## Baseline checks

Run before changing anything and record the output:

```bash
flutter pub get
flutter analyze
dart format --output=none --set-exit-if-changed .
flutter test
```

If the tree is already red, distinguish pre-existing failures from ones you introduce.

## Acceptance record

Write down: SDK and Dart versions, package manager/pinning, supported targets, design system, relevant state/data packages, the commands that exist, and the observable behavior that defines done. If any of these cannot be established, stop and report the missing evidence instead of guessing.
