---
name: flutter
description: "Use for broad or mixed Flutter work: identifying the Flutter and Dart SDK from pubspec.yaml and the lockfile, mapping project structure and build targets, reasoning about the widget tree and lifecycle, choosing Material 3 or Cupertino, and selecting the right Flutter child or cross-domain skill. Entry point to five Flutter capabilities; it does not replace Flutter UI, state, data, platform or performance-testing skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: framework
---

# Flutter

## Purpose and activation

Treat Flutter as a widget-and-toolchain platform, not a bag of widgets. The platform owns the Dart and Flutter SDK versions, `pubspec.yaml` and `pubspec.lock`, the project layout, the widget tree and its lifecycle, the target platforms, the Material/Cupertino design systems, and the build modes. The recurring failure is advice that ignores the installed version: a widget or parameter that does not exist yet, a package pinned to an older Dart SDK, or a project where `flutter` is invoked through FVM while the global SDK is a different release.

The outcome is a scoped Flutter change with a named SDK, target platforms, design system and child skill, plus verification in the mode that actually ships.

Activate when:

- the request names Flutter but the concern is not yet clear ("our Flutter app is fragile", "make this production-ready");
- SDK, package, widget, state, data, platform and testing concerns interact;
- a change crosses the Dart/Flutter boundary, targets several platforms, or mixes Material and Cupertino;
- a project is migrating between Flutter majors, channels, FVM pinning or build targets;
- the same symptom could belong to layout, state, async data, a plugin or the build.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single `Padding` fix.

## When not to use

- Pure layout, theming, semantics, navigation or animation in an established app: use `flutter-ui`.
- State ownership, `setState` boundaries, provider/Riverpod/Bloc choice: use `flutter-state`.
- Async, networking, serialization, local storage or offline behavior: use `flutter-data`.
- Plugins, platform channels, permissions, native interop or build flavors: use `flutter-platform`.
- Widget/integration test design, profiling or release-mode performance: use `flutter-performance-testing`.
- The concern is generic mobile product, release, privacy or offline strategy: use `mobile` and its children.
- The question is pure Dart language, packages or null safety: use `dart` (planned).
- Native iOS/Android/desktop code outside the Flutter layer: use `ios` or `android`.
- The user asks the agent to sign, publish or upload a build: prepare and hand off; do not perform it.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "latest Flutter".

| Area | Evidence to collect |
|---|---|
| SDK | `flutter --version` and `dart --version`; whether commands resolve through FVM (`.fvmrc`, `.fvm/`) or a global SDK. Flutter 3.50 / Dart 3.14 (3.50 line; latest patch 3.50.2 / Dart 3.14.2 on 2026-12-05) is an orientation point, not an assumption. |
| Constraints | `environment: sdk:` and `flutter:` in `pubspec.yaml`; resolved versions in `pubspec.lock`; any `dependency_overrides`. |
| Structure | `lib/` layout, entry point (`lib/main.dart`), feature or layer folders, generated files (`*.g.dart`, `*.freezed.dart`), `test/`, `integration_test/`. |
| Targets | `android/`, `ios/`, `web/`, `macos/`, `linux/`, `windows/`; which are committed and which are actually supported. |
| Design system | Whether the app imports `package:flutter/material.dart` or Cupertino, `uses-material-design`, `material_ui`/`cupertino_ui` packages, `ThemeData`/`ColorScheme`, `CupertinoThemeData`. |
| State and data | `provider`, `flutter_riverpod`, `bloc`/`flutter_bloc`, `get_it`, `go_router`, `dio`/`http`, `drift`/`sqflite`/`hive`/`shared_preferences` from the lockfile. |
| Widget model | Where `MaterialApp`/`CupertinoApp` sits, how routes are declared, which widgets are stateful, and what owns state. |
| Toolchain | `analysis_options.yaml`, lints package, `melos`/workspace files, Gradle/Kotlin and Xcode/CocoaPods/Swift Package Manager versions for native builds. |
| Build modes | Debug, profile and release commands that exist; flavors and `--dart-define` values; which artifacts are produced. |
| Checks | Exact `flutter analyze`, `dart format --output=none --set-exit-if-changed`, `flutter test` and build commands; current result on an unmodified tree. |
| Acceptance | The observable behavior, on which platforms, in which build mode, and how it will be observed. |

