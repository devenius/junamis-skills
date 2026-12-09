# Formatting and testing

## Formatting

`dart format` is the canonical formatter. It removes extra whitespace, wraps lines, manages trailing commas, and may move comments around commas. Editors with Dart support use the same formatter.

```bash
dart format .                       # rewrite files
dart format --output=none --set-exit-if-changed .   # CI check
dart format -o show bin/app.dart     # print result
```

- Default page width is 80.
- Configure in `analysis_options.yaml`:

```yaml
formatter:
  page_width: 120
  trailing_commas: preserve
```

- `page_width` requires language version 3.7+; `trailing_commas` requires 3.8+.
- `// dart format off` / `// dart format on` disable a region (language version 3.7+). Regions cannot overlap or nest.
- A per-file override is a comment at the top: `// dart format width=123`.
- `trailing_commas: automate` (default) adds/removes commas based on splitting; `preserve` makes a trailing comma force a split.

CI should run the formatter in check mode and fail on a diff. Formatting is not a review topic: format once, then review logic.

## Testing

`dart test` runs tests under `test/` that use `package:test`.

```bash
dart test
dart test test/unit/parser_test.dart
dart test --name "parses"
dart test --tags integration --exclude-tags slow
dart test -j 1                 # single concurrency, for ordering issues
dart test --coverage=coverage
```

Test kinds:

- **Unit** — a function, method or class. Most of the suite.
- **Component/widget** — several classes together; in Flutter, `flutter test`.
- **Integration/end-to-end** — the whole app on a device or browser; in Flutter, `integration_test`.

## Writing a test

```dart
import 'package:test/test.dart';

void main() {
  group('Parser', () {
    test('rejects unbalanced input', () {
      expect(() => parse('('), throwsFormatException);
    });

    test('parses a pair', () {
      expect(parse('(1, 2)'), (1, 2));
    });
  });
}
```

- Use `setUp`/`tearDown` for shared state, and always release resources in `tearDown`.
- Async tests: return the future or mark the test body `async`; do not fire and forget.
- Control time with `fake_async` rather than real delays.
- Inject randomness with a seed.
- Avoid network and shared databases in unit tests.
- Tags let CI separate fast and slow suites: configure them in `dart_test.yaml`.

## dart_test.yaml

```yaml
tags:
  integration:
    timeout: 2x
concurrency: 4
```

Check `dart test --help` and the `test` package docs for the exact supported keys in the resolved version; the configuration schema evolves.

## Flakiness

1. Reproduce with `-j 1` and a fixed seed.
2. Look for shared mutable state, real time, unawaited work, open ports or files, and ordering assumptions.
3. Prefer deterministic fakes over sleeps.
4. Ensure every test cleans up: cancel subscriptions, close controllers, delete temp directories.

## Coverage and CI

- Coverage is evidence, not a goal; do not add trivial tests to raise a number.
- Run the same SDK, lockfile and test command locally and in CI.
- Separate the formatter check, analyzer and tests into distinct CI steps so a failure is unambiguous.

## Pitfalls

| Mistake | Consequence |
|---|---|
| Formatting only changed files | The rest of the package drifts from CI |
| `expect(await f(), ...)` inside a non-async test | Compile error or unawaited work |
| `sleep` to wait for async work | Slow, flaky tests |
| Shared global state between tests | Order-dependent failures |
| Leaving timers or subscriptions open | Hangs or "pending timers" errors |
| Only testing the happy path | Failures surface in production |

## Sources

- dart format: https://dart.dev/tools/dart-format
- Dart testing: https://dart.dev/tools/testing
- dart test: https://dart.dev/tools/dart-test
- dart:async: https://dart.dev/libraries/dart-async

Accessed 2026-12-08.
