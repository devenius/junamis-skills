# Streams and cancellation

Dart futures resolve once; streams deliver many values over time. Most lifecycle bugs come from subscriptions and controllers that nobody closes.

## Stream kinds

- **Single-subscription** (default): one listener for the lifetime of the stream. Typical of file and socket reads.
- **Broadcast**: many listeners, no buffering for late subscribers. Typical of UI events.

`StreamController<T>()` is single-subscription; `StreamController<T>.broadcast()` is broadcast.

## Consuming

```dart
final sub = stream.listen(
  (value) => handle(value),
  onError: (Object e, StackTrace s) => report(e, s),
  onDone: () => cleanup(),
  cancelOnError: false,
);
```

- `await for (final v in stream)` handles backpressure naturally: the stream pauses while the body runs. Do not use it for endless UI event streams.
- `listen` gives explicit control: `pause()`, `resume()`, `cancel()`.
- Transform with `map`, `where`, `expand`, `asyncMap`, `transform`, `take`, `skip`.

## Producing

```dart
Stream<int> count() async* {
  for (var i = 0; ; i++) {
    yield i;
    await Future<void>.delayed(const Duration(seconds: 1));
  }
}
```

- `async*` + `yield` produces a stream; `yield*` forwards another stream.
- A `StreamController` gives imperative control (`add`, `addError`, `close`) and lifecycle hooks: `onListen`, `onPause`, `onResume`, `onCancel`.
- Always `close()` a controller. A controller with an open subscription keeps resources alive.

## Backpressure

A fast producer and slow consumer grow memory. Options:

1. Consume with `await for` so the source pauses.
2. `subscription.pause()` / `resume()` around slow work.
3. Buffer with an explicit bound and drop or reject when full.
4. Use a `StreamTransformer` that batches.
5. Prefer pull-based APIs when the source supports them.

Never assume a stream is paced; a broadcast controller can deliver faster than the handler completes.

## Cancellation patterns

`Future` is not cancellable. Approaches, in order of preference:

1. **Return early on a cancel flag.** Check a token between steps.
2. **Cancel the subscription.** `sub.cancel()` stops delivery; the underlying producer may keep running unless it observes `onCancel`.
3. **Use `Future.timeout`.** Bound the wait; handle `TimeoutException`; clean up the underlying work if it can outlive the timeout.
4. **Complete a `Completer` with an error or a cancelled result.** Model cancellation as a value, not an exception, when callers must distinguish it.
5. **Use `package:async` helpers** (`CancelableOperation`, `StreamQueue`, `StreamGroup`) where they fit; check the version in `pubspec.lock`.

`StreamController`'s `onCancel` is the hook where a producer can stop work.

## Lifecycle in apps

- Store subscriptions, timers and controllers as fields.
- Cancel/close them in `dispose` or `finally`, before the owner is released.
- Guard callbacks with an `isDisposed` flag if cancellation is asynchronous.
- Cancel in reverse creation order when dependencies exist.
- Tests should end with no pending timers or subscriptions.

## Errors

- `onError` on `listen`, or `try`/`catch` around `await for`.
- Errors do not stop a stream unless `cancelOnError: true`.
- A controller's `addError` forwards to listeners.
- An error with no listener goes to the zone's uncaught handler.

## Pitfalls

| Mistake | Consequence |
|---|---|
| `listen` without keeping the subscription | Leak; cannot cancel |
| Broadcast stream assumed to replay | Late listener misses values |
| `await for` over an endless UI stream | Handler never processes later events |
| Controller never closed | Hang or leak |
| `cancel()` expected to stop the producer | Producer keeps running unless it observes cancellation |
| `Future.timeout` without cleanup | Work continues after the timeout |
| Multiple listeners on a single-subscription stream | `StateError` |

## Sources

- Asynchronous programming: https://dart.dev/language/async
- dart:async: https://dart.dev/libraries/dart-async
- Concurrency in Dart: https://dart.dev/language/concurrency

Accessed 2026-12-08.
