---
name: python
description: "Use when a Python task is broad or mixed: resolving an interpreter, virtual environment or toolchain, choosing a project layout or typing posture, or deciding whether a problem is language semantics, concurrency or packaging. Family entry point that discovers the Python version and build (including free-threaded), applies cross-cutting rules, and routes to python-language, python-concurrency or python-packaging without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: python
  category: languages
  kind: language
---

# Python

## Purpose and activation

Use the Python family to build, review and repair applications and libraries whose behaviour can be reproduced from the interpreter version, the environment and the project's own configuration. Python spans three concerns that are often learned separately: the language and typing model, the lifetime of concurrent work, and the packaging/environment path that turns source into an installed artifact.

The outcome is a scoped decision or change that names the interpreter version and build, the environment, the project boundary and the matching capability, and is verified with the project's own commands. Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task names Python but not a specific concern ("review this service", "make this idiomatic");
- several concerns interact, such as an async handler that also has a packaging problem;
- a new project, package layout or virtual environment must be chosen;
- the same symptom could be language, concurrency or environment (tests pass locally, the installed package fails);
- a review must separate a language guarantee from a runtime or packaging assumption.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the whole family.

## When not to use

- **Data model, protocols, comprehensions, context managers, decorators, exceptions, pattern matching, dataclasses, descriptors or version-gated syntax:** use `python-language`.
- **Threads, processes, asyncio, task groups, timeouts, cancellation, the GIL or free-threaded builds in concurrent code:** use `python-concurrency`.
- **`pyproject.toml`, build backends, uv/pip/Poetry, lockfiles, dependency groups, editable installs, entry points, wheels/sdists or publishing:** use `python-packaging`.
- **Django, FastAPI or Flask application structure, routing, middleware or security:** use `django`, `fastapi` or `flask` (planned) and their children.
- **Schema, query plans, transactions or migrations:** use `sqlalchemy` (planned) or `database-*`; this family only shapes the Python side of data access.
- **Container platform, pipeline or rollout:** use `docker`, `kubernetes` or `devops-*`.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Interpreter | `python -VV`, `python3 -VV`, the executable path (`sys.executable`), `sys.version_info`, and on Windows `py --list`. Note the CI, container and developer interpreters separately. |
| Build | Whether the interpreter is free-threaded: `python -VV` and `sys.version` contain "free-threading build"; `sysconfig.get_config_var("Py_GIL_DISABLED")` is the recommended build check; `sys._is_gil_enabled()` reports the running state. `PYTHON_GIL` and `-X gil` can re-enable the GIL. |
| Environment | Active virtual environment (`sys.prefix` vs `sys.base_prefix`), `.venv/`, `VIRTUAL_ENV`, `uv`/`poetry`/`pip` origin, and whether packages are installed system-wide. |
| Project | `pyproject.toml` (`[project]`, `requires-python`, `[build-system]`, `[tool.*]`), lockfiles (`uv.lock`, `poetry.lock`, `pylock.toml`), `requirements*.txt`, `setup.cfg`, `setup.py`, `.python-version`. |
| Layout | `src/` versus flat package, tests location, namespace packages, generated files, entry points, package data. |
| Typing | Annotations present or absent, `from __future__ import annotations`, the configured checker (mypy, pyright, ty) and its strictness, `py.typed`. |
| Commands | Exact test, lint, type-check, build and run commands; which run in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test, a reproducible install, a clean type check, a race-free async run, a wheel that installs and imports. |

