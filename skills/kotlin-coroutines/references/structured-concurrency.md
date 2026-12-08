# Structured concurrency

## Scope tree

Every coroutine lives in a tree. A `CoroutineScope` carries a `Job` and a `CoroutineContext`; `launch`/`async` create children of the job in scope.

```
applicationScope (SupervisorJob)
├── requestScope (Job)         created per request
│   ├── launch { loadA() }
│   └── async { loadB() }
└── backgroundScope (Job)
    └── launch { poll() }
```

Rules that follow from the tree:

- A parent completes only after all children complete.
- Cancelling a parent cancels all children.
- A failing child cancels its parent and siblings, unless the parent is a supervisor.
- A child cannot outlive its parent; if it must, it needs a different owner.

## Scopes you should and should not create

| Construct | Use |
|---|---|
| `coroutineScope { }` | Suspending function needs children and must fail as a whole |
| `supervisorScope { }` | Independent children; one failure must not kill siblings |
| `runBlocking { }` | `main` or tests bridging to blocking code only |
| `runTest { }` | Coroutine tests with virtual time |
| `CoroutineScope(context)` | Long-lived component scope, always cancelled by its owner |
| `GlobalScope` | Delicate; process-lifetime work only, with `@OptIn(DelicateCoroutinesApi::class)` and a stated reason |

Prefer passing a scope or being a `suspend` function over creating a scope inside a function. A scope created and forgotten is a leak.

## Jobs and supervision

- `Job()` is a plain job; child failure propagates.
- `SupervisorJob()` isolates children from each other's failures. It does not stop a child from failing; each child must handle its own exception.
- `supervisorScope` is the scoped form: it waits for children but only propagates its own failure.
- `async` under a supervisor requires `await()` or `invokeOnCompletion` to observe the failure; otherwise it is silent.

## Dispatchers

| Dispatcher | For |
|---|---|
| `Dispatchers.Default` | CPU-bound work |
| `Dispatchers.IO` | Blocking IO, files, sockets, JDBC |
| `Dispatchers.Main` | UI (Android main looper, JavaFX, etc.) |
| `Dispatchers.Unconfined` | Rare, event-loop-sensitive cases; not a default |
| `TestDispatcher` | Tests; replaces all of the above via `Dispatchers.setMain`/`runTest` |

`withContext(dispatcher)` switches for a block and restores the caller's context afterwards. Do not assume a dispatcher in library code; take it from the call site or the scope.

## Exceptions

- `launch`: an uncaught exception cancels the parent, then reaches `CoroutineExceptionHandler` at the root.
- `async`: an exception is stored in the `Deferred` and rethrown by `await()`.
- A child's `CoroutineExceptionHandler` is not used; the root's is.
- `CancellationException` is ignored by handlers and should be rethrown by user code.
- `runCatching` catches cancellation too; prefer explicit `try/catch` with a rethrow.

## Choosing a policy

1. All-or-nothing request: `coroutineScope`, fail the request on any child error.
2. Independent fan-out: `supervisorScope`, collect each `Result` explicitly.
3. Long-lived service: a supervisor scope owned by the service, cancelled on shutdown, with a root handler that logs.
4. Fire-and-forget: probably wrong; give the work an owner or a queue instead.
