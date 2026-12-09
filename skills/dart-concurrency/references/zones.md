# Zones and error containment

A zone is an execution context that wraps asynchronous callbacks. Zones let a framework observe or replace error handling, timers, microtasks and printing for code running inside them. Dart's `dart:async` provides them; Flutter and the test package use them heavily.

## Core API

- `Zone.current` — the active zone.
- `Zone.root` — the outermost zone.
- `Zone.fork({ZoneSpecification? specification, ZoneValues? zoneValues})` — create a child zone.
- `runZoned(body, {zoneSpecification, zoneValues})` / `runZonedGuarded(body, onError, ...)`.
- `ZoneSpecification` hooks include `handleUncaughtError`, `run`, `runUnary`, `runBinary`, `scheduleMicrotask`, `createTimer`, `createPeriodicTimer`, `print`, `registerCallback`, `registerUnaryCallback`, `fork`.
- `zoneValues` is a per-zone map: a lightweight dependency scope keyed by an identity object.

Every asynchronous callback runs in the zone that created it. That is why an error in a future created inside a zone is delivered to that zone's error handler even if it completes later.

## Error containment

```dart
void main() {
  runZonedGuarded(
    () {
      // App code, async work and callbacks created here.
    },
    (error, stack) {
      report(error, stack); // Log, then decide: fail, restart, or continue.
    },
  );
}
```

Rules:

1. Have one intentional top-level boundary in an app, not nested ad-hoc zones.
2. The handler must report, not silently swallow. Hiding errors makes later failures inexplicable.
3. Do not use a zone to catch errors that a `try`/`catch` around the specific `await` should own.
4. In Flutter, framework and platform errors have their own handlers (`FlutterError.onError`, `PlatformDispatcher.instance.onError`); know which layer owns which error.
5. Tests run in zones; an error escaping one can fail or hang the test.

## Where zones are used

| Context | Use |
|---|---|
| Flutter | Framework bootstrapping and error capture; `runApp` runs in a zone |
| package:test | Each test and its teardown run in a controlled zone |
| FakeAsync | Replaces timers and microtasks within a zone |
| Server frameworks | Request-scoped context (trace id, logger) via `zoneValues` |
| Observability | Capturing uncaught async errors at the boundary |

## Zone values as context

```dart
final _traceKey = Object();

String? currentTraceId() => Zone.current[_traceKey];

void withTrace(String id, void Function() body) {
  runZoned(body, zoneValues: {_traceKey: id});
}
```

This is implicit context: convenient, but invisible in signatures. Prefer explicit parameters for application logic; use zone values at framework boundaries where threading a parameter through every callback is impractical.

## Pitfalls

- **Swallowing errors.** An `onError` that only logs and never surfaces failure hides bugs.
- **Leaking zones.** Long-lived work captured in a short-lived zone retains its context.
- **Assuming a zone changes synchronous behavior.** Zones wrap callbacks; ordinary synchronous code still runs normally.
- **Timer replacement surprises.** A zone that overrides timers (fake async) must be exited before real delays are used.
- **Double handling.** An error caught by a zone after being logged elsewhere produces duplicates.
- **Ordering.** `handleUncaughtError` is called for errors that reach the zone; it does not make asynchronous errors synchronous.

## Debugging checklist

1. Which zone created the failing callback? Trace from the `runZoned` boundary.
2. Is there more than one error boundary? Remove nesting until one owns the error.
3. Is the error caught by a `try`/`catch`, a stream `onError`, or the zone?
4. Does the handler report with a stack trace?
5. Does the test use `fake_async`, and are all fake timers drained before exiting the zone?

## Sources

- dart:async library: https://dart.dev/libraries/dart-async
- API reference for `Zone`: https://api.dart.dev/dart-async/Zone-class.html
- Concurrency in Dart: https://dart.dev/language/concurrency

Accessed 2026-12-08.
