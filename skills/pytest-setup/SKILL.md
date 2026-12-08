---
name: pytest-setup
description: "Configure a pytest project: choose between pyproject.toml, pytest.ini and conftest.py, register plugins and markers, wire coverage with pytest-cov, configure pytest-asyncio and parallel runs, and define the CI invocation. Use when tests cannot be collected or configured consistently, when markers or plugins need setup, or when coverage, async or xdist options must be made explicit. Does not own fixture or test-body mechanics, which belong to pytest-tests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: pytest
  category: testing-quality
  kind: capability
---

# pytest setup

Configuration is executable behaviour: it decides what is collected, which fixtures exist, which markers are legal, how async tests run and what coverage means. This skill owns the harness - config files, `conftest.py`, plugins, markers, coverage, the asyncio plugin and the CI command - not the tests themselves.

## Purpose and activation

Activate when the task is to:

- choose or migrate between `pyproject.toml`, `pytest.toml`, `pytest.ini`, `tox.ini` and `setup.cfg`, or explain why one is winning;
- create or reorganize `conftest.py` files and their hooks;
- install, enable, disable or pin a pytest plugin (pytest-cov, pytest-asyncio, pytest-xdist, pytest-randomly, pytest-django) and configure it;
- register custom markers, enable `--strict-markers`, or partition the suite with markers;
- wire coverage (`--cov`, branch mode, reports, thresholds) and combine it with parallel runs;
- configure async test modes and event-loop scopes;
- write the CI invocation, its environment, caching and artifact output.

Outcome: one effective configuration, documented, that collects the intended tests and fails loudly on mistakes.

## When not to use

- Writing or repairing fixtures, parametrization, assertions, mocks or isolation inside tests: use `pytest-tests`.
- Suite-wide layout, rootdir or import-mode questions that are not about a specific option: start with `pytest`.
- Generic test strategy or the level mix: use `testing`.
- Unit-test contract design: use `testing-unit`.
- Real database/container provisioning logic: use `testing-integration`; the pytest wiring around it is still yours.
- Python packaging or language questions: use `python`.
- CI platform configuration unrelated to how pytest is invoked: use `devops-ci-cd`.

## Project discovery

Record before changing configuration:

1. **Versions.** `python --version`, `python -m pytest --version` (which also lists plugins), and `pip list` for pytest, pytest-asyncio, pytest-cov, coverage and pytest-xdist. pytest 9.2.0 requires Python 3.10+; anchors checked 2026-12-08 were pytest 9.2.0, pytest-asyncio 1.5.0, pytest-cov 7.1.0, coverage 7.18.0 and pytest-xdist 3.8.0.
2. **Effective config.** The `rootdir`/`configfile` header. Read the whole winning file, not just the section you expect.
3. **Existing keys.** `addopts`, `testpaths`, `pythonpath`, `markers`, `filterwarnings`, `asyncio_mode`, `asyncio_default_fixture_loop_scope`, coverage settings and any plugin options.
4. **Plugins.** Installed versus required, entry points, `-p` flags, `pytest_plugins` declarations, and whether CI installs the same set.
5. **conftest tree.** Which files exist, what they define (fixtures, hooks, `pytest_plugins`), and which directory scope each covers.
6. **CI command and environment.** The workflow file, Python matrix, service containers, environment variables, coverage upload, and cache keys.
7. **Acceptance criteria.** Exit code, coverage gate, runtime budget, and which markers CI selects or excludes.

## Workflow

