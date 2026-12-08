# The event loop

Dart executes code in isolates. Each isolate has one thread and one event loop. Concurrency inside an isolate is cooperative: code runs until it returns or awaits, and callbacks are queued.

## Queues

The documented model has two queues:

1. **Microtask queue** (high priority). Drained completely before the next event.
2. **Event queue** (lower priority). Timers, I/O completions, port messages, and other external events.

```dart
while (eventQueue.waitForEvent()) {
  eventQueue.processNextEvent();
}
```

The simplified loop is: run the current synchronous code; drain all microtasks; take the next event; run it; drain microtasks again.

## What lands where

| Action | Queue |
|---|---|
| `scheduleMicrotask(fn)` | Microtask |
| Completion of a `Future`, and `then`/`catchError` callbacks | Microtask |
| Continuation after `await` | Microtask |
| `Timer`, `Future.delayed` | Event (timer) |
| I/O completion, socket data | Event |
| Isolate port message | Event |
| UI frame/input (Flutter) | Event |

Because microtasks drain before the next event, an unbounded chain of microtasks can starve timers, I/O and rendering. A recursive `scheduleMicrotask` or a future chain that never yields is a common cause of an apparent freeze.

## Cooperative scheduling

- Synchronous code cannot be preempted. A long loop blocks everything in that isolate.
- `await` yields only at the await point; code before the first await runs synchronously.
- `Future(() => ...)` schedules an event; `Future.microtask(() => ...)` schedules a microtask.
- `await null` or `await Future<void>.value()` yields to the microtask queue; a timer yields to the event queue.

## Practical rules

1. Keep synchronous handlers short. Chunk large computations and yield, or move them to an isolate.
2. Do not use busy-wait loops to wait for another future; await it.
3. Do not assume `Future.delayed(Duration.zero)` is "immediate": it is an event, after all pending microtasks.
4. Order-sensitive code should be explicit about which queue it uses.
5. In tests, use `fake_async` to control both queues and time deterministically.

## Diagnosing

| Observation | Likely cause |
|---|---|
| Timers fire late but microtasks run | Microtask starvation |
| UI paints but taps are ignored | Long synchronous handler on the main isolate |
| `await` seems to reorder logs | Continuations are microtasks, not immediate |
| Test hangs with pending timers | Timer or periodic stream not cancelled |
| Callback runs after `dispose` | Subscription not cancelled before teardown |

## Sources

- Concurrency in Dart: https://dart.dev/language/concurrency
- Asynchronous programming: https://dart.dev/language/async
- dart:async: https://dart.dev/libraries/dart-async

Accessed 2026-12-08.
