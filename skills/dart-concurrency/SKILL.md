---
name: dart-concurrency
description: "Use for Dart asynchronous and concurrent behavior: futures and streams, async/await and async*, the event and microtask queues, isolate spawning and message passing, ports and sendability, zones and error containment, and cancellation and lifecycle patterns. Covers how work is owned, ordered and stopped, not pub/analyzer configuration or language syntax."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: dart
  category: languages
  kind: capability
---

# Dart concurrency

## Purpose and activation

Use this skill when Dart work is about *when* and *where* code runs: what completes a future, which queue a callback lands on, whether an isolate is alive, or who cancels a subscription. Dart is single-threaded per isolate, so concurrency is cooperative inside an isolate and message-passing between isolates. Most production bugs come from lost ownership rather than from data races.

The outcome is async work with an owner, an error path and an exit: every future awaited or deliberately detached, every stream subscription cancelled, every isolate shut down, every zone boundary intentional.

Activate when:

- the UI or server event loop is blocked, janky or unresponsive;
- a future is unawaited, an error is lost, or a `TimeoutException` appears without a plan;
- a stream leaks listeners, never closes, or delivers after disposal;
- an isolate hangs, never exits, fails to send a result, or throws a sendability error;
- zone-based error handling or `runZonedGuarded` is involved;
- a long-running task needs cancellation, backpressure or a bounded queue;
- tests are flaky because of timers, ordering or unclosed resources.

## When not to use

- **Nullability, generics, patterns, class design:** use `dart-language`.
- **pubspec, analyzer, formatting, test configuration:** use `dart-tooling`.
- **A broad Dart task not yet classified:** use `dart`.
- **Flutter widget lifecycle, state management or UI rebuilds:** use `flutter*`; this skill covers the async ownership beneath them.
- **Server architecture, database pooling or deployment:** use the relevant backend or `devops*` skill.
- **General incident response:** use `reliability-*` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| SDK and language version | `dart --version`, pubspec SDK lower bound; `async`/`async*` and newer stream APIs are version-gated. |
| Platform | Dart Native (isolates available) or Dart Web (no isolates; web workers instead); Flutter versus pure Dart. |
| Event-loop load | Long synchronous work in handlers, blocking I/O, heavy JSON parsing, large loops. |
| Async surface | `Future`-returning APIs, `async`/`async*` functions, `Stream`/`StreamController`, `Timer`, `scheduleMicrotask`. |
| Ownership | Where subscriptions are stored, who closes controllers, who awaits or kills isolates, `dispose`/`finally` paths. |
| Error handling | `try`/`catch` around awaits, `onError` on streams, `runZonedGuarded`, `FlutterError.onError`, `PlatformDispatcher.onError`. |
| Cancellation | `StreamSubscription.cancel`, `Future.timeout`, `Completer` completion discipline, `package:async` cancellation helpers, isolate kill/exit. |
| Concurrency primitives | Isolate count, `ReceivePort`/`SendPort`, `RawReceivePort`, synchronous native calls, worker pools. |
| Tests | Async test support, `fake_async`, timeouts, pending timers at test end. |
| Acceptance | Observable behavior: no jank, bounded memory, prompt cancellation, clean shutdown, errors reported once. |

At authoring time (2026-12-08) Dart 3.14 is the current stable line. Isolates exist only on the Dart Native platform; the web platform does not support them. Do not assume the project's target from the language alone.

## Workflow

1. **Restate the behavior.** "Cancelling the upload stops network work within one second and closes the file handle" is a behavior, not "make it async".
2. **Discover the platform and the async surface.** Isolates require native; the web needs a different design.
3. **Map ownership.** For each future, stream, timer, controller and isolate, name who creates it, who completes or closes it, and who handles its error.
4. **Reproduce the problem deterministically.** Prefer a failing test with a fake clock or a controlled stream over a manual UI observation.
5. **Choose the smallest primitive.**

   | Need | Primitive |
   |---|---|
   | Run one function off the main isolate | `Isolate.run` |
   | Long-lived worker with two-way messages | `Isolate.spawn` + ports |
   | Sequential async steps | `async`/`await` |
   | Many async values | `Stream` with `await for` or `listen` |
   | Backpressure | `StreamController` with pause/resume or bounded queue |
   | Time bound | `Future.timeout` with an explicit onTimeout |
   | Cooperative cancellation | `Completer`, `StreamSubscription.cancel`, cancellation token |
   | Error containment at a boundary | Zone or explicit try/catch |

6. **Bound the work.** Add cancellation, timeouts and queue limits at the same time as the feature, not later.
7. **Verify.** Run the async test, check pending timers, exercise shutdown, and observe memory or jank when relevant.
8. **Report.** State the ownership map, the primitive chosen, the evidence and what remains unverified.

## Correctness, security and operations

