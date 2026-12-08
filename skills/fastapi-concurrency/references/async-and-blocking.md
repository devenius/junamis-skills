# Async boundaries and blocking calls

## When to load this reference

Load when deciding how an endpoint or dependency should run, when the loop appears blocked, when a synchronous library has no async alternative, or when threadpool pressure is suspected rather than downstream latency.

## The execution map

| Code path | Runs on | Blocks what | Safe for |
|---|---|---|---|
| `async def` endpoint body | Event loop | Every request on that worker process | Non-blocking awaits, short CPU work |
| Plain `def` endpoint body | AnyIO threadpool | One threadpool token | Blocking SDKs, short synchronous I/O |
| `async def` dependency | Event loop | Every request on that worker | Async session/client acquisition |
| Plain `def` dependency | Threadpool | One token, shared with endpoints | Blocking settings or SDK setup |
| Utility function called directly | Wherever you call it | Whatever calls it | Depends on the caller, not on FastAPI |
| Serializer or response model | Event loop | Every request on that worker | Pure in-memory work only |
| `BackgroundTasks` task (`def`) | Threadpool after response | One token | Short blocking notification work |
| `BackgroundTasks` task (`async def`) | Event loop after response | The loop | Short async work only |

The table is the decision tool. "It is declared async" is not a safety property; the body determines what happens.

## Blocking-call audit

Walk the request path in order and write down the first boundary that can wait:

1. Middleware and `onRequest`-style dependencies.
2. Dependency tree, including sub-dependencies and security dependencies.
3. Authentication: token introspection, JWKS fetch, password hashing.
4. Database: connection checkout, query, serialization, commit.
5. External HTTP or SDK call, including retries.
6. File system, object storage, image or document processing.
7. Response serialization and compression.
8. Background task or post-response callback.

Common offenders:

- `requests`, `urllib`, synchronous cloud SDKs and synchronous Redis clients inside `async def`.
- `time.sleep`, `subprocess.run`, `open().read()` and synchronous logging handlers with slow sinks.
- Blocking ORM calls or lazy relationship loads under an async endpoint.
- CPU-heavy hashing, PDF/image decoding, template rendering and large `json.loads`/`json.dumps`.
- DNS resolution through blocking APIs on the loop.
- A sync dependency that performs a network call; FastAPI runs it in the threadpool, but that still consumes shared tokens.

## Choosing the model

### Keep it async

Use `async def` when an async driver exists and the await is real: `httpx.AsyncClient`, an async database driver, async cache, async object storage. Then bound it:

```python
async with asyncio.timeout(settings.call_timeout_s):
    response = await client.get(url)
```

This is illustrative, not executable project evidence. Confirm the Python line supports `asyncio.timeout` (3.11+) or use the AnyIO timeout scope.

### Offload blocking work

If the library is synchronous, run it in a thread and keep the await:

```python
from anyio import to_thread

result = await to_thread.run_sync(blocking_call, arg)
```

A bounded limiter prevents an unbounded number of blocking calls from consuming memory and downstream connections. Do not raise the global threadpool limit without checking every sync endpoint and dependency that shares it.

### Move CPU work out

Threads do not bypass the GIL. Image decoding, PDF parsing, encryption at scale, compression and model inference belong in a worker process or job queue. Running them in the threadpool converts a latency problem into a queueing problem and still starves the process.

### Keep it synchronous deliberately

A plain `def` endpoint is a valid choice for a blocking SDK when the call is short and the threadpool is sized for it. Document the reason, bound the call, and ensure the token budget matches expected concurrency. Do not mix a blocking call into an `async def` handler "just this once".

## Threadpool sizing

Starlette documents a default threadpool of 40 tokens shared by sync endpoints, sync dependencies, file responses and uploads. Three consequences:

1. A slow sync endpoint competes with sync auth dependencies and file serving.
2. One blocking call can occupy a token for its full duration; timeouts are the only bound.
3. Raising tokens increases memory and downstream concurrency; it does not fix a blocked event loop.

Size from measured concurrency and downstream capacity: `tokens <= acceptable concurrent blocking calls`, and `tokens + workers * pool_size <= database connection budget`. If that inequality fails, reduce blocking work or add a queue, not more threads.

## Decision table

| Symptom | Likely model problem | First check | Smallest correct change |
|---|---|---|---|
| All routes slow at once, low CPU | Blocking call on the loop | Event-loop lag and sync stack sample | Async driver or thread offload |
| Only sync routes slow | Threadpool saturation | Token count and blocking-call duration | Shorten or bound calls; size tokens |
| p99 rises with concurrency, DB healthy | Pool or provider saturation | Pool checkout wait | Bound in-flight work; set timeouts |
| Health endpoint times out under load | Loop blocked or workers saturated | Health route model and dependency tree | Remove blocking dependency from health path |
| Memory grows with traffic | Unbounded tasks or buffered streams | Task counts and response buffering | Bound queue, stream, cap payload |
| Shutdown hangs | Cancellation swallowed or tasks untracked | Signal logs and active tasks | Re-raise cancellation, track tasks, deadline |

## What does not count as evidence

- A code reading that concludes "it uses `async def`, so it is non-blocking".
- A single-request timing.
- CPU below 100% used as proof that the loop is healthy.
- A benchmark against a different route, payload, worker count or hardware.
- Raising workers and observing a global metric improve while p99 for the affected route is unchanged.

## Sources

- FastAPI 0.165.2, *Concurrency and async / await* (accessed 2026-12-08): https://fastapi.tiangolo.com/async/
- Starlette 1.10.0, *Thread Pool* (40-token default, shared capacity, `anyio.to_thread.run_sync`; accessed 2026-12-08): https://starlette.dev/threadpool/
- AnyIO 4.16.0, *Working with threads* (accessed 2026-12-08): https://anyio.readthedocs.io/en/stable/threads.html
- Python 3.11+, *Coroutines and Tasks* (accessed 2026-12-08): https://docs.python.org/3/library/asyncio-task.html

Checked 2026-12-08. Threadpool defaults and limiter APIs are version-sensitive; verify Starlette and AnyIO in the project.
