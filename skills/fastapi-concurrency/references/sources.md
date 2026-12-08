# Sources and version notes

## When to load this reference

Load when citing FastAPI, Starlette, AnyIO or Uvicorn behavior, when a claim depends on an installed version, or when recording what a concurrency investigation did and did not prove.

## Version anchors

| Component | Anchor at authoring | Note |
|---|---|---|
| FastAPI | 0.165.2 (2026-12-05) | Python 3.10 support was dropped in 0.162.6; the 0.165.2 package metadata requires Python >=3.11. |
| Starlette | 1.10.0 | Resolved by the installed FastAPI; check the project lockfile, not this table. |
| AnyIO | 4.16.0 | Provides the threadpool and cancellation primitives Starlette uses. |
| Uvicorn | 0.56.0 | Worker and timeout flags are version-sensitive. |
| Pydantic | 2.14.4 | Not owned by this skill; relevant to serialization cost. |

Do not assume these are installed. Read the lockfile and print the resolved versions.

## Sources consulted (opened 2026-12-08)

| Source | Relevant content |
|---|---|
| FastAPI, *Concurrency and async / await* | `def` endpoints and dependencies run in an external threadpool; `async def` runs on the loop; direct utility calls follow the caller. |
| FastAPI, *Lifespan Events* | `@asynccontextmanager` lifespan; startup/shutdown events deprecated and skipped when lifespan is set; sub-apps do not run lifespan. |
| FastAPI, *Dependencies with yield* | Exit code after the response by default; `scope="function"` runs before the response; re-raise rule. |
| FastAPI, *Background Tasks* | Post-response in-process execution; no durability; queue recommended for heavy work. |
| FastAPI, *Async Tests* | `TestClient` for sync tests; `httpx.AsyncClient` with `ASGITransport` for async tests; lifespan is not triggered by AsyncClient. |
| Starlette, *Thread Pool* | 40-token default shared across sync endpoints, sync dependencies, file responses and uploads; `anyio.to_thread.run_sync`. |
| Uvicorn, *Settings* | `--timeout-graceful-shutdown`, `--timeout-keep-alive`, `--limit-concurrency`, `--backlog`. |
| Python, *Coroutines and Tasks* | `asyncio.timeout` (3.11+), task cancellation, `CancelledError` semantics. |
| AnyIO, *Working with threads* and *Cancellation* | Thread offload and cancel-scope behavior. |

## Claims verified at the checked date

- A plain `def` path operation is run in an external threadpool; a plain `def` dependency is too.
- The default AnyIO thread limiter used by Starlette is 40 tokens and is shared with sync dependencies.
- `lifespan` is the recommended startup/shutdown mechanism; `on_event` handlers are deprecated and not called if `lifespan` is provided.
- Dependency exit code after `yield` runs after the response is sent by default; `Depends(..., scope="function")` closes before the response.
- `BackgroundTasks` has no durability, retry or deduplication.
- `httpx.AsyncClient` with `ASGITransport` does not run lifespan events.
- Uvicorn exposes `--timeout-graceful-shutdown` and `--limit-concurrency`; defaults must be read from the installed version.

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| `asyncio.timeout` | Requires Python 3.11+; use AnyIO timeout on older lines |
| `Depends(scope=...)` | Confirm support in the installed FastAPI |
| Thread limiter token adjustment | Confirm the installed AnyIO exposes `current_default_thread_limiter()` |
| Uvicorn graceful-shutdown flag | Confirm the installed Uvicorn version and default |
| SQLAlchemy pool parameters | Names and defaults differ by driver and version |
| `TestClient` constructor options | Signature is Starlette/httpx-version specific |

## What does not count as evidence

- This reference, or the skill body, as proof that the target app behaves a certain way.
- A concurrency claim from code shape alone.
- A single request timing, or a load run with a different route, payload or worker count.
- A latency improvement without a baseline, run count and spread.
- A test that passed on a different Python, Starlette or driver version.
- An example snippet in this skill: snippets are illustrative and were not executed as project tests.

## Recording an investigation

```text
Skill: fastapi-concurrency
Versions: <fastapi/starlette/anyio/uvicorn/python/driver>
Symptom: <user-visible, measured>
Path audited: <routes, dependencies, middleware>
Blocking call(s): <name and location>
Model chosen: <async | threadpool | process/queue>
Bounds: <semaphore, pool, timeout, queue>
Evidence: <test/load command run by the user, results, spread>
Not verified: <signal, platform or dependency path>
```

Update this file only with sources actually opened, and keep the checked date.