1. **Pick one config source.** Prefer `pyproject.toml` for a modern project (`[tool.pytest.ini_options]`, or `[tool.pytest]` on pytest 9+ when native TOML types help). Keep `pytest.ini` when the project needs it to win precedence or supports pytest < 6. Never keep two active configs without a reason.
2. **Set `minversion` and strictness.** `minversion` documents the floor. Add `--strict-markers` and `--strict-config` to `addopts` so marker and option typos fail.
3. **Declare the test paths.** Set `testpaths` for the default run and `pythonpath` only when the package cannot be installed.
4. **Register markers with meaning.** Each custom marker needs a one-line description in `markers`. Use them for stable properties (speed, dependency, platform), not for state.
5. **Place `conftest.py` deliberately.** Root conftest for truly global plugins and hooks; nested conftests for directory-local fixtures. `pytest_plugins` is honoured only in the rootdir conftest.
6. **Configure plugins explicitly.** Pin versions in the dependency file, set their options in the same config, and document why each is enabled. Disable a plugin locally with `-p no:<name>` when diagnosing.
7. **Configure async deliberately.** In pytest-asyncio strict mode (the default), async tests need `@pytest.mark.asyncio` and async fixtures need `pytest_asyncio.fixture`; `asyncio_mode = auto` removes the markers but can hide accidentally-async tests. Set `asyncio_default_fixture_loop_scope` explicitly rather than relying on the transitional default.
8. **Wire coverage.** Decide line versus branch, source paths, report formats, and whether the threshold gates CI. Keep coverage config in `pyproject.toml`/`.coveragerc` rather than duplicating it in `addopts`.
9. **Make parallel runs safe.** `-n auto` requires independent tests and per-worker resources; use `--dist loadscope` when fixtures are module-scoped. Do not add xdist to hide a slow suite before addressing slow tests.
10. **Write the CI invocation.** Use `python -m pytest`, the same lockfile-pinned environment, `-ra`, the strictness flags, `--junitxml` and coverage output. Cache the package manager, not `.pytest_cache` across unrelated commits.
11. **Verify.** Run the exact CI command locally where possible and compare collection counts, summary line and exit code.

### Configuration file comparison

| File | Best for | Trap |
|---|---|---|
| `pyproject.toml` | One project file, tooling in one place | `pytest.ini` elsewhere silently wins |
| `pytest.toml` | Native TOML types on pytest 9+ | Highest precedence; can surprise a legacy repo |
| `pytest.ini` | Legacy or pytest < 6 compatibility | Wins over `pyproject.toml` |
| `tox.ini` | Projects already using tox | `[pytest]` section can be overlooked |
| `setup.cfg` | Very old projects | Different parser; discouraged by pytest |

### Minimal CI invocation

```bash
python -m pytest \
  -ra -q \
  --strict-markers --strict-config \
  --junitxml=reports/pytest.xml \
  --cov=src --cov-branch --cov-report=xml --cov-report=term-missing \
  --cov-fail-under=80
```

Add `-n auto` only after proving the suite is independent. Keep the threshold in
one place (config or CI flag, not both) so the number has a single owner.

## Correctness, security and operations

**Correctness.** Configuration is only correct if the collected set matches the intended set. Prove it with `--collect-only -q`. A marker that selects nothing, a path that excludes a directory, or a plugin that changes collection semantics is a silent defect.

**Security.** Keep secrets out of config files and `conftest.py`. Do not embed database URLs, tokens or service credentials; read them from the environment in CI. Coverage and JUnit XML artifacts can contain source paths and test data - review before uploading publicly. Never let configuration default to a shared or production service.

**Operations.** Pin plugin and Python versions in CI. Keep the default run fast and deterministic: no network, no shared database, no random order unless explicitly enabled. Make the CI command identical to the documented local command, and surface skips and xfails with `-ra`. Store coverage reports and JUnit XML as artifacts for debugging.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Two config files | Header names an unexpected `configfile` | Delete/rename the loser; do not merge |
| Plugin installed but not enabled | `-p` list or `--trace-config` | Add the dependency and any `-p` flag; check entry points |
| Marker typo | Unknown-marker warning; `-m` selects nothing | Register markers; enable `--strict-markers` |
| Async test skipped/failed | "async def functions are not natively supported" | Enable pytest-asyncio, add the marker or `asyncio_mode=auto` |
| Async fixture not awaited | `pytest.fixture` on an async generator in strict mode | Use `pytest_asyncio.fixture`; in pytest-asyncio 2.0 strict mode this is a usage error |
| Event loop mismatch | "Future attached to a different loop" | Align fixture and test loop scopes explicitly |
| Coverage zero or wrong source | Report shows no files | Set `--cov=<package>` or `[run] source`; check rootdir |
| xdist + coverage conflict | Workers overwrite data | Use pytest-cov with xdist support; do not launch `coverage run` per worker manually |
| CI differs from local | Different plugins/versions | Compare `pytest --version`; pin both |
| `addopts` grows unbounded | Hidden flags in every run | Keep it minimal; put user-facing variants in CI or docs |

