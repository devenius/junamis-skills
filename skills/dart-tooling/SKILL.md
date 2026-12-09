---
name: dart-tooling
description: "Use for Dart project infrastructure: pubspec.yaml and pubspec.lock dependency resolution, SDK and Flutter constraints, analysis_options.yaml, linter rules and strict modes, dart format, dart test and dart_test.yaml, build_runner and generated code, workspace layout, and Dart/Flutter SDK selection. Covers the commands that build and verify a package, not language semantics or async behavior."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dart
  category: languages
  kind: capability
---

# Dart tooling

## Purpose and activation

Use this skill when the problem is in the project's machinery rather than its logic: a version conflict, a noisy analyzer, an unstable formatter diff, a flaky test command, stale generated code, or an SDK constraint that no longer matches the code.

The outcome is a reproducible project: pinned and honest constraints, one analyzer policy shared by editor and CI, deterministic formatting, runnable tests, and generated files that can be regenerated and verified.

Activate when:

- `dart pub get` fails to resolve, or the lockfile differs between machines;
- the pubspec SDK constraint, Flutter constraint or dependency constraint needs a decision;
- analyzer or linter output is inconsistent, too noisy, or too weak;
- formatting changes unrelated lines or disagrees with CI;
- `dart test` is flaky, slow, or cannot find tests;
- `build_runner` output is stale, missing or churns in review;
- a monorepo/workspace layout or multiple SDKs are involved;
- a CI job installs Dart and must match the developer machine.

## When not to use

- **Null safety, type errors, records, patterns, generics, class modifiers:** use `dart-language`.
- **Event loop, streams, isolates, zones, cancellation:** use `dart-concurrency`.
- **A broad Dart task not yet classified:** use `dart`.
- **Flutter widget, build or release behavior:** use `flutter*`; `flutter test`/`flutter analyze` are Flutter's CLI, though the Dart configuration still applies.
- **Test strategy and coverage policy:** use `testing*`; this skill covers the runner and its configuration.
- **CI/CD platform, containers or deployment pipeline:** use `devops*`; this skill covers the Dart commands the pipeline runs.
- **Dependency vulnerability policy:** use `security*` for policy, this skill for the pub mechanics.

## Project discovery

| Area | Evidence to collect |
|---|---|
| SDKs | `dart --version`; `flutter --version` when Flutter is installed; SDK used by CI and containers; any version manager configuration. |
| SDK constraint | Every `environment: sdk:` (and `flutter:`) in the workspace; the lower bound is also the default language version. |
| Dependencies | `pubspec.yaml` direct dependencies, dev dependencies, overrides; `pubspec.lock` (committed for apps, normally not for packages); resolved versions from `dart pub deps`. |
| Workspace | Pub workspaces (`workspace:`/`resolution: workspace`), path dependencies, melos or other tooling. |
| Analyzer | `analysis_options.yaml` includes, `analyzer.language` strict modes, `errors:` severities, enabled/disabled lints, excludes, plugins. |
| Formatter | `formatter.page_width`, `trailing_commas`, `// dart format off` markers, formatter language-version requirements. |
| Tests | `test/` layout, `dart_test.yaml`, tags, timeouts, concurrency, platform selectors, coverage command. |
| Code generation | `build.yaml`, builder packages, generated files (`*.g.dart`, `*.freezed.dart`, `*.gr.dart`), whether they are committed. |
| Commands | Exact `dart pub get`, `dart analyze`, `dart format`, `dart test`, `dart run build_runner …` used by the project; current results on an unmodified tree. |
| Acceptance | A clean `pub get` from the lockfile, zero analyzer issues, no formatter diff, a passing test suite, reproducible codegen. |

At authoring time (2026-12-08) Dart 3.14 is the current stable line and the Dart team supports only the latest stable SDK. Flutter bundles its own Dart SDK, so a Flutter project's Dart version is whatever `flutter --version` reports, not the standalone install.

## Workflow

1. **Restate the failure.** "CI resolves different packages than my laptop" or "the analyzer reports 400 issues after adding a lint set" is a concrete failure.
2. **Discover.** Complete the table. Record both SDKs if Flutter and standalone Dart coexist.
3. **Reproduce from a clean state.** Delete only generated caches (`.dart_tool/`), never the lockfile, and run `dart pub get` with the recorded SDK.
4. **Classify.**

   | Symptom | Owner |
   |---|---|
   | Resolution conflict, constraint mismatch | pub |
   | Analyzer/lint policy, strict modes | analyzer |
   | Formatting diff | formatter |
   | Test discovery, flake, timeout | test runner |
   | Generated file drift | build_runner |

5. **Make one change.** Constraint, rule, formatter option, test config or builder configuration: one at a time.
6. **Verify with the project's commands.** Keep the before/after output.
7. **Report.** State the SDK, the constraint decision, the command results, and what was not checked.

## Correctness, security and operations

