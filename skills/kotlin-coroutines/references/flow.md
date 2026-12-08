# Flow and shared state

## Cold versus hot

| Kind | Created by | Behaviour |
|---|---|---|
| Cold `Flow` | `flow {}`, `flowOf`, `asFlow`, operators | Runs once per collector; lazy; no state |
| `SharedFlow` | `MutableSharedFlow()` | Hot broadcast; no value by default; `replay` cache |
| `StateFlow` | `MutableStateFlow(initial)` | Hot; always has a value; conflated; emits on change |

A cold flow with a database call runs that call for every collector. Convert when several consumers need the same upstream work:

```kotlin
val state: StateFlow<UiState> = source
    .map(::toUiState)
    .stateIn(scope, SharingStarted.WhileSubscribed(5_000), UiState.Loading)
```

`stateIn`/`shareIn` start upstream according to `SharingStarted` (`Eagerly`, `Lazily`, `WhileSubscribed`). Choose deliberately: `Eagerly` runs even with no subscriber.

## Operators

- Transformation: `map`, `filter`, `transform`, `scan`, `runningFold`.
- Context: `flowOn(dispatcher)` changes the upstream context only.
- Buffering: `buffer`, `conflate`, `collectLatest`; `flatMapMerge`/`flatMapConcat`/`flatMapLatest` for inner flows.
- Combination: `zip`, `combine`, `merge`.
- Lifecycle: `onStart`, `onCompletion`, `onEach`, `take`, `takeWhile`, `debounce`, `sample`.
- Errors: `catch` handles upstream exceptions only; `retry`/`retryWhen` restart upstream.

Rules:

- `emit` must run in the same context as the `flow {}` builder. Use `flowOn` for upstream, `channelFlow` for concurrent emission.
- `.catch {}` does not see exceptions from the collector; wrap `collect` in `try/catch`.
- Preserve exception transparency: if you catch inside `flow {}`, rethrow what you do not handle.
- `collectLatest` cancels the previous collector body; use it when only the newest value matters, not for ordered side effects.

## Shared mutable state

Three safe answers:

1. **Confine** the state to one coroutine (a single actor-like loop or a single-threaded dispatcher).
2. **Atomic update** with `MutableStateFlow.update { }` or atomics.
3. **Mutual exclusion** with `Mutex` or a dispatcher that serialises access.

```kotlin
private val _count = MutableStateFlow(0)
val count: StateFlow<Int> = _count.asStateFlow()

fun increment() {
    _count.update { it + 1 }   // atomic read-modify-write
}
```

`_count.value = _count.value + 1` is not atomic and loses updates under concurrency. Do not store mutable objects in `StateFlow`: mutating in place does not emit, because the value is the same reference.

## Exposing flows

Keep the mutable flow private and expose a read-only type (`asStateFlow()`, `asSharedFlow()`). Otherwise callers can cast back and mutate state. For event streams, prefer `SharedFlow` over `StateFlow`: a `StateFlow` conflates and replays the last event to new subscribers, which duplicates events.

## Backpressure and buffers

A fast producer and a slow collector suspend by default. `buffer(n)` trades memory for throughput; `conflate()` drops intermediate values; `collectLatest` cancels the slow work. An unbounded buffer is a memory leak with extra steps. Size buffers from measured throughput, not habit.

## Testing flows

Collect with virtual time in `runTest`, assert the exact sequence and completion, and assert failure with `catch` or `assertFailsWith`. Turbine's `test {}` is convenient if the project already depends on it; do not add a library just to test one flow.
