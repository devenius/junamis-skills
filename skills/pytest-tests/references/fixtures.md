# Fixtures

Load this when designing fixture lifetimes, teardown, factories or async
fixtures.

## Scope decision

| Scope | Created | Torn down | Good for | Bad for |
|---|---|---|---|---|
| `function` (default) | Per test | End of test | Almost everything | Expensive setup repeated often |
| `class` | First use in class | End of class | Shared class context | State that differs per test |
| `module` | First use in module | End of module | Parsed files, read-only data | Mutable accumulators |
| `package` | First use in package | End of package | Package-wide resources | Hidden cross-module ordering |
| `session` | First use in run | End of run | Engines, servers, containers | Per-test state; per-worker assumptions |

Rules of thumb:

- Start at function scope. Widen only with a measured reason.
- A fixture may depend on the same or a broader scope, never a narrower one.
  `ScopeMismatch` means you inverted the dependency.
- Under xdist each worker is a process: session fixtures are per worker, not
  global. Shared external resources need per-worker naming.

## yield and finalizers

```python
import pytest


@pytest.fixture
def resource():
    obj = acquire()
    try:
        yield obj
    finally:
        release(obj)
```

- Code after `yield` is teardown, run even if the test fails.
- Use `try/finally` so teardown runs if the test raised.
- `request.addfinalizer(fn)` is the explicit alternative; finalizers run LIFO.
- If setup raises before `yield`, pytest does not run this fixture's teardown,
  but it does tear down fixtures that already completed. Keep each fixture to
  one state-changing action so a failure cannot leave half-created state.

## Factories

When a test needs several instances, return a factory instead of a value:

```python
@pytest.fixture
def make_user(db):
    created = []

    def _make_user(**overrides):
        data = {"email": "user@example.test", "role": "member", **overrides}
        user = db.create_user(data)
        created.append(user)
        return user

    yield _make_user

    for user in created:
        db.delete_user(user)
```

This gives each call fresh data and one teardown for all of them.

## autouse

`@pytest.fixture(autouse=True)` applies to every test in scope. Use it sparingly
for cross-cutting concerns (reset a global, freeze the clock) and document it.
An autouse fixture that hides expensive work or ordering makes failures hard to
attribute.

## Parametrized fixtures

```python
@pytest.fixture(params=["sqlite", "postgres"], ids=["sqlite", "pg"])
def backend(request):
    return make_backend(request.param)
```

Every test using `backend` runs once per parameter. Combine with
`pytest.param(..., marks=pytest.mark.skip)` to skip a specific instance. Be
careful: this multiplies every dependent test, and a parametrized fixture can be
instantiated more than once within a scope because pytest caches one instance at
a time.

## Built-in fixtures

| Fixture | Provides | Scope |
|---|---|---|
| `tmp_path` | `pathlib.Path` temp directory | function |
| `tmp_path_factory` | Create multiple temp dirs | session |
| `monkeypatch` | Safe attribute/env/cwd patching | function |
| `capsys` / `capfd` | Captured Python-level / file-descriptor output | function |
| `caplog` | Log records and level control | function |
| `recwarn` | Recorded warnings | function |
| `request` | Introspection and finalizers | per test |
| `pytestconfig` | Config object | session |

Prefer `tmp_path` over the legacy `tmpdir`, and over writing into the repo.

## Async fixtures

With pytest-asyncio in strict mode, an async fixture must use
`pytest_asyncio.fixture`, not `pytest.fixture`:

```python
import pytest_asyncio


@pytest_asyncio.fixture
async def client():
    async with make_client() as c:
        yield c
```

Set `asyncio_default_fixture_loop_scope` explicitly so the loop scope matches
the fixture scope. A session-scoped async fixture used by a function-scoped test
is the usual source of "Future attached to a different loop".

## request introspection

`request.node`, `request.module`, `request.cls`, `request.param`,
`request.config` and `request.addfinalizer` cover most dynamic needs. Reading a
marker:

```python
marker = request.node.get_closest_marker("slow")
if marker is not None:
    ...
```
