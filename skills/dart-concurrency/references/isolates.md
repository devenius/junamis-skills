# Isolates and message passing

Isolates are Dart's unit of parallelism. Each has its own memory and event loop; they share no mutable state and communicate only by messages. Available on the Dart Native platform, not on the web.

## Choosing an API

| Need | API |
|---|---|
| One computation, result returned | `Isolate.run(() => compute())` |
| Reuse a worker for many requests | `Isolate.spawn` + `ReceivePort`/`SendPort` |
| Run a separate program entrypoint | `Isolate.spawnUri` (slower, different isolate group) |
| Send a final result and exit | `Isolate.exit(port, result)` |
| Stop a worker | `Isolate.kill(priority)` or cooperative shutdown message |

`Isolate.run` spawns, runs, captures the result (or error), returns it and exits the isolate. It is the recommended default for one-off background work.

## Ports

- `ReceivePort` receives messages; its `sendPort` sends to it.
- A `SendPort` belongs to exactly one `ReceivePort`; one receive port can have many send ports.
- `ReceivePort` is a `Stream`.
- `RawReceivePort` is a lower-level port with a single handler; it can be converted to a `ReceivePort` with `ReceivePort.fromRawReceivePort`, which is useful for separating startup from later message handling.

### Two-way handshake

1. Main creates `ReceivePort` A and passes `A.sendPort` to the worker.
2. Worker creates `ReceivePort` B and sends `B.sendPort` back on A.
3. Both sides now hold a send port and can exchange messages.

## Sendability

Most objects can be sent, but not:

- objects with native resources (for example `Socket`);
- `ReceivePort`;
- `DynamicLibrary`;
- `Finalizable`, `Finalizer`, `NativeFinalizer`;
- `Pointer`;
- `UserTag`;
- instances marked `@pragma('vm:isolate-unsendable')`.

`Isolate.spawn` and `Isolate.exit` are subject to the same limits. `Isolate.run` transfers the result rather than copying it. Messages between isolates in the same group are cheaper than across groups.

## Designing a worker protocol

- Wrap requests with an id: `(int id, Request request)`.
- Keep a `Map<int, Completer<Response>>` so responses complete the right caller even if they arrive out of order.
- Send `RemoteError` (or a serializable error record) for failures; the receiving side completes with an error.
- Define a shutdown message and close ports on both sides.
- Bound the in-flight request count to apply backpressure.
- Decide what happens when the worker throws: restart, fail all pending, or propagate.

## Lifecycle

- A worker isolate stays alive while it has work or open ports; an open `ReceivePort` keeps the isolate alive.
- When the initial function returns, the isolate exits if no events remain.
- Always close ports and remove references so the isolate can be garbage-collected.
- `Isolate.addErrorListener` / `addOnExitListener` can observe failures and exit.

## Performance

- Spawning is not free; reuse workers for repeated work.
- Copying large messages is expensive; `Isolate.run` and `Isolate.exit` transfer the final result.
- Isolate groups share code; `spawnUri` does not.
- Parallelism is bounded by CPU cores; hundreds of isolates can be in flight but only some run at once.

## Web

The web platform has no isolates. Web workers are separate entrypoints compiled separately, and messages are copied. `dart.library.io` conditional imports are the usual way to keep isolate code off the web.

## Pitfalls

- Sending a closure that captures unsendable state.
- Forgetting to close a port, so the process never exits.
- Assuming isolates share globals: each has its own copy.
- Using synchronous blocking FFI across isolates without care; it can deadlock when the isolate limit is reached.
- No error listener, so a worker failure is silent.
- Unbounded messages, so memory grows faster than the worker drains.

## Sources

- Concurrency in Dart: https://dart.dev/language/concurrency
- Isolates: https://dart.dev/language/isolates

Accessed 2026-12-08.
