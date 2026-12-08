# Test harness for FastAPI

## When to load this reference

Load when writing or reviewing FastAPI tests, when lifespan-created resources are missing in tests, when dependency overrides leak, or when a suite passes locally but fails in CI under parallelism.

## Compose the app like production

Prefer a factory:

```python
def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(lifespan=lifespan)
    app.include_router(api_router)
    return app
```

Tests call the same factory with test settings. Production calls it with environment-derived settings. Avoid a second, hand-built test app: it hides middleware ordering, router prefixes and lifespan bugs.

The factory also makes it possible to build multiple app instances in one process without shared state. Module-level singletons are the usual source of cross-test interference.

## TestClient versus AsyncClient

| Property | `TestClient` | `httpx.AsyncClient` + `ASGITransport` |
|---|---|---|
| Test style | Synchronous `def` tests | `async def` tests with anyio/pytest-asyncio |
| Lifespan | Runs when used as a context manager | Does not run; add an explicit lifespan manager |
| Real sockets | No | No |
| Async database assertions | Awkward | Natural |
| Streaming and SSE | Supported but blocking | Natural |
| WebSockets | Built-in helpers | Not the primary path |

`TestClient` defaults include `raise_server_exceptions=True`, so an unhandled server exception fails the test instead of returning a 500. Keep that default unless a test specifically asserts the 500 mapping.

```python
with TestClient(app) as client:
    response = client.get("/health")
```

Leaving the `with` block triggers shutdown, which is how cleanup is exercised.

For async tests:

```python
async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
    response = await client.get("/items/1")
```

This is illustrative. The async transport does not start or stop lifespan; wrap the client in a lifespan manager or run startup explicitly, and assert that cleanup ran.

## Dependency overrides

- Key the override by the original callable: `app.dependency_overrides[get_provider] = fake_provider`.
- The override applies wherever that dependency is resolved, including sub-dependencies and router-level dependencies. It replaces the whole subtree, so keep the fake's contract identical.
- Do not override the route itself or the validation layer when the risk is provider failure; that removes the behavior under test.
- Reset unconditionally: a fixture with `yield` followed by `app.dependency_overrides = {}`, or save and restore the previous dict.
- Keep overrides per test or per module, never global mutable state that survives test order changes.
- Assert that production composition still resolves: a smoke test with no overrides catches a missing provider registration.

## Isolation

| Strategy | Works with commits/DDL | Parallel-safe | Cost / risk |
|---|---|---|---|
| Transaction rollback per test | No if the code commits on its own connection | Yes with a connection per worker | Fast; fails silently when code escapes the transaction |
| Truncate between tests | Yes | Needs per-worker ordering | Locks, sequences, foreign keys |
| Schema per worker | Yes | Yes | Migration cost, search path |
| Container per suite/worker | Yes | Yes | Startup time, ports, memory |
| Shared fixed database | Yes | No | Order dependence and cross-test data |

Choose deliberately and record the limit. A shared mutable schema is the most common cause of "passes alone, fails together"; fix isolation before adding retries.

## Determinism

- Inject the clock, ID generator, random source, retry policy and temp directory.
- Replace sleeps with awaited conditions or a virtual clock.
- Create unique keys per test; never assert an auto-increment value or insertion order.
- Freeze or control time zones; assert UTC-normalized timestamps.
- Pin the httpx/TestClient version in the lockfile; transport behavior changes across majors.
- Run with the CI worker count and randomized order before declaring the suite stable.

## Fault cases worth having

- Provider timeout above the client deadline: assert the mapped error and no partial write.
- Provider 5xx or 429: assert the retry budget and the final response.
- Malformed provider payload: assert a stable error, not a crash.
- Unauthenticated, wrong role, wrong tenant and expired session: assert denial at the server boundary.
- Duplicate submission or idempotency key: assert one effect.
- Startup dependency failure: assert readiness fails and the app does not serve partial traffic.
- Shutdown with in-flight work: assert the response completes or fails within the deadline.

## CI shape

- One job for fast unit tests; one for integration tests with the database or container runtime.
- Apply real migrations before integration tests; fail with a clear message when the dependency is unavailable.
- Collect the container log or query on failure, plus the seed and command.
- Cache dependency downloads, not test state.
- Quarantine a flaky test only with an owner and a fix date.

## What does not count as evidence

- A green suite that never ran lifespan.
- An override that removes the dependency graph being tested.
- Coverage percentage without a denied or failure path.
- A test against shared staging.
- A retry that turns a deterministic bug into an intermittent pass.
- A local pass when CI uses a different Python, database or worker count.

## Sources

- FastAPI 0.165.2, *Testing Dependencies with Overrides* (accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/testing-dependencies/
- FastAPI 0.165.2, *Async Tests* (accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/async-tests/
- FastAPI 0.165.2, *Test Client* (accessed 2026-12-08): https://fastapi.tiangolo.com/reference/testclient/
- Starlette 1.10.0, *Test Client* (accessed 2026-12-08): https://starlette.dev/testclient/
- httpx documentation, *AsyncClient* and *ASGI transport* (accessed 2026-12-08): https://www.python-httpx.org/async/

Checked 2026-12-08. Client constructor options and transport behavior are version-specific.
