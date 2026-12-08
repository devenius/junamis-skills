---
name: fastapi-concurrency
description: "Diagnose and fix FastAPI concurrency and lifecycle behavior: async versus sync endpoints, threadpool saturation, blocking I/O, lifespan-managed clients and pools, background tasks, streaming, timeouts and cancellation. Use when requests stall under load, a health check times out, clients or pools leak across requests, or background work vanishes on restart. Does not own route contracts, auth, test harnessing or deployment topology."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastapi
  category: backend
  kind: capability
---

# FastAPI concurrency

FastAPI runs `async def` endpoints on the event loop and plain `def` endpoints in a threadpool. That single distinction decides whether one slow call stalls a worker or merely occupies a thread. Everything else in this skill follows from it: classify every call on the request path, bound the resources that carry it, give each resource an owner and a release path, and prove the behavior with concurrent requests rather than syntax.

## Purpose and activation

Activate when the task is to:

- explain a latency or timeout symptom under concurrent load in a FastAPI service;
- decide whether an endpoint, dependency or library call should be `async def` or `def`;
- audit for blocking work on the event loop: synchronous SDKs, `requests`, file I/O, CPU-heavy transforms, blocking ORM calls;
- move shared clients and connection pools into `lifespan` and close them on shutdown;
- size and bound database pools, HTTP client pools, semaphores and background task queues;
- design background work that is either explicitly in-process or durably handed to a queue;
- add request timeouts, propagate cancellation and define behavior on client disconnect;
- stream large responses without buffering them in memory or blocking the loop.

Outcome: a named execution model per endpoint, a measured baseline, bounded concurrency and resource lifetimes, and a test that exercises the failure path. Async syntax alone is not evidence of async safety.

## When not to use

- The task is request/response models, status codes, routers or OpenAPI: use `fastapi-api`.
- The task is authentication, authorization, CORS or security headers: use `fastapi-security`.
- The task is test harnessing, dependency override strategy, server topology or containers: use `fastapi-testing-deployment`.
- The question is Python-level `asyncio`, threads or processes outside FastAPI: use `python-concurrency` (planned); apply this skill's request-lifecycle method and record the gap.
- The question is SQLAlchemy query shape, eager loading or index design: use `sqlalchemy-queries` (planned) or `database`; this skill owns session and pool lifetime only.
- The task is capacity planning, load-test design or a service-wide saturation SLO: use `backend-performance` or `testing-load`; this skill consumes the measurement.
- The work must survive a process restart and needs retries or scheduling: use `backend-background-work` and the queue skill; `BackgroundTasks` is not durable.
- Users are failing right now: stabilise and roll back with `reliability-incident-response`, then diagnose.
- The change would remove a timeout, disable cancellation or run untrusted CPU work on the loop to "make it faster": stop.

## Project discovery

Record before editing:

| Area | Evidence to collect |
|---|---|
| Versions | FastAPI, Starlette, AnyIO, Uvicorn, Python version and the async driver. FastAPI 0.165.2 requires Python 3.11+; confirm the installed versions, not this line. |
| Endpoint model | Every route's declaration (`async def` or `def`), its dependencies and middleware. Sync dependencies consume threadpool tokens too. |
| Threadpool | Whether `anyio.to_thread.current_default_thread_limiter().total_tokens` is changed. Starlette documents a default of 40 tokens shared across sync endpoints, sync dependencies, file responses and uploads. |
| Clients and pools | Where HTTP clients, database engines, caches and SDK clients are created. Per-request construction is the usual leak. |
| Lifespan | Whether the app uses `lifespan`, the deprecated `startup`/`shutdown` events, or neither; what is acquired and released. |
| Background work | `BackgroundTasks` usage, fire-and-forget `asyncio.create_task`, thread pools and any queue handoff. |
| Limits | Server concurrency limits, proxy timeouts, database `pool_size`/`max_overflow`/`pool_timeout`, HTTP client limits and per-provider rate limits. |
| Evidence | Event-loop lag, request duration, threadpool wait, pool checkout wait, task counts, restart behavior and logs around shutdown. |
| Acceptance | The reproduced symptom, the target metric and the failure path that must be demonstrated. |

