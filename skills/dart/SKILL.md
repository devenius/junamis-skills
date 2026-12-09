---
name: dart
description: "Use when a Dart task is broad or the concern is not yet identified: choosing between language, concurrency and tooling work, wiring Dart into a Flutter app, or diagnosing a failure that crosses null safety, async and pub boundaries. Family entry point that discovers the SDK and language version, applies cross-cutting Dart rules, and routes to dart-language, dart-concurrency or dart-tooling without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dart
  category: languages
  kind: language
---

# Dart

## Purpose and activation

Use this family to turn a vague Dart problem into a scoped, verifiable change. Dart is the language and runtime behind Flutter, but it also powers command-line tools, servers, and web apps compiled to JavaScript or WebAssembly. The same repository can therefore mix a Flutter UI, a pure-Dart package, generated code, and an isolate-heavy backend. The family's job is to establish which of those you are in before advice is given.

The outcome is a decision or change that names the Dart SDK, the package's language version, the platform (native or web), the selected capability, and the command that will prove it.

Activate when:

- the task says "Dart" but not which concern: "review this package", "why is this slow", "make this idiomatic";
- several concerns interact, such as a null-safety error inside an async callback that is also a pub resolution problem;
- a Dart package is embedded in a Flutter app and it is unclear whether the issue is Dart or Flutter;
- the same symptom could be language, concurrency or tooling (passes locally, fails in CI; works on the VM, fails on the web);
- a new package, workspace member, or platform target must be chosen.

Deactivate once the task resolves to one concern; load that capability directly rather than carrying the family.

## When not to use

- **Null safety, generics, records, patterns, extensions, mixins, sealed types, class modifiers:** use `dart-language`.
- **Futures, streams, async/await, the event loop, isolates, ports, zones, cancellation:** use `dart-concurrency`.
- **pubspec and lockfile, analyzer and lints, formatting, `dart test`, `build_runner`, SDK constraints:** use `dart-tooling`.
- **Flutter widgets, layout, state management, navigation, platform channels, app release:** use `flutter` or the relevant `flutter-*` skill. This family covers Dart; Flutter is only the host framework.
- **General refactoring, review or delivery decisions:** use `software-engineering` or `software-engineering-code-review`.
- **Test strategy beyond the Dart runner:** use `testing` or `testing-*`.
- **A live incident:** stabilize and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| SDK | `dart --version`; `flutter --version` when Flutter is installed (the Flutter SDK bundles a Dart SDK); CI and container versions separately. |
| SDK constraint | `environment: sdk:` in every `pubspec.yaml` (and `flutter:` when present). The lower bound is the package's default language version. |
| Language version | The SDK constraint lower bound, any `// @dart = x.y` library override, and the language version each generated file inherits. |
| Package graph | `pubspec.yaml` dependencies, `dev_dependencies`, `dependency_overrides`, the committed or ignored `pubspec.lock`, and workspace membership. |
| Platform | Target platforms from the pubspec `platforms` field and the code: Dart Native (VM/AOT) versus Dart Web (JS/Wasm); Flutter versus pure Dart. |
| Null safety | Whether every library is null-safe (sound null safety is enforced from Dart 3), and any legacy `// @dart = 2.x` file. |
| Async surface | `Future`/`Stream` APIs, `async`/`async*` functions, subscriptions, timers, isolates, and where errors are caught. |
| Tooling | `analysis_options.yaml` includes and rules, formatter configuration, test configuration (`dart_test.yaml`), code generation builders. |
| Commands | Exact `dart pub get`, `dart analyze`, `dart format --output=none --set-exit-if-changed`, `dart test`, `dart run build_runner build` invocations used by the project; current results on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test, a clean analyze run, a reproducible generated file, a web build that loads, an isolate that shuts down cleanly. |

