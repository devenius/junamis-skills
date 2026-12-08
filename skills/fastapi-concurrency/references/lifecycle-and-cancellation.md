# Lifecycle, pools, background work and cancellation

## When to load this reference

Load when designing shared clients and pools, when resources leak across requests or restarts, when background work must be classified as durable or loss-tolerant, or when shutdown, timeout or client-disconnect behavior is in question.

## Lifespan ownership

Use one `lifespan` context manager for process-scoped resources:

```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app):
    app.state.http = make_client()
    app.state.engine = make_engine()
    try:
        yield
    finally:
        await app.state.http.aclose()
        await app.state.engine.dispose()
```

Rules:

- Create the client or engine once per process, not per request and not at import time.
- Store it on `app.state` or provide it through a dependency with `yield`.
- Release in reverse acquisition order in `finally`.
- Do not use `startup`/`shutdown` events in new code; FastAPI documents them as deprecated and ignores them when a `lifespan` is supplied.
- Mounted sub-applications do not run their own lifespan; register resources on the main app.
- A lifespan startup failure should fail the process or the readiness probe, not serve traffic with half-initialized state.

Testing note: the `TestClient` runs lifespan only when used as a context manager. An `httpx.AsyncClient` with `ASGITransport` does not trigger lifespan events; use an explicit lifespan manager or the framework's documented pattern.

## Dependency scopes

Dependencies with `yield` run their exit code after the response by default (`scope="request"`). Use `Depends(dependency, scope="function")` when the resource must be released before the response is sent. A function-scoped dependency may depend on both function- and request-scoped dependencies; a request-scoped dependency may depend only on request-scoped sub-dependencies.

If you catch an exception after the yield, re-raise it unless you deliberately convert it. Swallowing it hides the failure from logs and error handlers.

## Pool sizing worksheet

Use measured or configured values; do not invent defaults.

| Input | Where to read it | Why it matters |
|---|---|---|
| Worker processes | Server command, container spec | Each worker owns its own pool. |
| Target in-flight requests per worker | Load test or SLO | Drives checkout concurrency. |
| Database connection limit | Database configuration | Hard ceiling across all workers. |
| Pool size and overflow | Engine configuration | Per-worker ceiling. |
| Pool wait timeout | Engine configuration | Bounds queueing. |
| Statement/lock timeout | Engine or driver | Bounds a checked-out connection's hold time. |
| External provider limit | Provider documentation | Prevents 429 storms. |

Constraint: `workers * (pool_size + max_overflow) <= database_connection_budget - reserved`. If it fails, bound in-flight work, shorten transactions, or add a pooler. Raising the pool alone moves the queue into the database.

Connection lifetime:

- Acquire late and release early; never hold a connection while awaiting an unrelated external call.
- One session per request or task. Async sessions are not safe to share across concurrent tasks.
- Use `try/finally` or a context manager so exceptions release the connection.
- Set `pool_recycle`/max lifetime below the database or proxy idle cutoff, with a value verified against the deployed topology.
- Alert on sustained checkout wait, not only on timeouts.

## Background work boundary

| Requirement | Use | Do not use |
|---|---|---|
| Short notification after response, loss acceptable | `BackgroundTasks` | It for retries, scheduling or cross-restart delivery |
| Work must survive deploy/restart | Durable queue with idempotent consumer | In-process task or `asyncio.create_task` |
| CPU-heavy processing | Worker process or queue | Event loop or shared threadpool |
| Ordered per-entity work | Queue with a partition key | Unordered fire-and-forget tasks |
| Delayed or scheduled work | Scheduler/queue delay | `asyncio.sleep` in a request |

`BackgroundTasks` runs after the response in the same process. It has no persistence, retry, deduplication or backpressure. If the process restarts, the task is lost. That is acceptable only when the product accepts the loss.

Fire-and-forget tasks need an owner: keep a set of tasks, add a done callback, log exceptions, and cancel or await them on shutdown. An unreferenced task can be garbage-collected and its exception can vanish.

## Timeouts and cancellation

- Set connect, read and total timeouts on every HTTP client. A default of "no timeout" means a stuck dependency can hold a worker forever.
- Bound the whole handler with `asyncio.timeout` or an AnyIO cancel scope where a single deadline is required.
- `asyncio.CancelledError` inherits from `BaseException`; `except Exception` will not swallow it. Do not use bare `except:` or `except BaseException:` around awaited work.
- On cancellation, release resources in `finally`, re-raise, and avoid writing a partial result that looks complete.
- For client disconnect, stream responses so the framework can observe the disconnect; stop producing and close the iterator.
- A timeout must map to a stable error response and must not trigger an unbounded retry.
- Cancellation is cooperative: a blocking C call or a synchronous driver may not stop promptly. That is another reason to keep blocking work off the loop.

## Streaming

- Use `StreamingResponse` or an SSE response with an async iterator; do not assemble a large body in memory first.
- Bound chunk size and total duration.
- Stop when the client disconnects; do not keep producing into a closed connection.
- Do not perform blocking serialization per chunk on the loop.
- Ensure the stream's cleanup runs if the generator is closed early.

## Shutdown sequence

1. Stop accepting new requests (server behavior).
2. Allow in-flight requests to finish within the configured grace period.
3. Release process-scoped resources in lifespan after the yield.
4. Flush or hand off durable background work.
5. Exit with a defined code; force termination only after the deadline.

The server's graceful-shutdown timeout must exceed the slowest expected request plus cleanup, and the platform's termination grace period must exceed the server timeout.

## Evidence template

```text
Scenario: <blocking route | pool exhaustion | cancellation | shutdown | background loss>
Versions: <fastapi, starlette, anyio, uvicorn, python, driver>
Load: <concurrency, duration, arrival model>
Observed: <latency percentiles, loop lag, threadpool wait, pool wait, errors>
Change: <execution model, limits, timeouts>
Result: <before/after, run count, spread>
Not exercised: <path or environment>
Status: passed | failed | blocked
```

## Sources

- FastAPI 0.165.2, *Lifespan Events* (accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/events/
- FastAPI 0.165.2, *Dependencies with yield* (scope and cleanup ordering; accessed 2026-12-08): https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/
- FastAPI 0.165.2, *Background Tasks* (accessed 2026-12-08): https://fastapi.tiangolo.com/tutorial/background-tasks/
- FastAPI 0.165.2, *Async Tests* (AsyncClient does not trigger lifespan; accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/async-tests/
- Starlette 1.10.0, *Thread Pool* (accessed 2026-12-08): https://starlette.dev/threadpool/
- Uvicorn settings documentation (current at access; verify the installed 0.56.0) (`--timeout-graceful-shutdown`; accessed 2026-12-08): https://github.com/encode/uvicorn/blob/master/docs/settings.md

Checked 2026-12-08. Pool parameter names and defaults belong to the installed driver; verify them there.
