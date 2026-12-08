# Failure modes

Load this when a run contradicts expectations, CI and local differ, or a suite
passes but you do not trust it.

## Collection and import

| Symptom | Likely cause | Recovery |
|---|---|---|
| `no tests ran` | `testpaths` wrong, file glob, empty class | `--collect-only -q`; check `python_files` and directory |
| `import file mismatch` | Two test modules share a basename under `prepend` | Add `__init__.py`, rename, or use `--import-mode=importlib` |
| `ModuleNotFoundError: mypkg` | Package not installed and root not on path | `pip install -e .`, set `pythonpath`, or fix layout |
| Tests import the wrong `mypkg` | Local directory shadows installed package | Inspect `mypkg.__file__`; use `src/` layout or `importlib` mode |
| `fixture 'x' not found` | `conftest.py` not visible or typo | Check directory ancestry and `--trace-config` |
| `ScopeMismatch` | Session fixture requests a function fixture | Invert the dependency; cache state in the broader fixture |
| `pytest_plugins` ignored | Declared in a nested conftest | Move it to the rootdir conftest or use `-p` |

## Configuration

- **`addopts` ignored**: a higher-precedence config file exists. Check the
  header `configfile`.
- **Unknown option**: the option belongs to a plugin that is not installed in
  this environment, or was removed in the installed major.
- **Unknown marker warning**: register the marker in `markers` and enable
  `--strict-markers` so typos fail.
- **`-c` usage error on pytest 9**: the path is missing, is a directory, or has
  no loader. Pass a real configuration file.
- **`filterwarnings = error` cascade**: a third-party deprecation now fails the
  suite. Address it or narrow the filter with a message and module, rather than
  removing the guard entirely.

## Ordering and isolation

- Passes alone, fails in the suite: shared module state, a leaked file, a
  mutated global, or a fixture returning the same mutable object.
- Passes serially, fails under `-n auto`: fixed ports, one database, or
  session-scoped state assumed to be per test.
- Intermittent failures at midnight or DST boundaries: real clock instead of an
  injected one.
- Run with randomization (if installed), reverse order, or a subset that starts
  in the middle of the suite to expose the dependency. Fix isolation, not the
  order.

## Masks and false confidence

- A skip is not a pass. Review `-rs` and `-rx` output.
- `xfail` without `strict=True` hides an unexpected pass; set `xfail_strict`
  where the failure should be gone.
- A test with no assertion or only a smoke import proves very little.
- Coverage without branch coverage can be high while error paths are untested;
  treat a number as a signal, not proof.
- Tests that mock the thing under test are tautologies.

## Version drift

- Record `python -m pytest --version` and plugin versions from both local and
  CI.
- Read the changelog before upgrading a major. pytest 9 changed configuration
  handling (`-c` validation, native TOML) and removed older deprecated APIs.
- A plugin can pin an older pytest. Resolve the dependency conflict rather than
  forcing an incompatible pair.

## Reporting

When blocked, report: the command, the full summary/error, the interpreter and
pytest versions, what was inspected, and the smallest next step. Never state
that a run passed if it was not executed.