At authoring time (2026-12-08) Dart 3.14 is the current stable line: 3.14.0 was released 2026-11-11, and patch releases through 3.14.3 were observed. The Dart team supports only the latest stable release of the SDK. Flutter's stable release bundles a Dart 3.14.x SDK, but the bundled version can lag the standalone SDK, so read it from `flutter --version`. Do not assume any of these is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, and how it will be observed. "The upload must not block the UI isolate and must cancel when the user leaves the screen" is an outcome.
2. **Discover.** Complete the table. Capture a baseline `dart analyze`, `dart test`, and (for apps) the real platform build or run command before editing.
3. **Classify the problem.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the project is written in Dart.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, concurrency and tooling changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's analyze, tests and formatter; exercise the web target if the code is web-facing; exercise the isolate shutdown if the change touches concurrency.
7. **Report.** State the SDK and language version, the platform, the problem class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Problem-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Unsound null assumption, type-promotion failure, unwieldy generics, missing pattern, unclear class contract | `dart-language` | Precise type, smaller API, exhaustive switch, regression test |
| Concurrency | UI jank, unawaited future, stuck stream, leaked subscription, isolate never exits, unhandled zone error | `dart-concurrency` | Owned async work, cancellation path, bounded queue, shutdown test |
| Tooling | Resolution conflict, analyzer noise, formatter diff, flaky test, stale generated code, SDK constraint mismatch | `dart-tooling` | Pinned constraint, lint policy, reproducible codegen, test evidence |
| Flutter app | Widget tree, layout, navigation, state, platform channel, app release | `flutter*` | Delegate to the Flutter family; keep the Dart seam thin |
| General engineering | The defect is process or review discipline, not Dart | `software-engineering` | Hand off; do not invent a Dart-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **Version-gate every syntax claim.** Records, patterns, class modifiers and `mixin class` require language version 3.0 or later; formatter configuration requires 3.7/3.8. The SDK version is not the language version; read the pubspec lower bound.
- **Sound null safety is the default contract.** From Dart 3, non-nullable types cannot hold null at runtime. Do not "fix" a null-safety error with `!` or `late` before understanding which value is genuinely optional.
- **Async work needs an owner and an exit.** Every subscription, timer, stream controller and spawned isolate must be cancelled, closed or awaited. Unawaited futures lose errors.
- **The main isolate is the UI thread.** CPU-heavy or blocking work belongs in a worker isolate on native platforms; the web has no isolates and needs a different plan.
- **Platform differences are real.** Isolates, `dart:io`, and FFI do not exist on the web in the same form; a package that compiles on the VM may not compile to JS or Wasm.
- **Pin what you can.** Commit `pubspec.lock` for applications, keep SDK constraints honest, and commit generated files only when the project's convention says so.
- **Treat dependencies as supply chain.** Review new packages, keep lockfile diffs visible, and use pub advisories rather than adding unvetted code.
- **Measure before optimizing.** Use DevTools, `dart test` benchmarks, or the project's own harness; never report an unmeasured speed-up.
- **Do not use production credentials, data or traffic in tests.**

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| SDK newer than the project's language version | A feature is documented but the analyzer rejects it | Read the pubspec lower bound and `// @dart` overrides; raise the constraint deliberately or use older syntax |
| SDK older than the code requires | `dart pub get` resolution failure, analyzer error about SDK | Align the toolchain or lower the feature; do not silently edit the constraint |
| Works on VM, fails on web | `dart:io`, isolates, or FFI import in shared code | Split the implementation by conditional import or platform-specific file; verify both targets |
| Unawaited future swallows an error | Missing error log, test passes but behavior is wrong | Await, return, or explicitly `unawaited` with an error handler; enable `unawaited_futures` |
| Stream subscription leak | Listener fires after disposal, memory grows | Cancel in `dispose`/`finally`; use `StreamSubscription.cancel` and close controllers |
| Isolate never exits | Process hangs after work completes | Close `ReceivePort`s, call `Isolate.exit`/`kill`, bound the worker lifetime |
| Flutter problem misdiagnosed as Dart | The fix belongs in widgets or plugin configuration | Hand off to `flutter*`; keep only the Dart-level change |
| Broad refactor for a narrow defect | Diff touches unrelated packages and cannot be verified | Bound the change; add a characterization test first |

When a toolchain, platform target, package or device is unavailable, stop and report the blocker with the exact command attempted. Never claim an analyze run, test, build, formatter run or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
dart --version
flutter --version            # only when Flutter provides the SDK
dart pub get
dart analyze
dart format --output=none --set-exit-if-changed .
dart test
# platform evidence, when in scope
dart compile exe bin/app.dart
dart compile js web/main.dart
```

Complete when:

- the SDK, language version, platform and package graph are recorded;
- the problem class is named and the selected child (or fallback) is justified;
- the project's analyze, tests and formatter pass with the recorded SDK, or failures are reported;
- a concurrency change has a cancellation or shutdown test;
- a web-facing change has been checked on the web target, or the gap is named;
- version-gated advice cites the language version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them. The family entry is advisory, not a transitive dependency.

- `dart-language` — null safety, classes, records, patterns, generics, extensions, mixins, sealed types and version-gated syntax.
- `dart-concurrency` — futures and streams, async/await, the event loop, isolates and message passing, zones and cancellation.
- `dart-tooling` — pubspec and lockfile, analyzer and lints, formatting, testing, `build_runner`/codegen and SDK constraints.
- `flutter` and `flutter-*` — Flutter app structure, UI, state, navigation, platform integration and release. Load only the specific one the task needs.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.
- `testing`, `testing-*` — test strategy, integration topology and risk-based coverage.
- `security`, `security-*` — threat modelling, secret handling and supply-chain policy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Dart entry as of 2026-12-08. The Dart language documentation, the Dart SDK changelog, the `dart:async`/`dart:isolate` API reference and the pub documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Dart overview and platform model (Dart 3.14 docs). Accessed 2026-12-08. https://dart.dev/overview
- Get the Dart SDK: release channels and support policy. Accessed 2026-12-08. https://dart.dev/get-dart
- Dart changelog: 3.14 released 2026-11-11; patch releases through 3.14.3. Accessed 2026-12-08. https://dart.dev/changelog
- Dart SDK stable changelog (3.14.3). Accessed 2026-12-08. https://dart.googlesource.com/sdk/+/stable/CHANGELOG.md
- Language versioning: SDK constraint lower bound and per-library overrides. Accessed 2026-12-08. https://dart.dev/language/versioning
- Concurrency in Dart: event loop, futures, streams, isolates. Accessed 2026-12-08. https://dart.dev/language/concurrency

## Reference map

| File | Load when |
|---|---|
| [Language model and family routing](references/language-model.md) | Classifying a mixed task, choosing among the three children, or reviewing a cross-cutting Dart decision |
| [Platforms, Flutter and interop](references/platforms.md) | Deciding between Dart Native and Dart Web, or determining what belongs to Dart versus Flutter |
| [Failure modes](references/failure-modes.md) | Diagnosing a failure that crosses language, concurrency, tooling or platform boundaries |
| [Sources](references/sources.md) | Checking which page, version or release supports a claim, or recording discovery evidence |
