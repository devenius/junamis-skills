# Mocking and isolation

Load this when tests leak state, doubles drift, or you must decide between
`monkeypatch`, `unittest.mock` and a fake.

## Seam selection

| Need | Use | Why |
|---|---|---|
| Replace a module attribute or env var for one test | `monkeypatch` | Automatic restore at teardown |
| Observe calls on a real collaborator | `unittest.mock.patch.object(..., wraps=...)` or a spy | Assert interactions without faking behaviour |
| Canned return value | Stub / `Mock(return_value=...)` | Simple, but can drift from reality |
| Behaviour through a real interface | Fake (in-memory repo, queue, clock) | Preserves semantics |
| Change working directory | `monkeypatch.chdir` | Restored automatically |
| Add an import path | `monkeypatch.syspath_prepend` | Restored automatically |

Never patch the function or class under test. If you must, the unit boundary is
wrong or the test is tautological.

## monkeypatch

```python
def test_config_reads_env(monkeypatch):
    monkeypatch.setenv("APP_MODE", "test")
    monkeypatch.delenv("APP_DEBUG", raising=False)
    monkeypatch.setattr("mypkg.settings.load", lambda: {"mode": "test"})
    monkeypatch.setattr(settings, "TIMEOUT", 5)

    assert settings.mode() == "test"
```

- Patches are undone at test teardown, including after failures.
- `raising=False` avoids errors when deleting a name that may not exist.
- `monkeypatch.setitem(mapping, key, value)` and `delitem` handle dicts.
- `monkeypatch.context()` gives a nested context manager for a narrower window
  in pytest versions that provide it; check your version.

## unittest.mock

```python
from unittest import mock


def test_sends_receipt():
    with mock.patch("mypkg.mail.send") as send:
        send.return_value = "id-1"
        place_order(...)
    send.assert_called_once()
```

Rules:

- Patch where the name is looked up (`mypkg.mail.send`), not where it is defined.
- Prefer `autospec=True` so the mock checks the signature.
- Assert the contract interaction (one email to the right address), not
  incidental call order.
- A `Mock` accepts any call and returns another `Mock`; unconstrained mocks hide
  errors.

## Isolation recipes

| State | Leak | Fix |
|---|---|---|
| Environment | Later tests see a changed value | `monkeypatch.setenv/delenv` |
| Module globals | Caches, singletons persist | Fixture that saves and restores, or dependency injection |
| Filesystem | Files left in the repo | `tmp_path`; delete in teardown |
| Database | Rows survive | Transaction rollback per test, or truncate a disposable DB |
| Clock | Time-dependent flake | Inject a clock or freeze time in a fixture |
| Randomness | Non-reproducible failures | Seed and record the seed; inject an ID source |
| cwd | Relative paths resolve elsewhere | `monkeypatch.chdir(tmp_path)` |
| Warnings filters | Global mutation | Restore with `warnings.catch_warnings` |
| Logging | Handlers accumulate | `caplog` and restore in teardown |
| Async loop | Closed or reused loop | Align loop scopes; create per test |

## Order dependence

To detect it:

```bash
python -m pytest -q -p randomly        # if pytest-randomly is installed
python -m pytest -q --sw               # stepwise
python -m pytest -q tests/test_x.py::test_b tests/test_x.py::test_a
```

If a test only passes after another, it depends on leaked state. Find the writer
(global, file, row, env) and give it a teardown. Do not "fix" it by forcing order.

## Assertions for errors and warnings

```python
import pytest


def test_rejects_negative():
    with pytest.raises(ValueError, match="quantity must be positive") as exc:
        parse_quantity(-1)
    assert exc.value.args[0].startswith("quantity")


def test_deprecation():
    with pytest.warns(DeprecationWarning):
        old_api()
```

- `match` is a regex, not a glob; escape special characters.
- Assert the exception type and the part of the message the caller depends on.
- `pytest.warns(None)` is not valid in modern pytest; use `warnings.catch_warnings`
  or `recwarn` to assert no warning.
- `pytest.approx(value, rel=..., abs=...)` for floats; state the tolerance.
