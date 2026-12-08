---
name: pytest
description: "Organize and run a Python test suite with pytest: choose the configuration file, understand rootdir and discovery, lay out tests and conftest files, and route work to the right pytest capability. Use for pytest-wide questions about config precedence, test layout, import mode, selection flags, or deciding between pytest-setup and pytest-tests, and when a task also needs property, load or integration testing. Does not own Python language design or generic test strategy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: pytest
  category: testing-quality
  kind: framework
---

# pytest

pytest is a Python test runner built around plain functions, fixtures and markers. This skill is the family entry point: it owns the discovery and configuration model, the test layout, and the choice of the right capability for the task. It does not restate fixture, mocking or coverage mechanics that `pytest-setup` and `pytest-tests` own.

## Purpose and activation

Activate when the task is to:

- explain or fix which pytest configuration file is being read, where `rootdir` came from, or why a test is or is not collected;
- choose a test directory layout, naming convention, or placement for `conftest.py`;
- diagnose an import-mode problem such as duplicate module names or a package that is not importable under pytest;
- pick among `pytest-setup` and `pytest-tests` for a narrow task, or combine pytest with cross-domain capabilities;
- run a subset of a suite deliberately (`-k`, `-m`, `--lf`, `--sw`, node IDs) and read the result honestly;
- decide whether a Python testing need belongs to pytest at all or to a language, integration, property or load skill.

Outcome: the project's real configuration and layout are identified, the smallest correct skill or set of skills is selected, and the run command and expected evidence are stated.

## When not to use

- A pure Python design question (typing, packaging, async design outside tests): use `python`.
- The overall test-level mix and risk-based strategy: use `testing`.
- Isolating one unit and choosing doubles: use `testing-unit`.
- Real databases, containers, transactions and cleanup: use `testing-integration`.
- Invariants and generated inputs: use `testing-property`.
- Workload, latency percentiles and saturation: use `testing-load`.
- Reproducing a defect and selecting regression scope: use `testing-regression`.
- Browser or multi-service journeys: use `testing-end-to-end`.
- The narrow task is fixture/parametrization/marker/isolation mechanics: use `pytest-setup`.
- The narrow task is mocks, async tests, database fixtures or coverage: use `pytest-tests`.

## Project discovery

Establish these before advising or editing:

1. **Interpreter and pytest version.** Run `python --version` and `python -m pytest --version`. pytest 9.2.0 requires Python 3.10 or newer; this guidance was checked against pytest 9.2.0 on 2026-12-08. Do not assume a version from memory.
2. **Configuration file and rootdir.** Run `python -m pytest --collect-only -q` and read the header lines for `rootdir` and `configfile`. Candidates are, in precedence order, `pytest.toml`, `.pytest.toml`, `pytest.ini`, `.pytest.ini`, `pyproject.toml`, `tox.ini` and `setup.cfg`; the first match wins and options are never merged across files.
3. **Configuration keys.** Read `addopts`, `testpaths`, `python_files`, `python_classes`, `python_functions`, `markers`, `filterwarnings`, `asyncio_mode` and any `--import-mode` or `consider_namespace_packages` setting. Plugins add their own keys; `python -m pytest --help` shows the effective set.
4. **Layout and packages.** Map the test tree, `conftest.py` files, `__init__.py` presence and where the application package lives. Note whether the project is installed (editable or wheel) or relies on the working directory being importable.
5. **Selection and dependencies.** Which plugins are installed (`python -m pytest --version` lists them; `pip list` shows versions), whether tests need network, containers, a database or a browser, and which markers already gate them.
6. **Acceptance criteria.** The command CI runs, the expected exit code, coverage gates and any known-flaky tests. Read the CI workflow rather than guessing the invocation.

If the interpreter, a required plugin or a service is unavailable, record it and stop at a plan rather than claiming a run.

## Workflow