At authoring time (2026-12-08) Python 3.15.2 is the latest stable release and the supported branches are 3.15 and 3.14 (bugfix) plus 3.13, 3.12 and 3.11 (security-only); 3.10 reached end of life on 2026-10-01 and 3.16 is in development. Do not assume any of these is installed. Free-threaded builds have been available since 3.13, were officially supported from 3.14 (PEP 779), and gained the `abi3t` stable ABI in 3.15. Verify the feature in the installed version before relying on it.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator and how it will be observed. "The service must install from a lockfile and pass its async tests on 3.13" is an outcome, not a request for more abstractions.
2. **Discover.** Complete the table above. Capture a baseline with the project's own test, lint and type-check commands before editing.
3. **Classify the failure.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Python.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, concurrency and packaging changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's tests and type checker, install the built artifact into a clean environment, and exercise the concurrent path when relevant.
7. **Report.** State the interpreter and build facts, the failure class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Type design is unclear; a protocol is bypassed; a context manager leaks; exception chaining is lost; matching or dataclass behaviour is surprising | `python-language` | Simpler representation, explicit protocol, correct cleanup, typed error with `__cause__`, regression test |
| Concurrency | Event loop blocked; task never cancelled; thread or memory growth; race; hang on shutdown; GIL assumption wrong | `python-concurrency` | Owned task lifetime, `TaskGroup`/timeout, cancellation propagation, bounded executor, race and async test |
| Packaging/environment | Wrong interpreter; dependency drift; editable install hides a missing file; wheel lacks package data; lockfile stale | `python-packaging` | Pinned environment, corrected `pyproject.toml`, reproducible lock, built and installed wheel |
| Web framework | Routing, middleware order, request context, ORM session or status contract dominates | `django`, `fastapi`, `flask` (planned) | Delegate framework design; keep the Python seam thin |
| Data access | Query shape, transaction boundary or migration is the cause | `sqlalchemy` (planned), `database-*` | Delegate the data decision; keep the Python seam thin |
| General engineering | The defect is process, review or refactoring discipline, not Python | `software-engineering` | Hand off; do not invent a Python-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security, performance and operations

- **Discover before asserting.** `requires-python` is a declaration, not proof of the running interpreter. Confirm `sys.version_info` and the build flag in the environment that will run the code.
- **One environment per project.** Install into a virtual environment, never into the system interpreter. Reproduce CI's interpreter and package versions before diagnosing a failure.
- **The GIL is an implementation detail, not a correctness tool.** Standard CPython serialises bytecode execution, but free-threaded builds do not; code that relies on the GIL for atomicity is wrong on both. Use explicit locks for shared mutable state.
- **Await and cancel deliberately.** Every task needs an owner and an exit path. Prefer `asyncio.TaskGroup` (3.11+) and `asyncio.timeout` (3.11+) over bare `create_task` plus manual bookkeeping.
- **Exceptions carry meaning.** Use `raise ... from ...` to preserve the cause, catch the narrowest exception, and never swallow `BaseException` unless you re-raise after cleanup.
- **Types are a tool, not a runtime.** Annotations are not enforced at run time. Validate untrusted input at the boundary (dataclasses plus explicit checks, or a validation library) rather than trusting a type hint.
- **Pin for reproducibility.** Commit the lockfile, declare dependency groups, and build from an isolated environment. A successful local import is not evidence that the wheel is complete.
- **Protect untrusted input.** Bound parsing and subprocess arguments, never use `shell=True` with untrusted strings, avoid `eval`/`exec` on input, and do not log secrets or full tokens.
- **Measure before optimising.** Use `timeit`, `cProfile` or `pyperf` with a stated method. A remembered benchmark is not a measurement of the user's program.

Version-dependent advice: deferred annotations (PEP 649 default in 3.14), `TaskGroup`/`timeout` (3.11), `except*` (3.11), `match` (3.10), `X | Y` unions (3.10), builtin generics (3.9), PEP 695 type-parameter syntax (3.12), `type` statement (3.12), `tomllib` (3.11), `frozendict`/sentinel builtins and UTF-8 default encoding (3.15) and free-threaded support (3.13 experimental, 3.14 supported, 3.15 `abi3t`) all depend on the language version and build. Confirm both before recommending either.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong interpreter | `python` resolves to a different version than the project declares | Pin with `.python-version` and `requires-python`; recreate the environment with the intended interpreter |
| System-wide install | Packages exist outside the venv; `pip install` needs elevation | Create a project venv and reinstall; never "fix" permissions on the system Python |
| GIL assumption on a free-threaded build | Race appears only on `python3.14t`/`3.15t` | Add explicit synchronisation; test on both builds when free-threading is in scope |
| Stale lockfile | `uv sync --locked`/`poetry install` rejects it | Re-lock deliberately, review the diff, and commit the new lock |
| Editable install hides missing files | Works locally, fails from a wheel | Build the wheel, install it into a clean venv, and import from there |
| Event loop blocked | Async throughput collapses under a sync call | Move blocking work to `asyncio.to_thread` or an executor; route to `python-concurrency` |
| Lost exception cause | Traceback shows only the wrapper | Re-raise with `from`; inspect `__cause__` and `__context__` |
| Broad refactor for a narrow defect | Diff touches unrelated modules and cannot be verified | Bound the change; keep behaviour and verify with a characterization test |
| Unverified performance claim | No baseline, profile or benchmark | Measure first; report `unmeasured` rather than inventing a number |

