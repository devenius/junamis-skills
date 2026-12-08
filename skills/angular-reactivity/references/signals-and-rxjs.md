# Signals and RxJS

Load this when choosing a reactive model or fixing a stream.

## Signal rules

- `signal(initial)` is writable local state. `computed(fn)` is lazy derived state. `effect(fn)` is for side effects that leave the reactive graph.
- Read signals in a reactive context: template, `computed`, `effect`, `toSignal`. Reads in event handlers are untracked.
- Never write a signal inside `computed`.
- Do not use `effect` to compute state; use `computed`.
- `untracked(fn)` prevents a read from becoming a dependency.
- Provide an equality function for objects that are structurally equal.
- Register cleanup with `onCleanup` for timers, listeners and subscriptions.
- `effect` needs an injection context or an explicit injector.
- `linkedSignal` (where available) is a writable derivation from a source; use it for "reset when the source changes" state.

## Effect checklist

Before writing an effect, answer:

1. Is this derived state? If yes, use `computed`.
2. Is this an action? If yes, call it from the event handler.
3. Is this synchronization with something outside Angular (DOM, storage, analytics, a non-Angular library)? If yes, an effect is appropriate.
4. Does the effect write a signal it also reads? If yes, redesign.
5. Is cleanup registered?

## RxJS operator guide

| Intent | Operator | Example |
|---|---|---|
| Cancel previous | `switchMap` | search, route param, latest selection |
| Run all concurrently | `mergeMap` | independent writes |
| Preserve order | `concatMap` | queued saves |
| Ignore while busy | `exhaustMap` | submit button |
| Debounce input | `debounceTime` + `distinctUntilChanged` | autocomplete |
| Share one request | `shareReplay({ refCount: true, bufferSize: 1 })` | multiple consumers |
| Recover locally | `catchError` inside the pipeline | keep the outer stream alive |
| Finish on destroy | `takeUntilDestroyed(destroyRef)` | component-scoped |
| Retry with backoff | `retry({ count, delay })` | transient network |

Rules:

- Avoid nested `subscribe`; it loses cancellation and error propagation.
- Choose the flattening operator by intent, not by habit.
- Handle errors where the stream can continue.
- Do not subscribe twice to a cold HTTP observable; share or convert once.
- A `BehaviorSubject` is state plus a stream; do not duplicate it with a signal.

## Interop

```ts
// stream -> signal (needs an injection context by default)
readonly users = toSignal(this.users$, { initialValue: [] as User[] });

// signal -> stream (only when leaving the signal graph)
readonly query$ = toObservable(this.query);
```

Rules:

- Choose an explicit `initialValue`; it defines the loading state.
- `toSignal` subscribes immediately and unsubscribes with the injection context.
- Do not ping-pong a value between a signal and a stream; one owner.
- Keep the HTTP layer in the service and expose a signal or stream from it.

## Async pipe

- Manages subscribe/unsubscribe automatically.
- Multiple `async` pipes on a cold observable cause multiple requests; share or convert once.
- Handle `null` before the first emission.
- Prefer `@if (vm$ | async; as vm)` over repeating the pipe.

## Async data states

For every async view, define:

- loading,
- empty,
- error,
- success,
- cancellation,
- retry/refresh.

Use a discriminated union or an explicit state object rather than parallel booleans.

## Subscription cleanup checklist

- Async pipe or `toSignal` where possible.
- Otherwise `takeUntilDestroyed` inside an injection context, or a `DestroyRef` callback.
- Clear timers and intervals.
- Remove DOM listeners.
- Complete server-side streams.
- Verify with a test that no update happens after destroy.