1. **Locate the real entry point.** Prefer `python -m pytest` over the bare `pytest` script: it uses the current interpreter and puts the working directory on `sys.path`. Confirm the version and config file from the header.
2. **Explain collection before changing it.** Use `--collect-only -q` to list node IDs. If a test is missing, check the file glob, the class/function naming defaults, `testpaths`, ignore rules and the `conftest.py` that should have loaded it.
3. **Classify the task by scope.**
   - Configuration, plugins, markers registration, coverage wiring, async plugin setup, CI invocation: `pytest-setup`.
   - Fixtures, parametrization, assertion style, `pytest.raises`, mocking, isolation: `pytest-tests`.
   - Both, or a suite-wide redesign: keep the plan here and load the children as needed.
4. **Add only required cross-domain capabilities.** Use `testing` for level choice, `testing-unit` for contract and doubles, `testing-integration` for real dependencies, `testing-property` for invariants and `testing-load` for performance. A pytest run is the vehicle, not the strategy.
5. **Make the smallest change.** Fix layout or configuration at the family level (e.g. `testpaths`, import mode, a misplaced `conftest.py`) before adding fixtures or plugins.
6. **Run deliberately.** Start with the focused node IDs, then the file, then the suite. Record the exact command, exit code and summary line. Use `-q` for a compact summary and `-ra` to show skip/xfail reasons.
7. **Report.** State what was inspected, the selected skills, the command run, the evidence, remaining risk and anything not checked.

### Layout guidance

- Mirror the application structure under a top-level `tests/` package when the suite is large; keep fast unit tests separate from integration and end-to-end directories.
- Put shared fixtures in the nearest `conftest.py` that the requesting tests can see, not in a global one "just in case". A fixture is visible to tests in its directory and below.
- Keep `conftest.py` free of test collection itself; it is a plugin, not a test module.
- Prefer `src/` layout with an installed package. With the default `prepend` import mode, tests beside the package can shadow the installed module; `importmode=importlib` or an editable install usually removes the ambiguity.
- Name test files `test_*.py` or `*_test.py` unless the project configures otherwise. Two test modules with the same basename in different directories collide under `prepend` import mode.

### Selection cheatsheet

| Goal | Flag | Note |
|---|---|---|
| One test | `tests/test_x.py::test_y[case]` | Node ID from `--collect-only` |
| Name substring or boolean expression | `-k "invoice and not slow"` | Matches test names, not markers |
| Registered marker | `-m "integration and not flaky"` | Unknown markers warn unless strict |
| Last failed / failed first | `--lf`, `--ff` | Uses the cache; `-p no:cacheprovider` disables it |
| Stepwise | `--sw` | Stops after the first failing test and resumes next run |
| Stop early | `-x`, `--maxfail=3` | Useful in CI, dangerous for coverage |
| Deselect a known-bad case | `--deselect <nodeid>` | Leaves it collected and visible as deselected |
| Show skip/xfail reasons | `-ra` (or `-rs`, `-rx`) | Never treat a skip as a pass |

## Correctness, security and operations

**Correctness.** A green suite is only evidence if it would go red on a real defect. Confirm collection actually includes the tests you think it does; a typo in a marker or a file glob silently removes tests. Treat skipped tests as unknown, not passed.

**Security.** Tests often receive real credentials and production-like data. Keep secrets out of test files, fixtures and captured output; use environment variables or a secret manager in CI and synthetic data locally. Never point a test suite at production databases, queues or external services. When a test exercises an authorization decision, assert the denied path with the real policy rather than stubbing it to allow.

**Operations.** Test runs must be reproducible and isolated: pin the interpreter and dependencies (lockfile), make the run command explicit in CI, and keep order-dependent or network-dependent tests behind markers. Use `--strict-markers` and `--strict-config` so typos fail loudly. Keep the default run fast; push slow, destructive or external tests to opt-in markers.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong config file | Header shows an unexpected `configfile`/`rootdir` | Remove or rename the higher-precedence file; do not merge options across files |
| Tests not collected | `--collect-only` misses known tests | Check `testpaths`, `python_files`, ignore rules, class/function naming and `conftest.py` placement |
| Duplicate module names | `import file mismatch` or wrong test imported | Add `__init__.py`, rename, or switch to `--import-mode=importlib` |
| Package shadowed by test tree | Import resolves to the test copy | Install the package (`pip install -e .`), use `src/` layout, or change import mode |
| Silent skips | Summary shows skips with no reason review | Run `-rs`; make skip reasons explicit; do not count skips as passes |
| Marker typo | Unknown-marker warning, or `-m` selects nothing | Register markers in config and enable `--strict-markers` |
| Order dependence | Passes alone, fails in suite or under `-p no:randomly` off | Remove shared mutable state; run shuffled; fix the isolation, not the ordering |
| Plugin surprise | Different result locally and in CI | Compare `pytest --version` plugin lists and versions in both environments |
| Flaky timing/network | Intermittent failures on the same node | Mark and isolate; stabilise with fixtures or move to integration |
| Version mismatch | Option unknown or removed after upgrade | Read the changelog for the installed major; pytest 9 rejects a `-c` path that is missing, a directory, or an unsupported format |

