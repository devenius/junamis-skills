# Failure modes

Load this when configuration, a plugin, async behaviour or CI does not match
expectations.

## Configuration

| Symptom | Cause | Recovery |
|---|---|---|
| A setting has no effect | Another config file wins | Read the header; delete the loser |
| `addopts` duplicated | Flags in both config and CI | Keep the base in config, the environment-specific in CI |
| `unknown option` | Plugin missing or option removed | `pytest --help` for the effective set; install/pin the plugin |
| `markers` ignored | Wrong file or wrong section | Use `[tool.pytest.ini_options]` or `[pytest]` in the winning file |
| TOML parse error | INI string used in a TOML key | Use the correct TOML type (list, bool) |
| `-c` usage error (pytest 9) | Missing path, directory, or unsupported file | Pass a real config file |

## Plugins

- Plugin not active: not installed in this interpreter, entry point missing, or
  disabled by `-p no:...`. Compare `python -m pytest --version` with `pip list`.
- Two plugins conflict: disable one with `-p no:name` and retest.
- Version incompatibility: a plugin pins an older pytest. Resolve the dependency
  graph; do not force-install an incompatible pair.
- Plugin changes collection: `--collect-only -q` with and without the plugin.

## Async

| Symptom | Cause | Recovery |
|---|---|---|
| `async def functions are not natively supported` | pytest-asyncio not active or marker missing in strict mode | Install/enable it; add the marker or set auto mode |
| Coroutine never awaited | Test returned a coroutine without being run | Fix the marker/plugin, not the assertion |
| `Future attached to a different loop` | Fixture and test loop scopes differ | Align scopes or set loop-scope options explicitly |
| Fixture setup hangs | Event loop closed or blocked | Check scope, cancellation and blocking calls |
| Fixture not awaited in strict mode | Plain `pytest.fixture` on async fixture | Use `pytest_asyncio.fixture` |

## Coverage

- Zero files measured: `--cov` points at the wrong path or the package is not
  imported. Use `--cov=src/pkg` and check the report source list.
- Threshold fails on a tiny change: the gate is doing its job; add tests or
  change the threshold deliberately, with a reason.
- Different totals with different report options: pytest-cov 7.1.0 fixed a total
  computation inconsistency; pin the plugin.
- xdist data lost: do not run coverage manually per worker; let pytest-cov do it.
- Subprocess coverage missing: coverage needs the subprocess patch configured.

## CI

- Local green, CI red: compare Python, plugin and dependency versions first.
- Service not ready: add a health check before the test step.
- Random failures: enable random order locally to reproduce; fix isolation.
- Timeout: identify the hanging test with `--durations` or a timeout plugin.
- Artifact missing: create the report directory; check the path in the upload
  step.

## Reporting

State the command, the observed header/error, the versions involved, what was
tested and what remains unknown. Do not report a configuration as working
without a run.