Report blocked configuration work with the file, the option, the observed header and the exact error.

## Verification and completion criteria

```bash
python -m pytest --version
python -m pytest --collect-only -q
python -m pytest -q -ra
python -m pytest -q -m "not integration"
python -m pytest -q --cov=<package> --cov-report=term-missing --cov-fail-under=<n>
python -m pytest -q -n auto        # only when tests are independent
```

Complete when:

- exactly one configuration file is effective and named;
- the collected count matches the intended suite and CI selects the same markers;
- every custom marker is registered and strictness is enabled;
- async mode, loop scopes and coverage source are explicit;
- the CI command was run or its result is honestly reported as unverified;
- plugin versions are pinned and match between local and CI.

## Related first-party skills

Load only what the task needs.

- `pytest` - family entry for rootdir, layout, import mode and cross-domain selection.
- `pytest-tests` - fixtures, parametrization, marks, assertions, mocking and isolation inside tests.
- `python` - packaging, typing and async design that the configuration depends on.
- `testing` - strategy and level mix when the configuration reflects a portfolio decision.
- `testing-unit` - what unit tests should prove once the harness works.
- `testing-integration` - service and database setup that `conftest.py` wires together.
- `testing-property` - Hypothesis configuration and marker integration when property tests run under pytest.
- `testing-load` - performance context if the pytest suite also measures load.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to pytest setup. Use official pytest, pytest-asyncio, pytest-cov, coverage and pytest-xdist documentation. No external skill content is installed, copied or bundled.

## Sources

- pytest, *Configuration* (checked 2026-12-08; pytest 9.2.0): https://docs.pytest.org/en/stable/reference/customize.html
- pytest, *How to install and use plugins* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/plugins.html
- pytest, *How to mark test functions with attributes* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/mark.html
- pytest-asyncio, *Configuration* (checked 2026-12-08; 1.5.0): https://pytest-asyncio.readthedocs.io/en/stable/reference/configuration.html
- pytest-cov documentation (checked 2026-12-08; 7.1.0): https://pytest-cov.readthedocs.io/en/stable/
- coverage.py documentation (checked 2026-12-08; 7.18.0): https://coverage.readthedocs.io/en/latest/
- pytest-xdist documentation (checked 2026-12-08; 3.8.0): https://pytest-xdist.readthedocs.io/en/stable/

Version caveat: TOML configuration support, async defaults and coverage plugin behaviour differ by major. Verify against the installed versions before copying an option.

## Reference map

- `references/config-files.md` - config precedence, complete annotated examples and conftest/hook patterns. Load when choosing or migrating configuration.
- `references/plugins-and-markers.md` - plugin inventory, enabling/disabling, marker registration and partitioning. Load when adding a plugin or designing markers.
- `references/coverage-async-ci.md` - pytest-cov and coverage settings, pytest-asyncio modes and loop scopes, xdist interplay, and a CI checklist. Load for coverage, async or pipeline work.
- `references/failure-modes.md` - configuration, plugin, async and CI failures with symptoms and recovery. Load when setup behaves unexpectedly.
- `references/sources.md` - versions, URLs, check dates and citation rules. Load when a claim depends on a version or date.
