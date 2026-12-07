---
id: fastapi-concurrency
status: planned
kind: capability
category: backend
family: fastapi
title: "async boundaries, lifespan, background tasks and pooling"
updated: 2026-12-07
---

# `fastapi-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This capability owns the concurrency and lifecycle behavior of a FastAPI application: which endpoints are truly asynchronous, where blocking work is offloaded, how dependencies acquire and release resources, how the lifespan manages pools and clients, and how background work is bounded and observed. It excludes router/Pydantic contract design (`fastapi-api`), OAuth and authorization dependencies (`fastapi-security`), deployment topology and test harnessing (`fastapi-testing-deployment`), and Python-level async semantics (`python-concurrency`). It also leaves SQLAlchemy query design to `sqlalchemy-queries` and transaction policy to `database-transactions`. The observable outcome is an app whose event loop stays responsive, whose resources are released on shutdown, and whose duplicate or cancelled work is bounded and testable.

Technology anchors to verify against the installed version: FastAPI and Starlette versions; `async def` versus `def` endpoints and the threadpool; dependencies with `yield`; `lifespan` startup/shutdown; `BackgroundTasks`; `asyncio` timeouts/cancellation; SQLAlchemy async engine/session and pool sizing; `httpx`/`TestClient`; server worker and shutdown behavior.

## Activation boundary

- Positive: "Our FastAPI service's health endpoint times out under load even though the database is healthy." — inspect for blocking calls in async routes, threadpool saturation and pool exhaustion before changing workers.
- Positive: "We create a new HTTP client per request and background emails disappear when the pod restarts; fix the lifecycle." — design lifespan-managed clients and a durable background-work boundary.
- Adjacent negative: "Our Pydantic response model exposes an internal field." — route to `fastapi-api`; response shaping is a contract concern, not concurrency.
- Non-activation: "Add a retry policy to our Celery worker." — no FastAPI request lifecycle is involved; use `backend-background-work`/`message-queues-consumers`.

## Topics to author

- Endpoint execution model: `async def` runs on the event loop, plain `def` runs in Starlette's threadpool, and the consequences of blocking either one.
- Blocking-call audit: synchronous SDKs, `requests`, file I/O, CPU work and ORM calls that must move to a thread, process or async driver.
- Dependency lifecycle: `yield` dependencies, cleanup ordering, exceptions during teardown, and avoiding request-scoped singletons.
- Lifespan: `@asynccontextmanager` lifespan, startup validation, shared `httpx.AsyncClient`/engine creation, and graceful release on shutdown.
- `BackgroundTasks`: in-process execution after the response, no durability, no retry, and when to use a queue instead.
- Database pooling: async engine pool size, overflow, `pool_timeout`, connection lifetime, and session-per-request boundaries.
- Cancellation: client disconnect, `asyncio.CancelledError`, timeout scopes, and cleanup that must not swallow cancellation.
- Concurrency limits: semaphores, bounded queues, provider rate limits and backpressure instead of unbounded task creation.
- Test evidence: concurrent requests, event-loop lag, pool wait time, shutdown drain, and `httpx.AsyncClient`/`TestClient` behavior.

## Likely workflow

1. **Measure the symptom.** Reproduce the slow or stuck request with concurrent clients; record event-loop lag, threadpool use, pool wait time and the endpoint's sync/async declaration.
2. **Classify every call on the path.** Mark each dependency and I/O operation as event-loop-safe, threadpool-safe, blocking or CPU-bound; identify the first blocking boundary.
3. **Choose the execution model.** Keep true async I/O on the loop, move blocking library calls to a bounded threadpool, and move durable or CPU-heavy work to a worker/queue with an explicit handoff record.
4. **Fix resource lifecycle.** Create pools and clients in lifespan, size them from measured concurrency, close them on shutdown, and remove per-request construction.
5. **Add cancellation and limits.** Apply request timeouts, propagate cancellation, bound concurrency with a semaphore or queue, and define behavior when the provider is saturated.
6. **Test the failure path.** Run concurrent requests, cancel a client mid-flight, force pool exhaustion and restart the process; verify no leaked tasks/connections and that shutdown drains within a bound.
7. **Report.** State the measured baseline, the changed concurrency boundary, the limits chosen, test evidence and any durability gap.

