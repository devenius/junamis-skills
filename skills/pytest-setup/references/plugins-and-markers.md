# Plugins and markers

Load this when adding a plugin, debugging why one is not active, or designing a
marker scheme.

## How plugins load

- **Entry points**: installed distributions declare a `pytest11` entry point;
  pytest loads them automatically.
- **`-p name`**: load explicitly (or `-p no:name` to disable one).
- **`pytest_plugins`**: a list in the rootdir `conftest.py` (ignored elsewhere).
- **`conftest.py`**: itself a local plugin.

`python -m pytest --version` lists active plugins. `--trace-config` shows the
order and the conftest files involved. Two plugins that hook the same thing can
conflict silently; disable one to test.

## Common plugins and what they change

| Plugin | Purpose | Configuration |
|---|---|---|
| pytest-cov | Coverage via coverage.py | `--cov`, `--cov-branch`, `--cov-report`, `--cov-fail-under` |
| pytest-asyncio | Async tests and fixtures | `asyncio_mode`, loop-scope options, `@pytest.mark.asyncio` |
| pytest-xdist | Parallel/distributed runs | `-n`, `--dist`, `--maxfail` |
| pytest-randomly | Random order and seeds | seed printed; `-p no:randomly` to disable |
| pytest-django | Django settings and database | `DJANGO_SETTINGS_MODULE`, `django_db` marker |
| pytest-timeout | Per-test timeout | `--timeout`, marker override |
| pytest-rerunfailures | Rerun failures | `--reruns`; use to diagnose, not to hide flake |

Pin plugin versions with the application dependencies (or a dedicated test
group) and install the same set in CI.

## Markers

### Built-in markers

- `skip` and `skipif` - unconditional or conditional skip.
- `xfail` - expected failure; `strict=True` turns an unexpected pass into a
  failure, and `xfail_strict` sets the default.
- `parametrize` - parameter sets.
- `usefixtures` - request fixtures without naming them in the signature.
- `filterwarnings` - per-test warning filters.

### Registering custom markers

```toml
[tool.pytest.ini_options]
markers = [
  "slow: takes more than a second",
  "integration: needs external services",
]
```

Unregistered markers produce a warning. With `--strict-markers` they are an
error. Prefer the error: a typo such as `@pytest.mark.integation` otherwise
silently stops `-m integration` from selecting anything.

### Designing a marker scheme

- Use stable, orthogonal properties: `slow`, `integration`, `network`,
  `database`, `windows`.
- Do not encode mutable state or ticket numbers.
- Document each marker where it is registered.
- Make CI expressions explicit: `-m "not integration and not slow"`.
- Avoid overlapping meaning with directory layout; if `tests/integration` is the
  marker, derive one from the other or keep them deliberately identical.

## Skipping and xfail correctly

```python
@pytest.mark.skipif(sys.version_info < (3, 11), reason="needs tomllib")
def test_toml_parse(): ...

@pytest.mark.xfail(reason="upstream bug 123", strict=True)
def test_upstream(): ...
```

- Always give a reason; `-rs`/`-rx` prints it.
- A skip is unknown coverage, not a pass. Track skipped counts in CI.
- `xfail(strict=True)` catches the day a known bug is fixed.
- Use `pytest.importorskip("pkg")` for optional dependencies.
