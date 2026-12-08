# Configuration files and conftest

Load this when choosing where configuration lives or when a setting appears to
be ignored.

## Precedence

pytest uses the first configuration file it finds, in this order:

1. `pytest.toml`
2. `.pytest.toml`
3. `pytest.ini`
4. `.pytest.ini`
5. `pyproject.toml` (only with `[tool.pytest]`, `[tool.pytest.ini_options]`, or
   when nothing else matched)
6. `tox.ini` (with a `[pytest]` section)
7. `setup.cfg` (with a `[tool:pytest]` section)

Nothing is merged. The header tells you the winner:

```
configfile: pyproject.toml
rootdir: /work/repo
```

`pytest.toml` and native `[tool.pytest]` TOML were added in pytest 9.0. Values
keep their TOML types (lists are lists, booleans are booleans) instead of being
parsed as INI strings.

## Annotated pyproject example

```toml
[tool.pytest.ini_options]
minversion = "8.0"
testpaths = ["tests"]
pythonpath = ["src"]
addopts = "-ra --strict-markers --strict-config"
markers = [
  "slow: takes more than a second",
  "integration: needs external services",
  "flaky: quarantined, still reported",
]
filterwarnings = [
  "error",
  "ignore::DeprecationWarning:some_vendor",
]
```

```toml
# only when using pytest 9+ and you want native TOML types
[tool.pytest]
minversion = "9.0"
testpaths = ["tests"]
addopts = ["-ra", "--strict-markers"]
```

## Annotated pytest.ini example

```ini
[pytest]
minversion = 7.0
testpaths = tests
addopts = -ra --strict-markers
markers =
    slow: takes more than a second
    integration: needs external services
```

INI lists are newline-separated; multi-line values are joined. TOML lists are
real lists. Do not copy an INI string into a TOML key and expect the same parse.

## conftest.py patterns

```python
# conftest.py at the repository root
import pytest

pytest_plugins = ["myapp.testing.plugins"]  # only honoured at rootdir level


def pytest_addoption(parser):
    parser.addoption("--run-slow", action="store_true", default=False)


def pytest_collection_modifyitems(config, items):
    if config.getoption("--run-slow"):
        return
    skip = pytest.mark.skip(reason="needs --run-slow")
    for item in items:
        if "slow" in item.keywords:
            item.add_marker(skip)
```

```python
# tests/integration/conftest.py
import pytest


@pytest.fixture(scope="session")
def db_engine():
    engine = create_engine(...)   # read the URL from the environment
    yield engine
    engine.dispose()
```

Rules:

- Fixtures are visible only to tests at or below the conftest's directory.
- Hooks can live in conftest files, but `pytest_plugins` only in the root one.
- Keep conftest importable: it is imported during collection, so a broken
  import stops the whole run.
- Do not put tests in `conftest.py`.

## Migration checklist

1. Run `--collect-only -q` and save the header and count.
2. Move one config at a time; re-run and compare.
3. Delete the old file (or the old table) so precedence cannot surprise you.
4. Keep `minversion` honest with the CI matrix.
5. Commit the before/after collection output in the pull request description.
