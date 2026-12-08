# Analyzer and lints

The Dart analyzer powers `dart analyze`, IDE diagnostics and `flutter analyze`. It is configured by `analysis_options.yaml` at the package root (or an ancestor).

## Baseline file

```yaml
include: package:lints/recommended.yaml

analyzer:
  exclude: [build/**]
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true

linter:
  rules:
    - cancel_subscriptions
    - close_sinks
    - unawaited_futures
```

## Included rule sets

- `package:lints/core.yaml` and `package:lints/recommended.yaml` from the Dart team.
- `package:flutter_lints/flutter.yaml` for Flutter (a superset of recommended).
- Multiple includes are merged in order; later files and the local file override earlier ones.

When `lints` is upgraded, new rules can fail previously clean code. Fix the code or disable the rule with a reason; do not silently pin forever.

## Strict modes

Default `false`; enable deliberately.

- `strict-casts`: no implicit downcast from `dynamic`.
- `strict-inference`: no inferred `dynamic` when a type cannot be inferred.
- `strict-raw-types`: no raw generic type when arguments are omitted.

They surface real risk (JSON maps, empty collection literals) but can flood a legacy codebase. Enable per package and fix incrementally.

## Severities

The analyzer has `info`, `warning` and `error`. Only errors fail analysis by default.

```yaml
analyzer:
  errors:
    todo: ignore
    invalid_assignment: warning
    missing_return: error
```

Treat warnings as errors in CI with `dart analyze --fatal-warnings` when the project is clean enough.

## Suppressing

```dart
// ignore_for_file: unused_local_variable
// ignore: invalid_assignment
int x = '';
```

- Prefer the narrowest suppression, on one line.
- `// ignore_for_file: type=lint` suppresses all lints (Dart 2.15+).
- `pubspec.yaml` supports ignore comments from Dart 3.3.
- Generated code should be excluded or suppressed at the file level, not patched by hand.

## Excluding

```yaml
analyzer:
  exclude:
    - lib/generated/**
    - test/_data/**
```

Globs are relative to the options file. Prefer excluding generated/vendored code over suppressing individual diagnostics.

## Plugins

Legacy analyzer plugins add diagnostics but cost memory and are being replaced by the newer analyzer plugin system. Add only when the value is clear, and record the version.

## CI practice

1. Pin the SDK.
2. Use the same `analysis_options.yaml` as developers.
3. Run `dart analyze` (optionally `--fatal-warnings`) or `flutter analyze`.
4. Fail the job on issues; do not post-process the exit code away.
5. Keep the formatter check separate.

## Pitfalls

- Different SDKs produce different diagnostics.
- Included rule sets change over time.
- `// ignore` without a reason hides intent; add a comment when the suppression is not obvious.
- A rule that is disabled globally to fix one false positive weakens the whole package.
- YAML is whitespace-sensitive: two spaces, no tabs.

## Sources

- Customizing static analysis: https://dart.dev/tools/analysis
- Linter rules: https://dart.dev/tools/linter-rules

Accessed 2026-12-08.