Report blocked work as blocked: name the missing interpreter, dependency or service, what was inspected, and the exact command that could not run.

## Verification and completion criteria

Use the project's real commands and record the output:

- `python -m pytest --version` and `python -m pytest --collect-only -q` for the environment and collection baseline.
- Focused node IDs, then the changed file, then the full suite.
- `python -m pytest -q -ra` for a compact summary including skip and xfail reasons.
- A shuffled or repeated run where order dependence is suspected.
- The CI command from the workflow file, or an explicit note that it could not run.

Complete when:

- the interpreter, pytest version, configuration file and rootdir are named;
- every test you claim exists was shown by collection;
- the task is routed to the correct skill(s) and cross-domain additions are justified;
- the exact command and its summary line are recorded, or the unrun work is named;
- no secret or production endpoint is used.

## Related first-party skills

Load only what the task needs.

- `pytest-setup` (this family) - configuration files, `conftest.py`, plugins, markers, coverage, async plugin and CI invocation.
- `pytest-tests` (this family) - fixtures, parametrization, marks, assertions, `pytest.raises`, mocking and isolation.
- `python` - language, typing, packaging and async design outside the test harness.
- `testing` - test strategy and level mix when the question is broader than the runner.
- `testing-unit` - unit contracts, seams and test doubles.
- `testing-integration` - real databases, containers, transactions and cleanup.
- `testing-property` - invariants and generated inputs when examples are insufficient.
- `testing-load` - workload, percentiles and bottlenecks when the suite measures performance.
- `testing-regression` - failing-first reproduction and regression scope.

The family and parent links are advisory; they never trigger automatic loading.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to pytest, so use the official pytest documentation and first-party guidance. No external skill content is installed, copied or bundled.

## Sources

- pytest documentation, *pytest 9.2.0* (checked 2026-12-08): https://docs.pytest.org/en/stable/
- pytest, *Configuration* (checked 2026-12-08): https://docs.pytest.org/en/stable/reference/customize.html
- pytest, *Good Integration Practices* (checked 2026-12-08): https://docs.pytest.org/en/stable/explanation/goodpractices.html
- pytest, *pytest import mechanisms and sys.path/PYTHONPATH* (checked 2026-12-08): https://docs.pytest.org/en/stable/explanation/pythonpath.html
- pytest release notes, *pytest 9.2.0* (published 2026-10-27): https://docs.pytest.org/en/stable/changelog.html
- Python.org, *Download Python* (Python 3.15.3 and 3.14.11 released 2026-12-08): https://www.python.org/downloads/

Version caveat: configuration-file precedence, TOML support and command-line behaviour change across pytest majors. Verify against the installed version; pytest 9.0 added native `pytest.toml` and `[tool.pytest]` TOML configuration.

## Reference map

- `references/discovery-and-config.md` - rootdir algorithm, config file precedence, discovery defaults, import modes and a diagnostic sequence. Load when collection or configuration is unclear.
- `references/layout-and-selection.md` - test tree layouts, `conftest.py` placement, node IDs, selection flags and marker-based partitioning. Load when designing or narrowing a suite.
- `references/failure-modes.md` - collection, import, ordering, plugin and version failures with symptoms and recovery. Load when a run contradicts expectations.
- `references/sources.md` - verified versions, URLs, check dates and citation rules. Load when a claim depends on a version or date.