When an interpreter, dependency, C compiler or platform is unavailable, stop and report the blocker with the exact command attempted. Never claim a test, type check, build, race run or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
python -VV
python -c "import sys, sysconfig; print(sys.version_info); print(sys.executable); print(sysconfig.get_config_var('Py_GIL_DISABLED'))"
python -m pip --version
uv --version            # or: poetry --version
python -m pytest        # or the project's runner
python -m mypy src      # or pyright/ty
python -m build         # when packaging is in scope
python -m compileall -q src   # syntax check without importing
```

Complete when:

- the interpreter version, build (GIL state) and environment are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's tests, lint and type check pass with the recorded interpreter, or failures are reported;
- concurrent work has an async or race test when the change touches concurrency;
- the built artifact installs and imports in a clean environment, or the missing step is named;
- version-gated advice cites the version and build that support it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them.

- `python-language` — data model and protocols, comprehensions/generators, context managers, decorators, exceptions, pattern matching, dataclasses, descriptors and version-gated syntax.
- `python-concurrency` — GIL and free-threaded implications, threads/processes/asyncio, `TaskGroup`/`timeout`, cancellation, `run_in_executor`, backpressure and async testing.
- `python-packaging` — `pyproject.toml` (PEP 621), build backends, uv/pip/Poetry, lockfiles, dependency groups, editable installs, entry points, wheel/sdist and reproducible environments.
- `django`, `fastapi`, `flask` (planned) — web application frameworks and their own children.
- `sqlalchemy` (planned), `database-*` — persistence, queries, transactions and migrations.
- `testing`, `testing-unit` — test strategy and unit-test design beyond the runner.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.

## External recommendations

None. The Python documentation, the packaging user guide and each tool's own documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Python documentation, version 3.15.2. Accessed 2026-12-08. https://docs.python.org/3/
- Status of Python versions: supported branches and end-of-life dates. Accessed 2026-12-08. https://devguide.python.org/versions/
- Python 3.15 release notes: lazy imports, `frozendict`/sentinel, UTF-8 default, `abi3t`. Accessed 2026-12-08. https://docs.python.org/3/whatsnew/3.15.html
- Python 3.14 release notes: PEP 649 deferred annotations, PEP 779 free-threaded support, PEP 750 t-strings. Accessed 2026-12-08. https://docs.python.org/3/whatsnew/3.14.html
- Python support for free threading: build identification, `sys._is_gil_enabled`, `PYTHON_GIL`. Accessed 2026-12-08. https://docs.python.org/3/howto/free-threading-python.html
- PEP 779, criteria for supported free-threaded Python. Accessed 2026-12-08. https://peps.python.org/pep-0779/
- Python Packaging User Guide: tool recommendations. Accessed 2026-12-08. https://packaging.python.org/guides/tool-recommendations/

## Reference map

| File | Load when |
|---|---|
| [Language model and routing](references/language-model.md) | Classifying a mixed task, choosing among the three children, or reviewing cross-cutting decisions |
| [Version and typing posture](references/version-and-typing.md) | Deciding what a `requires-python` range permits and how strict the typing setup should be |
| [Interpreter and environment discovery](references/environment-discovery.md) | Resolving which Python, build and virtual environment a project actually uses |
| [Failure modes](references/failure-modes.md) | Diagnosing a symptom that spans language, concurrency and packaging |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