Read-only discovery commands (the user runs load and tests):

```bash
python -V
python -c "import fastapi, starlette, anyio, uvicorn; print(fastapi.__version__, starlette.__version__, anyio.__version__, uvicorn.__version__)"
python -c "import anyio.to_thread as t; print(t.current_default_thread_limiter().total_tokens)"
rg -n "^(async )?def |BackgroundTasks|asyncio.create_task|lifespan|on_event" app/
```

## Workflow

1. **Reproduce the symptom.** Drive the endpoint with concurrency that matches production and record latency distribution, error rate, event-loop lag, threadpool occupancy and pool wait. Do not change worker counts first; that masks the constraint.
2. **Classify every call on the path.** For the route, dependencies, middleware and serializer, mark each I/O call as event-loop-safe, threadpool-safe, blocking or CPU-bound. The first blocking boundary on an async path is the defect.
3. **Choose the execution model.** Use the table below. Move work to the cheapest correct model rather than converting everything to `async def`.
4. **Fix resource lifetime.** Create shared clients and pools once in `lifespan`, store them on `app.state`, inject them through dependencies, and close them after the yield. Remove per-request clients and module-import side effects.
5. **Bound and time out.** Cap concurrency with a semaphore or server limit, set connect/read/total timeouts on every client, bound pool wait, and propagate cancellation with `asyncio.timeout` (Python 3.11+) or the AnyIO equivalent.
6. **Define background behavior.** Keep `BackgroundTasks` only for short, loss-tolerant, same-process work after the response; otherwise write a durable handoff record and enqueue it.
7. **Test the failure path.** Run concurrent requests, force pool exhaustion, cancel a client mid-flight, restart during in-flight work, and assert cleanup, bounded latency and no leaked tasks or connections.
8. **Report.** State the baseline, the execution model chosen per endpoint, the limits and timeouts, the test evidence and any durability gap.

### Execution model selection

| Work | Model | Notes |
|---|---|---|
| Async HTTP/database/cache driver | `async def` and `await` | Keeps the loop free; still bound concurrency and set timeouts. |
| Blocking SDK or `requests` that cannot change | Plain `def` endpoint or `run_in_threadpool` | Uses the shared threadpool; size it deliberately and keep calls short. |
| Blocking call inside an otherwise async path | `await anyio.to_thread.run_sync(...)` with a bounded limiter | Do not call blocking code directly inside `async def`. |
| CPU-heavy transform, image or document decoding | Separate worker process or queue | The threadpool does not bypass the GIL; the event loop must not run it. |
| Short post-response notification | `BackgroundTasks` | Same process, no retry, lost on restart. |
| Durable job, retry or schedule | Queue plus idempotent consumer | This skill defines the handoff; the queue skill owns delivery semantics. |
| Large response | `StreamingResponse` or SSE with an async iterator | Bound chunk size and stop on disconnect; do not build the whole body first. |

### Decision points

- **Convert to async or offload?** Convert only when an async driver exists and the call is genuinely I/O-bound. Offload when the library is synchronous; do not wrap CPU work in a thread and call it fixed.
- **Threadpool or process pool?** Threads suit blocking I/O; processes suit CPU work. Raising the threadpool token count raises memory and downstream pressure, so pair it with pool and provider limits.
- **More workers or fix the handler?** Add workers only after per-request cost and blocking calls are addressed; workers multiply connections to every dependency.
- **`BackgroundTasks` or queue?** If losing the work on deploy is acceptable and it takes milliseconds, `BackgroundTasks`; otherwise queue it.
- **Timeout or cancel?** A timeout bounds waiting; cancellation stops work. Set both, and ensure cleanup runs in `finally` without swallowing `CancelledError`.

