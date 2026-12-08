# Async allocation

## What an async method costs

An `async` method compiles to a state machine. For `async Task`/`Task<T>` the state machine is a struct, but it is boxed when the method suspends (the continuation is heap-allocated). Additional allocations come from:

- the `Task`/`Task<T>` object returned;
- closures and captured locals that become state-machine fields;
- `CancellationToken.Register` callbacks;
- `TaskCompletionSource` and continuations;
- exception objects on failure;
- `IAsyncEnumerable<T>` iterators and their enumerators.

A method that completes synchronously avoids some of this but not all.

## Reducing cost

1. **Avoid async when there is nothing to await.** A method that just returns a cached value should not be `async`.
2. **Use `ValueTask` carefully** when a hot API often completes synchronously. Await once, no double `AsTask`, no early `Result`. `Task` remains the documented default.
3. **Cache completed tasks** for common results (`Task.FromResult`, `Task.CompletedTask`) instead of allocating a new one.
4. **Avoid closures**: pass state explicitly or use `static` lambdas.
5. **Reuse `CancellationToken` registrations** where the design allows; do not register per item in a tight loop.
6. **`TaskCompletionSource`** with `TaskCreationOptions.RunContinuationsAsynchronously` when a continuation must not run inline (a correctness and latency choice, not only allocation).
7. **`IValueTaskSource`** for very high-throughput producers; this is advanced and must follow the same single-consumption rules.
8. **Bound concurrency**: `Parallel.ForEachAsync`, `SemaphoreSlim`, or a channel-backed worker. Unbounded `Task.WhenAll` over a large sequence allocates and exhausts resources.
9. **`ConfigureAwait(false)`** in libraries avoids context capture and its costs.
10. **Pool buffers** rather than allocating per operation.

## Do not trade correctness

- Never use `ValueTask` to "save an allocation" without a benchmark; it can enlarge the state machine of the caller.
- Never remove a `CancellationToken` for speed.
- Never make a method `async void` to avoid a `Task`; exceptions become unobservable.
- Never return a pooled buffer that outlives its lease.

## Measuring

Use BenchmarkDotNet with `[MemoryDiagnoser]` and compare `Task` versus `ValueTask`, before versus after, on the real workload. Report allocated bytes per operation and mean time together; a faster but more allocating path may still be right for latency, and vice versa.
