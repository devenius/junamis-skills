# Async and lifecycle

## When to load this reference

Load when mapping how a FastAPI process starts, serves and stops: the ASGI lifespan, shared clients and pools, per-worker state, `async def` versus plain `def`, the threadpool boundary, or shutdown order. For threadpool sizing, event-loop lag, streaming, cancellation and background durability, load `fastapi-concurrency`; this reference covers the application lifecycle and the decision boundary.

## ASGI in one paragraph

The server calls the application with a `scope` (connection metadata), a `receive` callable (inbound events) and a `send` callable (outbound events). HTTP requests are one scope per request; WebSockets keep the scope for the connection. Before serving, the server sends `lifespan.startup`; on shutdown it sends `lifespan.shutdown`. FastAPI translates an `@asynccontextmanager` `lifespan` function into those events. A startup failure must stop the process rather than serve with partial state.

## Lifespan shape

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = make_http_client()
    app.state.engine = make_engine()
    try:
        yield
    finally:
        await app.state.http.aclose()
        await app.state.engine.dispose()

app = FastAPI(lifespan=lifespan)
```

- Acquire before `yield`, release after; put release in `finally` so a startup or request failure cannot skip it.
- Store shared objects on `app.state` or in a module-level holder created by the lifespan; do not create them at import.
- The `lifespan` parameter and `on_event("startup"/"shutdown")` are mutually exclusive: if `lifespan` is provided, event handlers are not called. Event handlers are deprecated.
- A mounted sub-application's lifespan does not run. Initialize its state in the parent or make it independent.
- Tests that need startup must use `with TestClient(app) as client:`; constructing the client without the context manager does not run lifespan.

## Per-worker reality

| Fact | Consequence |
|---|---|
| Each worker imports the app and runs its own lifespan | Every in-memory cache, scheduler and pool is multiplied by worker count |
| Workers do not share memory | Locks, counters and queues must live in a shared store |
| Reload mode runs a reloader plus a server process | Import-time side effects run at least twice during development |
| Shutdown is per worker | In-flight requests drain per worker; the proxy must stop routing before the grace period ends |
| A crash restarts one worker | Startup must be idempotent and safe to run concurrently |

Size pools against the dependency's connection limit divided by the expected worker count. "It worked with one worker" is not evidence for four.

## Startup order

1. Parse and validate settings; fail on a missing required value.
2. Create the engine/client and verify connectivity if the dependency is required to serve.
3. Build caches or load models that are required before the first request.
4. Mark readiness only after the app can serve; keep liveness independent of optional dependencies.
5. On shutdown: stop accepting, drain in-flight work within the grace period, close clients and pools, flush telemetry.

Do not run schema migrations in the app lifespan. Migrations are a separate, ordered deployment step with their own rollback; the application should fail closed if the schema is incompatible, not race other workers to migrate.

## Async versus sync

| Work | Declaration | Why |
|---|---|---|
| Async HTTP/database/cache driver | `async def` plus `await` | Keeps the event loop free |
| Blocking SDK or `requests` | Plain `def` | Runs in the bounded AnyIO threadpool |
| Blocking call inside an otherwise async path | `await anyio.to_thread.run_sync(...)` with a bounded limiter | Avoids blocking the loop without converting the whole path |
| CPU-heavy transform | Separate process or queue | Threads do not bypass the GIL |
| Short post-response notification | `BackgroundTasks` | Same process, no retry, lost on restart |
| Durable job | Queue plus idempotent consumer | Survives deploy and retry |

FastAPI runs plain `def` endpoints and plain `def` dependencies in the threadpool. That pool is bounded and shared with other sync work; a slow sync dependency consumes a token for the whole request. Do not "fix" a blocking call by wrapping CPU work in a thread, and do not raise the token limit without measuring downstream capacity.

## Detection

```bash
# Candidate blocking calls on async paths
rg -n "async def|requests\.|time\.sleep|open\(|\.execute\(|boto3|psycopg2" app/
# Sync endpoints and dependencies
rg -n "^def |^async def " app/
# Import-time side effects
rg -n "^[a-zA-Z_]+ = (make_|create_|connect|Client\(|Engine\()" app/
```

A candidate is not proof. Confirm with event-loop lag, request duration under concurrency, threadpool occupancy or a profiler. Load tests and benchmarks are run by the owner; do not claim a measurement you did not take.

## Shutdown

- Uvicorn stops accepting new connections and waits for in-flight requests up to its graceful-shutdown timeout; confirm the installed default with `uvicorn --help`.
- Long-lived streams, WebSockets and background tasks need an explicit stop condition; they can outlive the grace period.
- Release order is the reverse of acquisition: dependent clients first, shared pools last.
- A shutdown that hangs usually means a client without a timeout, a task that ignores cancellation, or cleanup waiting on a lock. Capture stacks before killing the process.

## Health

- **Liveness** answers "should this process be restarted?" It must not depend on the database, cache or a third-party API.
- **Readiness** answers "should this process receive traffic?" It may check required dependencies, with a short timeout and a cached result.
- Do not make readiness fail permanently on a transient dependency; that turns an outage into a restart loop.
- Health endpoints are part of the attack surface: keep them free of secrets, version detail and tenant data; decide whether they are public or restricted at the edge.

## Checklist

- [ ] Shared clients and pools are created in `lifespan`, not at import.
- [ ] Cleanup runs in `finally` and closes dependents before pools.
- [ ] The app is safe to start concurrently in several workers.
- [ ] No blocking call sits on an `async` path without evidence.
- [ ] Background work is explicitly in-process or durably queued.
- [ ] Liveness does not include optional dependencies.
- [ ] Migrations are a deployment step, not lifespan work.
- [ ] Tests that assert startup use `with TestClient(app)`.
- [ ] Shutdown behavior was observed under the real worker command or labeled not run.

## Sources

- ASGI, *Lifespan Protocol* — startup/shutdown events and failure semantics. https://asgi.readthedocs.io/en/latest/specs/lifespan.html — accessed 2026-12-08.
- FastAPI, *Lifespan Events* — context manager, deprecated events, sub-applications. https://fastapi.tiangolo.com/advanced/events/ — accessed 2026-12-08.
- FastAPI, *Concurrency and async / await* — `async def` versus threadpool execution for plain `def`. https://fastapi.tiangolo.com/async/ — accessed 2026-12-08.
- FastAPI, *Testing Events: lifespan and startup/shutdown* — `with TestClient(app)`. https://fastapi.tiangolo.com/advanced/testing-events/ — accessed 2026-12-08.
- Uvicorn, *Settings* — graceful shutdown and proxy-related server options. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- Starlette, *Lifespan* — lifespan state and test behavior. https://starlette.dev/lifespan/ — accessed 2026-12-08.