If the SDK or project layout cannot be established, stop before recommending APIs or commands.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which platforms, in which build mode, and how it is observed.
2. **Discover the project state.** Fill the table above. Capture baseline `flutter analyze` and `flutter test` results before editing.
3. **Classify the task.** UI, state, data/async, platform/native or performance/testing. Name the single outcome that defines done.
4. **Select minimally.** Use the child table. For each child record why it is needed; for each adjacent child record why it is not. A narrow task loads one child and at most one cross-domain skill.
5. **Confirm the design system and target.** State whether the change is Material, Cupertino, adaptive, or platform-specific, and which targets it must hold on.
6. **Respect the widget model.** Identify which widgets rebuild, who owns each piece of state, and whether the change belongs above or below the `MaterialApp`/`CupertinoApp`.
7. **Implement the smallest slice.** Preserve existing structure and keys; keep unrelated refactors out.
8. **Verify on the real targets.** Run analyze, format check, tests and a build in the shipping mode. Widget tests are not evidence for native behavior.
9. **Report.** State SDK, platforms, design system, selected children, changed files, evidence and what was not checked.

### Child selection

All five children are independently selectable. Never load all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `flutter-ui` | Layout, constraints, responsive design, theming, semantics, navigation, slivers, animation or platform adaptation is central. | State ownership or async data is the cause. | `flutter-state`, `flutter-data` |
| `flutter-state` | `setState` boundaries, `InheritedWidget`, provider/Riverpod/Bloc, notifiers or lifecycle-aware state is central. | The screen simply renders data it already holds. | `flutter-ui`, `flutter-data` |
| `flutter-data` | HTTP, JSON serialization, caching, local storage, streams or offline behavior is central. | The task is rendering cached data. | `flutter-state`, `flutter-platform` |
| `flutter-platform` | A plugin, platform channel, permission, native interop, flavor or build configuration is central. | The integration point is only a package version question. | `flutter` discovery, `flutter-performance-testing` |
| `flutter-performance-testing` | Widget/integration test design, DevTools profiling, jank, build size or release readiness is central. | Existing tests already prove the change. | Run the project's tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `mobile`, `mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-release`, `mobile-security`, `mobile-testing` for cross-platform product concerns that are not Flutter-specific.
- `frontend`, `frontend-layout`, `frontend-accessibility`, `frontend-navigation` for general interface method that transfers; Flutter owns the widget adaptation.
- `testing`, `testing-unit`, `testing-integration`, `testing-visual` for test strategy; `flutter-performance-testing` owns Flutter specifics.
- `performance` for measurement discipline; `security-secrets` for secret custody; `authentication` for session semantics.
- `dart` (planned) for language-level questions; `project-discovery` when the stack itself is unknown.

## Correctness, security and operations

**Correctness.** Read the installed SDK, not the docs site's default. Widget names, constructor parameters and defaults change across Flutter majors; a snippet from a newer release may not compile. Use `const` constructors where possible and stable `Key`s for reordered or preserved widgets. Keep `build` pure: no side effects, no async work started without a lifecycle hook.

**Widget lifecycle.** A `State` object survives rebuilds but not removal from the tree. `initState` runs once; `didChangeDependencies` can run repeatedly; `didUpdateWidget` reacts to new configuration; `dispose` must release controllers, subscriptions and notifiers. After an `await`, check `mounted` (and `context.mounted`) before using `context` or calling `setState`.

**Security and privacy.** Client code and bundled assets are readable. Never embed API secrets, signing material or private tokens in Dart or assets; keep authorization on a server. Treat deep links, WebViews and channel payloads as untrusted input. Declare only permissions the app uses.

**Performance.** Profile in profile/release mode, not debug. Prefer `const`, narrow rebuild scopes, lazy lists and `RepaintBoundary` only where measured. Impeller is the renderer on current mobile targets; do not diagnose jank from a debug-mode impression.

**Operations.** Keep flavors and environments isolated. A build result is evidence only when the owner reports the artifact and the observed behavior. Do not claim a store submission or device test that was not performed.

