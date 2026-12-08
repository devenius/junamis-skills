# Async and await

## Defaults

Return `Task` or `Task<T>` from asynchronous methods. Async methods are for I/O-bound or naturally asynchronous work, not for wrapping CPU work (use `Task.Run` deliberately at the boundary, if at all).

```csharp
public async Task<Order> GetOrderAsync(int id, CancellationToken ct)
{
    Order? order = await _store.FindAsync(id, ct);
    return order ?? throw new KeyNotFoundException($"Order {id} not found");
}
```

## Cancellation

- Accept `CancellationToken` as the last parameter of cancellable public methods.
- Pass it to every call that accepts one.
- Do not swallow `OperationCanceledException` unless you are converting it to a result.
- Do not check the token manually when the callee already does; do check before expensive non-cancellable work.
- `Task.Delay(timeout, ct)` for timeouts; `CancellationTokenSource.CreateLinkedTokenSource` to combine.

## Never block

`.Result`, `.Wait()` and `.GetAwaiter().GetResult()` on an incomplete task can deadlock in a context with a synchronisation context and always risk thread-pool starvation. They also wrap exceptions in `AggregateException`. Make the call chain async instead.

`async void` is only for event handlers: the caller cannot await it and cannot observe its exception, which crashes the process. An `async Task` method can be awaited and its exceptions handled.

## ConfigureAwait

- Library code: `ConfigureAwait(false)` avoids resuming on the caller's context.
- Application code (UI, ASP.NET Core request handlers): no synchronisation context is captured in ASP.NET Core, so the default is fine; in UI code, capture deliberately.

## ValueTask

`ValueTask`/`ValueTask<T>` avoids an allocation when the result is often synchronous. Rules from the API documentation:

- await it once;
- do not call `AsTask()` more than once;
- do not read `.Result` before completion or use it multiple times;
- do not mix consumption techniques.

Use it when a method is called very frequently and frequently completes synchronously, and only after the tradeoff is understood: it is larger than a `Task` reference, copies more, and enlarges the async state machine of callers. The documented default remains `Task`/`Task<T>`; `ValueTask` needs a measured reason. `ValueTask` is not a drop-in for `Task.WhenAll`/`WhenAny` without `AsTask()`.

## Concurrency composition

- `Task.WhenAll` for independent work; await it once.
- `Task.WhenAny` for timeouts or racing, then observe the winner and cancel the rest through a linked token.
- `Parallel.ForEachAsync` for bounded parallel async work with a cancellation token.
- Bound concurrency explicitly; unbounded `Task.WhenAll` over a large sequence exhausts memory and connections.
- `IAsyncEnumerable<T>` for streaming with `await foreach`, with `[EnumeratorCancellation]` when forwarding the token.

## Exceptions and disposal

- `await` rethrows the first exception of a faulted task; `Task.WhenAll` aggregates and throws one, but all exceptions are on the task.
- Always `await using` `IAsyncDisposable` resources.
- Do not launch background work in a constructor or property getter.

## Testing

Cover the happy path, one failure path and cancellation. A test that only awaits success does not test the token or the disposal.
