# Async and streams in Flutter

Load when a screen or repository owns a `Future`, a `Stream`, a builder or a subscription, or when work must leave the UI isolate.

## Futures

- A `Future<T>` completes once with a value or an error. `async`/`await` is syntax over that; an unawaited future still runs and an unhandled error can surface later.
- Await inside `try`/`catch` when the caller must handle the error. Use `on SpecificException catch` before a general catch.
- `Future.wait` runs independent calls in parallel. It fails fast by default; `eagerError: false` waits for all and collects errors. Decide which semantics the screen needs.
- `Future.any` returns the first completion and leaves the others running; it is rarely the right choice for refresh.
- `unawaited(future)` from `dart:async` documents deliberate fire-and-forget. Attach an error handler or the error is lost.
- A future has no cancellation. To stop caring about a result, cancel at the boundary (`CancelableOperation`, an HTTP `CancelToken`, or an `isCurrent` token checked before applying the result).

## Streams

- A `Stream<T>` is a sequence of events with an optional error and a done event.
- Single-subscription streams (most file and socket streams) accept one listener. Broadcast streams accept many; convert with `asBroadcastStream` only when the source supports it.
- `await for` consumes a stream but cannot easily be cancelled from outside; prefer `listen` with a `StreamSubscription` when the owner is a widget or controller.
- Always cancel subscriptions in `dispose`. A subscription holds the listener and can keep the widget alive.
- `StreamController` must be closed by its owner. `sync: true` changes delivery timing and can re-enter; use it deliberately.
- Transform with `map`, `where`, `distinct`, `debounce`-style operators from a package, or `asyncMap` when each event needs async work. Keep a slow consumer from blocking the source.

## Builders

`FutureBuilder` and `StreamBuilder` rebuild on connection-state changes.

Rules that prevent the common bugs:

- Create the future or stream outside `build` (in `initState`, a provider, or a repository field). A literal `FutureBuilder(future: fetch())` restarts the request on every rebuild.
- Read `snapshot.connectionState` (`none`, `waiting`, `active`, `done`) and `snapshot.hasError` before `snapshot.data!`.
- `snapshot.data` may still hold the previous value while a new one is loading. Decide whether that is a stale-but-useful view or should be hidden.
- Do not call `setState` from inside a builder. Derive the UI from the snapshot instead.
- `initialData` marks the snapshot as done with data; use it only when the value is genuinely valid.

When several widgets need the same async value, move ownership to the state layer (`flutter-state`) and expose an `AsyncValue`-like union rather than nesting builders.

## Ownership and lifecycle

| Owner | Create | Dispose |
|---|---|---|
| `StatefulWidget` | `initState`, guarded by `mounted` for later updates | `dispose`: cancel subscription, close controller, abort request |
| Notifier/provider | provider body or `build` of the notifier | `ref.onDispose` |
| Repository/service | constructor or lazy field | app-level shutdown if it holds a client |

Guard callbacks with `if (!mounted) return;` after an await. Using `BuildContext` across an async gap is both a lifecycle bug and, with `use_build_context_synchronously`, an analyzer warning.

## Racing requests

Search, refresh and filter screens commonly start overlapping requests. Keep a monotonically increasing token (or the latest query string) and apply a result only if it is still current. Closing the HTTP client on dispose is not enough if a completed response still calls `setState`.

## Isolates and heavy work

- `jsonDecode` and large list transformations block the UI isolate. Use `compute` (Flutter) or `Isolate.run` (Dart 2.19+) for a single heavy task.
- Isolates do not share memory; messages are copied or transferred. Send small inputs and serializable results.
- Plugins that depend on the platform thread may not work in a background isolate. Check the package's isolate support before moving work.
- On web, isolates are limited; `compute` runs on the same thread there. Test the target that ships.
- For long-lived workers (database, socket), use the package's own isolate support instead of hand-rolling one.

## Error and state modelling

Model the whole state, not just success:

```dart
sealed class Result<T> {}
class Loading<T> extends Result<T> {}
class Data<T> extends Result<T> { final T value; Data(this.value); }
class Empty<T> extends Result<T> {}
class Failure<T> extends Result<T> { final Object error; final StackTrace? stack; Failure(this.error, [this.stack]); }
```

A sealed hierarchy forces every consumer to handle each case and matches Dart's exhaustiveness checking. Map exceptions to user-meaningful failures at the repository boundary; keep stack traces for logs, not for the UI.

## Verification

- Unit-test the repository with a fake client and a failing response, not only the happy path.
- Widget-test the loading, error, empty and data snapshots with `pump`/`pumpAndSettle` and explicit completers.
- Check that navigating away cancels work: a test that completes a future after disposal must not throw or update the widget.
- Measure large-payload parsing in profile mode before and after moving it to an isolate.
