---
name: python-packaging
description: "Use when Python work is about the environment or the artifact rather than the code: writing pyproject.toml with PEP 621 metadata, choosing a build backend, using uv, pip or Poetry, resolving or refreshing lockfiles, organising dependency groups, doing editable installs, declaring entry points, building wheels and sdists, or making a reproducible environment. Leaves language semantics and concurrency to their own skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: python
  category: languages
  kind: capability
---

# Python packaging

## Purpose and activation

Use this skill to make a Python project installable and reproducible: one declarative `pyproject.toml`, one deliberate build backend, one committed lockfile, and a clean-environment check that the built artifact actually works. Most "it works on my machine" Python failures are environment or packaging failures, not language failures.

The outcome is a project whose declared dependencies, resolved lock, built wheel and installed behaviour agree, verified by installing into a fresh environment.

Activate when:

- creating or migrating `pyproject.toml` (PEP 621 `[project]` metadata);
- choosing between setuptools, hatchling, poetry-core, flit-core or pdm-backend;
- adopting or reconciling uv, pip, Poetry or pipx;
- a lockfile is stale, missing or conflicts with `requires-python`;
- defining dependency groups (dev, test, docs) or optional extras;
- an editable install behaves differently from an installed wheel;
- declaring console scripts or plugin entry points;
- building a wheel or sdist, or preparing a release to PyPI;
- reproducing CI or a container environment locally.

## When not to use

- **Language semantics, protocols, exceptions, decorators:** use `python-language`.
- **Threads, processes, asyncio, cancellation:** use `python-concurrency`.
- **Interpreter choice or a broad toolchain question:** start with `python`.
- **Publishing pipeline, registry credentials or deployment:** use `devops-*`; this skill covers what to build, not how to deploy it.
- **Dependency vulnerability review or secret handling:** use `security-*`.
- **A general refactor or code review:** use `software-engineering`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Project file | `pyproject.toml`: `[build-system]`, `[project]`, `requires-python`, dependencies, optional-dependencies, `[tool.*]`, dynamic fields. |
| Legacy files | `setup.py`, `setup.cfg`, `requirements*.txt`, `MANIFEST.in`, `Pipfile`. |
| Backend | `build-backend` and `requires`, plus the backend version actually installed. |
| Manager | uv (`uv.lock`), Poetry (`poetry.lock`), pip-tools (`*.txt`), PDM (`pdm.lock`), or plain pip. |
| Lockfile | Present, committed, current with `pyproject.toml`, and consistent with `requires-python`. |
| Environment | Active venv, interpreter, installed package versions, editable installs (`pip list --editable`). |
| Layout | `src/` versus flat, package discovery, data files, entry points. |
| Artifact | Wheel/sdist contents, version scheme, publishing target. |
| Acceptance | `uv sync --locked` or `pip install .` succeeds in a clean venv, and the import/CLI works. |

## Workflow

1. **Record the baseline.** Interpreter, manager and backend versions; `pip list`; whether the tree is clean.
2. **Pick one source of truth.** `pyproject.toml` for metadata; one manager for resolution. Do not edit both `requirements.txt` and the lockfile by hand.
3. **Declare metadata (PEP 621).** `name`, `version` (or `dynamic`), `requires-python`, `dependencies`, `optional-dependencies`, entry points, licence.
4. **Choose the backend deliberately.** See the table below.
5. **Group dependencies.** Runtime in `dependencies`; dev/test/docs in dependency groups or extras.
6. **Lock and install.** Resolve once, commit the lock, install with `--locked`/`--frozen` in CI.
7. **Build the artifact.** Produce wheel and sdist in isolation.
8. **Install the wheel into a clean environment.** Import the package and run the entry point.
9. **Report.** State the versions, the lock state, the artifact contents and what was verified.

### Backend selection

| Need | Backend |
|---|---|
| Pure Python, minimal config | flit-core or hatchling |
| Extensible, plugin hooks, common default | hatchling |
| Legacy compatibility, C extensions, huge ecosystem | setuptools |
| Poetry workflow and `[tool.poetry]` metadata | poetry-core |
| PDM workflow | pdm-backend |

Backends implement PEP 517/518. The frontend (`uv build`, `python -m build`, `pip wheel`) is independent of the backend.

## Correctness, security and operations