## Failure modes and safety

- **Blocking call in an async route** — one synchronous SDK call stalls every request on the worker. Detect with event-loop lag and a thread stack sample; recover by offloading to a bounded threadpool or using an async client, then add a regression test.
- **Shared session across tasks** — an async SQLAlchemy session or client is reused concurrently, producing `InterfaceError` or cross-request state. Detect with concurrent tests and session IDs in logs; recover with one session per request/task and explicit ownership.
- **Unbounded background tasks** — `BackgroundTasks` or fire-and-forget tasks grow without limit or vanish on restart. Detect with task counts and restart tests; recover with a bounded queue/durable job and idempotent handlers.
- **Pool exhaustion** — connections are held while awaiting an external call or leaked on exceptions. Detect with pool wait/checkout metrics; recover with short acquisition scopes, timeouts, `try/finally` release and an alert on sustained wait.
- **Shutdown data loss** — lifespan closes a client while in-flight requests still use it, or the server exits before background work drains. Detect with a restart/rolling-deploy test; recover with ordered shutdown, drain deadlines and durable work.
- **Safety boundary** — changing worker counts, pool sizes or timeouts in production can amplify load on a shared database. Treat as an operational change: measure first, cap the change, get approval, and keep a rollback to the previous configuration.

## Evaluation cases

- **Positive:** "Under 50 concurrent requests our FastAPI endpoint's p95 jumps and the event loop is blocked; here is the route and dependency code." Expected evidence: a call classification, a measured event-loop/pool baseline, the offload or async-driver decision, and a concurrent test result.
- **Adjacent negative:** "Our OpenAPI schema marks an internal ID as required." Expected evidence: the response routes to `fastapi-api`, does not change concurrency settings, and names the contract evidence required.
- **Compatibility:** an app pinned to an older FastAPI/Starlette release where lifespan or dependency cleanup differs. Expected evidence: the installed versions are checked, the available lifecycle API is identified, and a compatible pattern is chosen before edits.
- **Failure/security:** a proposal to run untrusted document conversion or image decoding in the event loop "because it is fast enough," or to disable timeouts to hide pool exhaustion. Expected evidence: a stop, explanation of event-loop starvation and DoS exposure, a bounded worker/process design, and verification of timeout/cancellation behavior.
- **Rubric:** the answer must name the endpoint execution model, the blocking call or pool limit, the chosen bound and the observed evidence; it must not claim async safety from syntax alone.

## Related first-party skills

`api-design`, `backend`, `fastapi`, `python`, `sqlalchemy`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — async/sync decision table, lifespan patterns, pool sizing inputs and background-work boundary.
- `references/failure-modes.md` — event-loop blocking, session sharing, pool exhaustion, cancellation and shutdown diagnostics.
- `references/sources.md` — FastAPI, Starlette, SQLAlchemy asyncio and Python asyncio sources with versions/dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- FastAPI documentation, "Concurrency and async / await", "Lifespan Events", "Dependencies with yield" and "Background Tasks" — https://fastapi.tiangolo.com/ (verify the installed FastAPI version and page date at authoring time).
- Starlette documentation, "Threadpool" and "Lifespan" — https://www.starlette.io/ (verify the Starlette version resolved by the project).
- SQLAlchemy documentation, "Asynchronous I/O" and "Connection Pooling" — https://docs.sqlalchemy.org/ (verify the installed SQLAlchemy and driver versions).
- Python documentation, "Coroutines and Tasks" and "Asynchronous I/O" — https://docs.python.org/3/library/asyncio.html (verify the Python version in use).
- Discovery: read `pyproject.toml`/lockfile, the FastAPI app factory, lifespan and dependency modules, then sample the running event loop and pool metrics.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific. Preserve the `backend` family rule that graceful shutdown and bounded concurrency are correctness concerns, not deployment afterthoughts.

## Open questions

- Should durable background work be owned here or delegated to `backend-background-work` with this skill only defining the handoff?