- **The SDK lower bound is a promise.** It sets the language version and tells users the minimum SDK. Do not raise it to silence a warning without deciding compatibility.
- **Lockfiles are per project type.** Commit `pubspec.lock` for applications; do not commit it for regular packages (regenerate to test against latest compatible versions).
- **Never hand-edit a lockfile.** Change constraints and re-resolve.
- **Pin CI to the same SDK as development.** Analyzer behavior and formatter output change between SDK versions.
- **One analyzer policy.** Editor, local CLI and CI must use the same `analysis_options.yaml`.
- **Lints are code.** A new `lints` release can start failing analysis; review the change and either fix the code or explicitly disable a rule with a reason.
- **Formatting is not style debate.** The formatter is the source of truth; configure it once and run it on the whole package.
- **Tests must be deterministic.** Control time, randomness, concurrency and network.
- **Generated code is either committed or not.** Decide per repository and keep it consistent; never mix.
- **Use `dependency_overrides` only temporarily.** They hide the real constraint problem and must not ship.
- **Check advisories.** `dart pub` reports security advisories during resolution; do not ignore them silently.
- **Do not commit secrets.** Use `false_secrets` only to suppress genuine false positives, and remember pub's leak detection is limited.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Version solving failed | `dart pub get` conflict output | Read the conflicting constraints; widen, upgrade or align the SDK bound deliberately |
| SDK constraint too low | Analyzer rejects a feature | Raise the bound or use older syntax; document the decision |
| SDK constraint too high | Users on older SDKs cannot resolve | Lower it only if the code really is compatible; test on that SDK |
| Lockfile drift | `pubspec.lock` changes without a pubspec change | Resolve from a clean state; commit for apps; review the diff |
| Analyzer differs from CI | Different SDK or options file | Pin the SDK in CI; share one options file |
| Formatter churn | Unrelated lines change | Format the whole package once with the configured width; commit the result |
| Flaky test | Passes alone, fails with `-j` or in CI | Remove shared state, control time and concurrency, use `fake_async` |
| Stale generated code | Analyzer errors in `.g.dart` or runtime mismatch | Rerun the builder with `--delete-conflicting-outputs` when appropriate; verify a clean rebuild |
| build_runner slow or broken | Build cache corruption | `dart run build_runner clean` then rebuild; pin the builder versions |
| Wrong SDK in CI | `dart --version` in the job log | Use the same constraint and a pinned image/setup action |

When an SDK, package or network access is unavailable, report the exact command and output. Never claim a pub, analyze, format or test run passed when it was not executed.

## Verification and completion criteria

```bash
dart --version
flutter --version                  # when Flutter provides the SDK
dart pub get                       # from the committed constraints/lockfile
dart pub deps
dart analyze
dart format --output=none --set-exit-if-changed .
dart test
# codegen, when used
dart run build_runner build --delete-conflicting-outputs
```

Complete when:

- both SDKs (if present) and every SDK constraint are recorded;
- the constraint decision is stated and compatible with the code;
- `pub get` succeeds from the committed constraints, and the lockfile policy is followed;
- analyzer and formatter are clean with the recorded SDK, or the remaining issues are listed;
- the test suite passes deterministically, or flakes are reported with evidence;
- generated code can be reproduced from a clean build;
- no unrun check is reported as passed.

## Related first-party skills

- `dart` — family entry for mixed tasks.
- `dart-language` — the language semantics the analyzer enforces.
- `dart-concurrency` — async ownership, which test configuration must support (`fake_async`, timeouts).
- `flutter*` — Flutter CLI, app builds and release; this skill still owns the shared Dart configuration.
- `devops*` — the CI system, caching and containers that run these commands.
- `testing*` and `security*` — test strategy and dependency/security policy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Dart tooling entry as of 2026-12-08. The pub, analyzer, formatter, test and build_runner documentation are the authorities.

## Sources

- Dart SDK and release channels (Dart 3.14). Accessed 2026-12-08. https://dart.dev/get-dart
- The pubspec file. Accessed 2026-12-08. https://dart.dev/tools/pub/pubspec
- What not to commit. Accessed 2026-12-08. https://dart.dev/tools/pub/private-files
- Customizing static analysis. Accessed 2026-12-08. https://dart.dev/tools/analysis
- dart format. Accessed 2026-12-08. https://dart.dev/tools/dart-format
- Dart testing and dart test. Accessed 2026-12-08. https://dart.dev/tools/testing
- build_runner. Accessed 2026-12-08. https://dart.dev/tools/build_runner
- Dart changelog. Accessed 2026-12-08. https://dart.dev/changelog

## Reference map

| File | Load when |
|---|---|
| [pub, pubspec and lockfile](references/pub.md) | Resolving dependencies, deciding constraints, or handling workspace and lockfile policy |
| [Analyzer and lints](references/analyzer-lints.md) | Configuring `analysis_options.yaml`, strict modes, rule sets or suppressions |
| [Formatting and testing](references/formatting-testing.md) | Fixing formatter churn or designing the test runner configuration |
| [Code generation](references/codegen.md) | Setting up, reproducing or reviewing `build_runner` output |
| [Sources](references/sources.md) | Checking an SDK constraint, formatter gate or dependency policy, or recording evidence |
