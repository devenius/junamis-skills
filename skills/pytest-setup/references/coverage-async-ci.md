# Coverage, async and CI

Load this for pytest-cov, pytest-asyncio or pipeline work.

## Coverage

pytest-cov wraps coverage.py. Measure a source tree, not the tests:

```bash
python -m pytest --cov=src/mypkg --cov-branch --cov-report=term-missing
```

Reports: `term`, `term-missing`, `html`, `xml`, `json`, `lcov`. CI usually needs
`xml` (upload) and `term-missing` (human log).

Configuration belongs in `pyproject.toml`:

```toml
[tool.coverage.run]
source = ["src"]
branch = true
relative_files = true

[tool.coverage.report]
show_missing = true
skip_covered = true
exclude_also = [
  "if TYPE_CHECKING:",
  "raise NotImplementedError",
]
```

- **Line vs branch**: branch mode reveals untested `if`/`try` edges. Prefer it for
  logic-heavy code; document when you do not.
- **Threshold**: `--cov-fail-under` gates CI. Keep the number in one place.
- **Contexts**: `--cov-context=test` records which test hit each line, useful for
  finding untested branches.
- **Combining**: with xdist, pytest-cov handles per-worker data files and
  combination. Do not run `coverage run` manually per worker.
- **False confidence**: 100% line coverage with no assertions is worthless.
  Coverage shows what ran, not what was checked.

## pytest-asyncio

Version 1.5.0 anchors checked 2026-12-08.

- **Mode**: `strict` is the default. Async tests need `@pytest.mark.asyncio`;
  async fixtures need `pytest_asyncio.fixture`.
- **Auto mode**: `asyncio_mode = auto` treats async tests and fixtures as
  asyncio-based without markers. Convenient, but an accidentally async helper can
  be collected as a test.
- **Loop scopes**: `asyncio_default_test_loop_scope` (default function) and
  `asyncio_default_fixture_loop_scope` (unset means the fixture's own scope in
  1.x; docs say a future release will default it to function). Set both
  explicitly so an upgrade cannot change isolation.
- **Fixture scope vs loop scope**: a session-scoped async fixture used by a
  function-scoped test can produce "Future attached to a different loop". Align
  the scopes or use `loop_scope` deliberately.
- **Strict-mode fixture error**: in pytest-asyncio 2.0, applying plain
  `@pytest.fixture` to an async fixture in strict mode is a usage error, not a
  warning. Check the installed major before migrating.

```ini
[pytest]
asyncio_mode = strict
asyncio_default_test_loop_scope = function
asyncio_default_fixture_loop_scope = function
```

## xdist

```bash
python -m pytest -n auto --dist loadscope
```

- `loadscope` keeps a module/class on one worker when fixtures are module-scoped.
- `loadgroup` uses `@pytest.mark.xdist_group("name")`.
- `worksteal` dynamically rebalances long tests.
- Every worker is a separate process with its own session fixtures. Shared
  ports, databases and temp paths must be per-worker.
- `--maxfail` with xdist is approximate: other workers finish their in-flight
  tests.

## CI checklist

- [ ] Pinned interpreter and dependencies from a lockfile.
- [ ] `python -m pytest` with the same flags documented for local use.
- [ ] `-ra` so skips and xfails are visible in the log.
- [ ] `--strict-markers --strict-config`.
- [ ] Services (database, broker) provisioned and health-checked, with a
      disposable URL only.
- [ ] Coverage XML and JUnit XML written to a known directory and uploaded.
- [ ] `--junitxml` paths created before the run.
- [ ] Cache only the package manager download cache, keyed on the lockfile.
- [ ] A timeout at the job level so a hung fixture cannot run forever.
- [ ] Parallelism only after proving independence; otherwise keep it serial.
- [ ] The exit code is the gate; do not `|| true` a failing test step.
