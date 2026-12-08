# Parametrize and marks

Load this when case tables grow, IDs become unreadable, or skip/xfail policy is
unclear.

## Parametrization forms

```python
import pytest


@pytest.mark.parametrize("a,b,expected", [(1, 1, 2), (2, 3, 5), (0, 0, 0)])
def test_add(a, b, expected):
    assert add(a, b) == expected
```

- One string with comma-separated names matches a tuple per row.
- A list of names with `pytest.param` gives per-case IDs and marks.
- Stacking decorators produces the cartesian product, exhausted in decorator
  order. Three decorators of five cases each are 125 tests - usually a smell.
- Parametrizing a class applies to all its test methods; `pytestmark` at module
  level applies to the module.
- Values are passed as-is, not copied. A mutable parameter mutated by one case
  affects later cases - pass a factory or a fresh literal instead.
- An empty parameter list is controlled by `empty_parameter_set_mark`
  (default: skip; can be set to fail).

```python
@pytest.mark.parametrize(
    "payload,expected",
    [
        pytest.param({"q": 0}, 0, id="zero"),
        pytest.param({"q": -1}, 0, id="clamped"),
        pytest.param({"q": "x"}, ValueError, id="invalid", marks=pytest.mark.xfail(raises=ValueError)),
    ],
)
def test_quantity(payload, expected):
    ...
```

## IDs

- Default IDs use the string form of the value; complex objects get `name0`,
  `name1`.
- Pass `ids=[...]` or an `idfn` for readable IDs.
- `pytest.param(..., id="...")` overrides per case.
- IDs appear in reports and in `-k` matching, so keep them short, unique and
  free of secrets.

## indirect

`indirect=True` sends the parameter through a fixture:

```python
@pytest.fixture
def user(request, db):
    return db.create(role=request.param)


@pytest.mark.parametrize("user", ["admin", "member"], indirect=True)
def test_access(user):
    ...
```

Use it when setup depends on the value, not when a plain argument would do.

## Marks

| Mark | Meaning | Default behaviour |
|---|---|---|
| `skip` | Never run | Skipped with reason |
| `skipif(cond, reason=...)` | Conditionally skip | Evaluated at collection |
| `xfail(raises=..., strict=...)` | Expected failure | Non-strict unless configured |
| `parametrize` | Parameter sets | Expands cases |
| `usefixtures` | Request fixtures | No signature change |
| `filterwarnings` | Per-test warning filter | Overrides global |

Custom marks must be registered in configuration:

```toml
[tool.pytest.ini_options]
markers = ["slow: takes more than a second"]
```

With `--strict-markers`, an unregistered mark is an error. Without it, a typo
silently makes `-m` select nothing.

## Skip and xfail policy

- Always provide `reason=`.
- Use `skipif` for genuine environment differences (platform, optional
  dependency), not to hide a failing test.
- Use `xfail(strict=True)` for a tracked upstream bug; an unexpected pass then
  fails, prompting removal.
- `xfail` with `raises=` narrows it to the expected exception.
- `pytest.importorskip("pkg")` skips when an optional dependency is absent.
- `pytest.skip(reason, allow_module_level=True)` skips at import time.
- Review `-rs` and `-rx` in CI; a growing skip list is lost coverage.

## Assertions with marks

Marks do not change assertion behaviour. Keep the assertion inside the test;
for expected exceptions combine marks with `pytest.raises`:

```python
@pytest.mark.xfail(raises=TimeoutError, strict=True)
def test_timeout(service):
    with pytest.raises(TimeoutError):
        service.call(timeout=0)
```

## Selection interaction

`-m` evaluates markers, `-k` matches names and IDs. A test with
`@pytest.mark.slow` and a parametrized ID `[zero]` is found by either
`-m slow` or `-k zero`. Combine expressions deliberately:
`-m "integration and not flaky" -k "not windows"`.