- **One metadata source.** Put metadata in `[project]` (PEP 621). Use `dynamic` only for fields a tool computes (for example version from a VCS tag).
- **`requires-python` is a contract.** It bounds the resolver and must match what the code and tests actually support.
- **Commit the lockfile for applications.** For libraries, usually commit less (dependencies are ranges consumed by users) but still test the resolved set. Poetry 2.x and uv both support dependency groups.
- **Editable installs are not proof.** `pip install -e .` can expose files that the wheel omits. Always verify with a real wheel in a clean venv.
- **Package data is explicit.** Configure inclusion (hatchling `[tool.hatch.build]`, setuptools `include-package-data` plus `MANIFEST.in` or `[tool.setuptools.package-data]`).
- **Entry points are API.** `[project.scripts]` and `[project.entry-points]` names are public; changing them breaks users.
- **Pin the build backend.** `[build-system] requires` should constrain the backend range you test.
- **Supply-chain hygiene.** Prefer hashes or a lockfile, install from a trusted index, and never put credentials in `pyproject.toml` or the repo. Use trusted publishing (OIDC) where available.
- **Version is a promise.** Use a scheme (PEP 440) and do not reuse a published version; PyPI rejects duplicates.
- **Do not run `setup.py` directly.** It is deprecated; use a PEP 517 frontend.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wheel missing a module or data file | Import works editable, fails installed | Fix package discovery or package-data config; rebuild and reinstall |
| Stale lock | `uv sync --locked` / `poetry install` refuses | Re-lock, review the diff, commit |
| Wrong interpreter | Resolver picks an incompatible version | Set `requires-python`, `.python-version` and the venv interpreter |
| Backend and metadata disagree | Build error or ignored fields | Use one metadata style per backend; read the backend docs |
| Version conflict | Resolver backtracks or fails | Inspect the constraint graph; widen or pin deliberately |
| Editable shadowing | Old `.pth` or stale install wins | Remove and reinstall in a clean venv |
| Non-reproducible build | Different artifact from the same source | Pin backend, use isolation, avoid timestamps |
| Credentials leaked | Token in config or log | Revoke, rotate, use trusted publishing |
| Published wrong version | Immutable release on PyPI | Yank if allowed; publish a new patch |
| Unverified build | No clean install | Report `not run`, do not claim success |

When the index, interpreter or backend is unavailable, stop and report the exact command attempted. Never claim a build, install or publish succeeded when it was not run.

## Verification and completion criteria

```bash
python -VV
uv --version            # or: poetry --version
python -m pip --version
uv sync --locked        # or: poetry install --sync
python -m build         # or: uv build
python -m venv /tmp/clean && /tmp/clean/bin/pip install dist/*.whl
/tmp/clean/bin/python -c "import your_package; print(your_package.__version__)"
/tmp/clean/bin/your-cli --help
python -m pytest
```

Complete when:

- the interpreter, manager and backend versions are recorded;
- `pyproject.toml` is the single metadata source and the backend is explicit;
- the lockfile is current and committed according to the project's policy;
- wheel and sdist build in isolation;
- the wheel installs into a clean environment, imports, and runs its entry point;
- dependency groups and `requires-python` are consistent with what was tested;
- no unrun build, install or publish is reported as passed.

## Related first-party skills

- `python` — family entry for interpreter and environment discovery.
- `python-language` and `python-concurrency` for code behaviour once the environment is correct.
- `software-engineering-dependency-management` for dependency policy beyond one project.
- `security-*` for supply-chain review and secret handling.
- `devops-*` for publishing, CI runners and deployment.
- `software-engineering` for general change discipline.

## External recommendations

None. The Python Packaging User Guide, PyPA specifications (PEP 517/518/621/440) and each tool's documentation are the authority. No external skill is required, bundled or silently applied.

## Sources

- Python Packaging User Guide, tool recommendations (updated 2026-11-29). Accessed 2026-12-08. https://packaging.python.org/guides/tool-recommendations/
- PyPA specifications: pyproject.toml, build-system, entry points. Accessed 2026-12-08. https://packaging.python.org/specifications/
- uv 0.13.13 release notes (2026-12-04). Accessed 2026-12-08. https://github.com/astral-sh/uv/releases
- Poetry 2.5.2 (2026-11-21). Accessed 2026-12-08. https://pypi.org/project/poetry/
- pip 26.3, setuptools 84.2.1, hatchling 1.33.0, build 1.6.1. Accessed 2026-12-08. https://pypi.org/
- Status of Python versions. Accessed 2026-12-08. https://devguide.python.org/versions/

## Reference map

| File | Load when |
|---|---|
| [pyproject and metadata](references/pyproject.md) | Writing PEP 621 metadata, build-system tables and backend-specific config |
| [Tooling and lockfiles](references/tooling.md) | Choosing uv, pip, Poetry or pip-tools; resolving, locking and grouping dependencies |
| [Building and distributing](references/building-distributing.md) | Wheels, sdists, entry points, editable installs, package data and publishing |
| [Failure modes](references/failure-modes.md) | Diagnosing an install that differs from the checkout, or a stale lock |
| [Sources](references/sources.md) | Checking versions and the URLs behind a claim |