Version-dependent advice: Flutter 3.50 pairs with Dart 3.14; the docs site reflects the 3.50 line (page updated 2026-11-20) and the latest patch is 3.50.2. Material 3 is the current default for `ThemeData`. Swift Package Manager is the default native dependency manager for iOS/macOS in recent releases. Verify each against the installed SDK before relying on it.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Assuming the SDK version | Version-specific API advice is wrong. Run `flutter --version`, read `pubspec.lock`, and reconcile with FVM pinning before editing. |
| Editing generated files | `*.g.dart`/`*.freezed.dart` edits are overwritten. Change the source annotation and regenerate. |
| Layout overflow ignored | A yellow/black stripe or `RenderFlex overflowed` is a real defect. Wrap, constrain, scroll or use `Expanded`/`Flexible` deliberately; verify at the smallest width and largest text scale. |
| `setState` after dispose | Check `mounted`/`context.mounted` after async gaps and cancel subscriptions in `dispose`. |
| Wrong design system | Mixing Material and Cupertino widgets produces inconsistent behavior. Pick one, or use an explicit adaptive widget, and verify on both platforms. |
| Platform-specific assumption | A change that works on Android can fail on iOS or web. Name the targets and verify each. |
| Debug-mode performance claim | Debug builds are slow. Profile before asserting a regression or an improvement. |
| Unverified build/store claim | Report exactly what ran. Never present a guess as observed evidence. |

## Verification and completion criteria

Run the project's own commands and record exact output. Typical evidence, adjusted to the project:

```bash
flutter --version
flutter pub get
flutter analyze
dart format --output=none --set-exit-if-changed .
flutter test
flutter build <target> --release   # the artifact that actually ships
```

Add the task-specific check: a widget test for a UI change, an integration test on a device for native behavior, a DevTools profile for performance, or an artifact inspection for a build change.

Complete when:

- the SDK, Dart version, project structure, targets and design system are recorded with evidence;
- the selected child and deliberately rejected children are justified;
- the widget/state ownership affected by the change is named;
- analyze, format and tests ran, or each failure is shown to predate the change;
- the change was verified on every claimed target and build mode, or the gaps are listed;
- security, permission and secret implications are addressed;
- untested platforms, unverified assumptions and residual risk are reported;
- signing and store submission remain owner actions.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent from the installed set, apply this family's method and record the gap.

- `flutter-ui`, `flutter-state`, `flutter-data`, `flutter-platform`, `flutter-performance-testing` — selectable children, chosen with the table above.
- `mobile`, `mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-release`, `mobile-security`, `mobile-testing` — cross-platform product concerns that are not Flutter-specific.
- `frontend`, `frontend-layout`, `frontend-accessibility`, `frontend-navigation` — general interface method that transfers to Flutter's widget adaptation.
- `testing`, `testing-unit`, `testing-integration`, `testing-visual` — test strategy; `flutter-performance-testing` owns Flutter specifics.
- `performance` — measurement discipline; `security-secrets` — secret handling; `authentication` — token and session semantics.
- `dart` (planned) — Dart language, packages and tooling when the problem is below the Flutter layer.
- `project-discovery` — when the project's stack is genuinely unknown.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Flutter. Use the official Flutter and Dart documentation and first-party guidance.

## Sources

- Flutter, *Flutter SDK archive* (docs reflect Flutter 3.50, page updated 2026-11-20): channels and CalVer versioning. Accessed 2026-12-08.
- Flutter, *Flutter pubspec options* (3.50 docs): `environment.sdk`, `flutter:`, assets, fonts, packages and `flutter_lints`. Accessed 2026-12-08.
- Flutter release index: Flutter 3.50.2 / Dart 3.14.2 stable on 2026-12-05 (the 3.50 line shipped 2026-11-11). Accessed 2026-12-08.
- Flutter, *Understanding constraints*: "Constraints go down. Sizes go up. Parent sets position." Accessed 2026-12-08.
- Flutter, *State management* introduction: declarative state, ephemeral versus app state. Accessed 2026-12-08.
- Flutter, *Accessibility* overview: screen-reader testing, contrast, 48x48 targets, scale factors. Accessed 2026-12-08.
- The project's installed `flutter`, `dart`, `pubspec.yaml` and `pubspec.lock` are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Project discovery](references/project-discovery.md) | Reading `pubspec.yaml`/lockfile, SDK constraints, structure, build targets or toolchain before advising |
| [Widget tree and lifecycle](references/widget-tree-and-lifecycle.md) | Reasoning about element/render trees, `State` lifecycle, keys, `BuildContext` or rebuild scope |
| [Design systems](references/design-systems.md) | Choosing or reconciling Material 3, Cupertino and adaptive widgets, or theming at the app level |
| [Failure modes](references/failure-modes.md) | Diagnosing overflow, stale state, version drift, mixed design systems or unverified builds |
| [Sources](references/sources.md) | Checking the exact Flutter page, version and retrieval date behind a claim |