## Correctness, security, performance and operations

**Correctness.** One session or client per request or task, never shared across concurrent tasks. `async` SQLAlchemy sessions and HTTP clients are not concurrency-safe. Dependencies with `yield` run their exit code after the response by default; use `Depends(scope="function")` when cleanup must happen before the response is sent. Re-raise exceptions caught in a yield dependency or the failure disappears from logs. Ensure shutdown ordering releases consumers before producers.

**Security.** Never run untrusted document conversion, image decoding, regex or template rendering on the event loop: it is a denial-of-service vector. Treat timeouts as a security control, not a tuning knob. Do not log request bodies, tokens or personal data from background tasks. A background task inherits the process identity, so validate and authorize before enqueueing, not inside the task.

**Performance.** Measure event-loop lag and threadpool wait, not just CPU. A blocked loop shows low CPU and high latency. Report pool wait and downstream latency alongside request latency. Raising a pool without bounding in-flight work moves the queue into the database. Keep streaming chunk sizes and JSON serialization in the measured path; a fast handler can still bottleneck on serialization.

**Operations.** Bound every new queue, semaphore, pool and timeout, and expose rejection or wait metrics. Set `--timeout-graceful-shutdown` on the server so shutdown is finite, and ensure lifespan cleanup completes inside that budget. Alert on sustained pool wait and event-loop lag. Treat worker, pool and timeout changes as production changes: measure, cap, get approval and keep the previous configuration for rollback.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Blocking call in `async def` | Latency rises across unrelated routes; event-loop lag spikes; low CPU | Move to an async driver, `run_in_threadpool` or a worker; add a concurrent regression test |
| Threadpool saturation | Sync endpoints and sync dependencies queue; token count is at the limit | Shorten blocking calls, bound them, or raise tokens together with downstream limits |
| Shared session across tasks | `InterfaceError`, cross-request state or intermittent wrong rows under concurrency | One session per request/task with explicit ownership and `finally` release |
| Per-request client construction | Connection churn, TLS handshakes, socket exhaustion, slow p99 | Create the client in `lifespan`, inject it, close it on shutdown |
| Pool exhaustion | Checkout wait climbs; timeouts and retries amplify load | Short acquisition scopes, `pool_timeout`, bounded concurrency, alert on wait |
| Unbounded background tasks | Task count and memory grow; work disappears on restart | Bound the queue; move durable work to a queue with idempotent handlers |
| Swallowed cancellation | Client disconnects leave work running; shutdown hangs | Re-raise `CancelledError`, clean up in `finally`, do not catch broad `BaseException` |
| Shutdown data loss | Restart drops in-flight requests or closes clients too early | Ordered shutdown, drain deadline, durable handoff, restart test |
| Stream never ends | Response buffers fully or hangs after client disconnect | Stream with bounded chunks, stop on disconnect, close the iterator |
| Unverified "async is faster" claim | No before/after measurement | Report the baseline and the measured delta or mark it unverified |

When the symptom cannot be reproduced, say which load, dependency or timing path was not exercised and keep the diagnosis conditional.

## Verification and completion criteria

The user runs the tests and load; this skill defines what evidence counts.

- Concurrent test: N simultaneous requests to the affected route, asserting status, latency bound and absence of cross-request state.
- Blocking regression: a test that proves the call no longer runs on the loop (loop-lag probe or a deliberately slow dependency that does not stall a concurrent health request).
- Pool test: force exhaustion and assert a bounded, mapped error rather than an indefinite hang.
- Cancellation test: disconnect or cancel mid-request and assert cleanup ran once and no task remains.
- Shutdown test: send a request, trigger shutdown, assert in-flight work completes or fails within the deadline and clients close.
- Restart test: confirm background work is either completed, safely retried, or explicitly documented as lost.

Complete when:

