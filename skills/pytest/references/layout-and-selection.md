# Layout and selection

Load this when designing a test tree or narrowing a run to the right subset.

## Layout patterns

### Small project

```
repo/
  pyproject.toml
  src/mypkg/
  tests/
    conftest.py
    test_api.py
```

One `conftest.py` at `tests/`, the package installed editable, and default
`prepend` import mode are usually fine.

### Layered suite

```
repo/
  pyproject.toml
  src/mypkg/
  tests/
    conftest.py            # shared fixtures only
    unit/
      conftest.py
      test_pricing.py
    integration/
      conftest.py          # database/container fixtures
      test_repository.py
    e2e/
      test_checkout_flow.py
```

Markers (`unit`, `integration`, `e2e`) let CI run the fast layer on every commit
and the slow layers on a schedule. Keep the marker names identical to the
directory names so `-m` and the layout agree.

### `conftest.py` rules

- A `conftest.py` is visible to tests in its directory and below, not to
  siblings or parents.
- Put a fixture as close to its users as possible; move it up only when a second
  subtree needs it.
- `pytest_plugins` in a `conftest.py` is only honoured in the rootdir-level
  conftest, not in nested ones.
- `conftest.py` is imported as a plugin. It should define fixtures, hooks and
  configuration, not tests.
- Do not import fixtures from another `conftest.py` by dotted name; place the
  fixture in a small plugin module or the nearest common conftest instead.

## Node IDs

A node ID is `path::class::test[param]`, relative to rootdir:

```
tests/unit/test_pricing.py::TestDiscount::test_member_stack[gold-2]
```

Use `--collect-only -q` to copy exact IDs. Quote IDs in the shell; brackets are
glob characters in some shells. `--deselect` takes the same form.

## Selection flags

| Goal | Flag | Caveat |
|---|---|---|
| Substring / boolean expression | `-k "invoice and not slow"` | Matches names, not markers |
| Marker expression | `-m "integration and not flaky"` | Register markers or use `--strict-markers` |
| Last failed | `--lf` | Depends on the cache; stale after refactors |
| Failed first | `--ff` | Reorders, does not filter |
| Stepwise | `--sw` | Stops at first failure, resumes next run |
| Stop after N failures | `--maxfail=N` or `-x` | Truncates later results |
| Deselect | `--deselect <nodeid>` | Shown as deselected, not silently dropped |
| File / directory | `tests/unit/test_pricing.py` | Simple and stable |
| Run all including skipped markers | no `-m` | Default when no expression is given |

`-k` also matches parametrization IDs and class names. `-m` evaluates markers
including class- and module-level `pytestmark`. Both can be combined.

## Partitioning strategies

- **By speed**: `fast` (default) vs `slow` marker. Keep the default under a
  minute where possible.
- **By dependency**: `integration`, `e2e`, `database`, `network`. CI runs them
  with services provisioned.
- **By flakiness**: `flaky` plus a quarantine job that still runs them and
  reports, rather than deleting them.
- **By platform**: `skipif(sys.platform == ...)` for real OS differences, not
  for hiding bugs.

Do not encode state in markers (for example `needs-migration-42`); markers
should describe stable properties.

## Running in parallel

`pytest-xdist` (`-n auto` or `-n 4`) distributes tests across workers. Rules:

- Tests must be independent; each worker has its own process and its own
  session-scoped fixtures.
- `--dist loadscope` keeps a module or class on one worker, which helps when
  fixtures are module-scoped; `loadgroup` uses `xdist_group` markers;
  `loadfile` distributes by file.
- Shared external resources (one database, one port) need per-worker isolation
  or `--dist loadscope` plus resource-safe fixtures.
- Parallel-only failures usually indicate shared state, fixed ports, or
  fixture scope leaking across workers.