- **Every async result has an owner.** `await` it, return it, or explicitly `unawaited` it with an error handler. A discarded future loses its error.
- **Errors must reach a boundary that handles them.** `try`/`catch` around `await`, `onError` on streams, and one intentional zone boundary for uncaught async errors. Do not swallow.
- **Microtasks run before the next event.** `scheduleMicrotask` and future completions drain before the next event-queue item; an unbounded microtask chain can starve I/O.
- **The main isolate is the UI thread.** CPU-heavy work blocks rendering; move it to `Isolate.run` (native) or chunk it.
- **Isolates copy or transfer, never share.** Most objects can be sent; native resources, `ReceivePort`, `Pointer`, `Finalizer`, `DynamicLibrary` and `@pragma('vm:isolate-unsendable')` instances cannot. `Isolate.run` transfers the result.
- **Isolate groups matter.** `Isolate.spawn` shares code with the spawner and is cheaper than `spawnUri`; `Isolate.exit` works within a group.
- **Ports must be closed.** An open `ReceivePort` keeps an isolate alive. Close it when work is done.
- **Streams need a pause/backpressure story.** A producer faster than the consumer grows memory; use `await for` or pause the subscription.
- **Cancellation is cooperative.** `Future` has no cancel; cancelling a subscription stops delivery but not the underlying operation unless the operation checks.
- **Time in tests is a dependency.** Use `fake_async` or injectable clocks instead of real delays.
- **Web differences are real.** No isolates; web workers have separate entrypoints and copy messages. Verify on the web target.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unawaited future | Analyzer `unawaited_futures`, missing error log | Await or return; or `unawaited(future.catchError(...))` |
| Lost exception | Error never logged, test hangs | Attach error handling at creation or await; check zone boundary |
| Stream listener leak | Callback after dispose, growing memory | Cancel subscription in `dispose`/`finally`; close controller |
| UI jank | DevTools timeline, long frames | Move CPU work to an isolate or yield between chunks |
| Isolate never exits | Program hangs after completion | Close `ReceivePort`s; call `Isolate.exit` or `kill`; bound lifetime |
| Sendability error | `ArgumentError`/`UnsupportedError` when sending | Send only sendable data; move native resources inside the worker |
| Port message ordering confusion | Responses arrive out of order | Add request IDs and complete per-request `Completer`s |
| Timeout without cleanup | `TimeoutException` but the operation continues | Use `Future.timeout` and cancel the underlying work, or make the operation cooperative |
| Zone swallows an error | App appears to continue after a failure | Narrow the zone; report, then rethrow or fail the result |
| Test leaves pending timers | Test runner complains or hangs | Cancel timers, close controllers, use `fake_async` |

When a platform, isolate capability or test harness is unavailable, report the blocker and the exact command attempted. Never claim a concurrency test passed when it was not run.

## Verification and completion criteria

```bash
dart --version
dart analyze
dart test                       # includes async tests
dart test -j 1                  # reproduce ordering-sensitive failures
# web target, when in scope
dart compile js web/main.dart
```

Complete when:

- the platform and SDK are recorded;
- every future, stream, timer, controller and isolate has a named owner and exit;
- errors have one intentional handling boundary;
- cancellation and timeout behavior is tested, not just described;
- heavy CPU work is off the main isolate, or the reason it stays is stated;
- the isolate/port shutdown path is exercised;
- no unrun concurrency test is reported as passed.

## Related first-party skills

- `dart` — family entry for mixed tasks.
- `dart-language` — types, null safety and patterns used to model async state (for example, a sealed result type).
- `dart-tooling` — test runner configuration, `fake_async` dependency, analyzer lints such as `unawaited_futures`.
- `flutter*` — widget lifecycle and UI rebuild concerns; this skill owns the async work beneath them.
- `software-engineering` and `testing*` — general design, review and test strategy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Dart concurrency entry as of 2026-12-08. The `dart:async` and `dart:isolate` API references are the authorities.

## Sources

- Concurrency in Dart (Dart 3.14, updated 2026-12-01). Accessed 2026-12-08. https://dart.dev/language/concurrency
- Isolates (Dart 3.14). Accessed 2026-12-08. https://dart.dev/language/isolates
- Asynchronous programming (Dart 3.14). Accessed 2026-12-08. https://dart.dev/language/async
- dart:async library (Dart 3.14). Accessed 2026-12-08. https://dart.dev/libraries/dart-async
- Dart changelog. Accessed 2026-12-08. https://dart.dev/changelog

## Reference map

| File | Load when |
|---|---|
| [The event loop](references/event-loop.md) | Diagnosing ordering, microtask starvation, jank, or timer behavior |
| [Isolates and message passing](references/isolates.md) | Spawning workers, designing ports and protocols, handling sendability or shutdown |
| [Streams and cancellation](references/streams-cancellation.md) | Designing stream ownership, backpressure, subscription lifecycle or cooperative cancellation |
| [Zones and error containment](references/zones.md) | Deciding where uncaught async errors are handled, or debugging zone-based frameworks |
| [Sources](references/sources.md) | Checking a platform limitation or recording evidence |