- each endpoint on the path has a stated execution model and the blocking calls are named;
- shared resources are created in `lifespan`, injected, bounded and closed;
- every external call has a timeout and cancellation path;
- background work is explicitly classified as loss-tolerant or durable;
- measured evidence covers the failure path, not only the happy path;
- unmeasured signals and residual risk are listed, and no test is reported as passed unless it ran.

## Related first-party skills

Load only what the task needs; family links are advisory.

- `fastapi` — family entry point, app structure and lifespan placement.
- `fastapi-api` — routers, Pydantic models, dependency composition and OpenAPI contracts.
- `fastapi-security` — auth dependencies, CORS, trusted hosts and rate limits.
- `fastapi-testing-deployment` — TestClient/httpx harness, worker model, containers and shutdown checks.
- `backend`, `backend-performance` — request lifecycle context and measurement method.
- `backend-resilience` — timeout budgets, retry classification and graceful shutdown policy.
- `backend-background-work` — durable job state, retries and idempotency.
- `backend-data-access`, `database`, `database-transactions` — pool sizing, connection lifetime and transaction boundaries.
- `sqlalchemy` (planned), `sqlalchemy-queries` (planned) — async engine and query design; record the gap if unavailable.
- `python` (planned), `python-concurrency` (planned) — asyncio and process semantics; record the gap if unavailable.
- `observability` — loop-lag, pool-wait and task metrics.
- `testing`, `testing-integration` — test strategy and concurrent integration design.
- `devops-deployment`, `docker`, `kubernetes` — process model, probes and termination grace periods.

## External recommendations

None. The `fastapi` family records no external recommendation for this skill; nothing is required, bundled or assumed. Use the official FastAPI, Starlette, AnyIO and server documentation for the installed versions. Framework-specific advice is conditional; the classification, bounding and measurement rules here remain authoritative.

## Sources

- FastAPI 0.165.2, *Concurrency and async / await* (sync endpoints and sync dependencies run in an external threadpool; accessed 2026-12-08): https://fastapi.tiangolo.com/async/
- FastAPI 0.165.2, *Lifespan Events* (lifespan context manager, deprecated startup/shutdown events, sub-app behavior; accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/events/
- FastAPI 0.165.2, *Dependencies with yield* (cleanup after response, `scope="function"`, re-raise rule; accessed 2026-12-08): https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/
- FastAPI 0.165.2, *Background Tasks* (post-response, same process, queue caveat; accessed 2026-12-08): https://fastapi.tiangolo.com/tutorial/background-tasks/
- Starlette 1.10.0, *Thread Pool* (default 40 tokens, shared with sync dependencies, `anyio.to_thread.run_sync`; accessed 2026-12-08): https://starlette.dev/threadpool/
- Uvicorn settings documentation (current at access; verify the installed 0.56.0) (`--timeout-graceful-shutdown`, `--timeout-keep-alive`, `--limit-concurrency`; accessed 2026-12-08): https://github.com/encode/uvicorn/blob/master/docs/settings.md
- Python 3.11+ documentation, *Coroutines and Tasks* (`asyncio.timeout`, cancellation semantics; accessed 2026-12-08): https://docs.python.org/3/library/asyncio-task.html
- AnyIO 4.16.0 documentation, *Working with threads* and *Cancellation* (accessed 2026-12-08): https://anyio.readthedocs.io/en/stable/

Version-dependent note: default limits, timeout flags, dependency `scope` support and driver APIs change. Confirm the installed versions before quoting a default or applying a flag.

## Reference map

| File | Load when |
|---|---|
| [Async and blocking](references/async-and-blocking.md) | Classifying endpoint and dependency calls, choosing async versus threadpool versus process, and auditing blocking libraries. |
| [Lifecycle, pools and cancellation](references/lifecycle-and-cancellation.md) | Designing lifespan clients, pool limits, background work boundaries, timeouts, streaming and shutdown drains. |
| [Sources and version notes](references/sources.md) | Checking a version-gated API, citing behavior, or recording what concurrent evidence did and did not prove. |
