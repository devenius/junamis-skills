# Tooling and lockfiles

## The layers

| Layer | Responsibility | Examples |
|---|---|---|
| Frontend | Build/install orchestration | `uv`, `pip`, `build`, `poetry` |
| Resolver | Choose versions from constraints | uv, pip, Poetry, pip-tools |
| Backend | Produce wheel/sdist from source | hatchling, setuptools, poetry-core, flit-core |
| Lockfile | Freeze the resolution | `uv.lock`, `poetry.lock`, `pylock.toml`, `requirements.txt` |

Keep the layers distinct: a backend change should not re-lock dependencies, and a lock refresh should not change the build backend.

## uv (0.13.13, 2026-12-04)

```bash
uv venv                      # create .venv
uv sync                      # install from uv.lock (creates it if needed)
uv sync --locked             # fail if the lock is stale
uv add "httpx>=0.27,<1"       # add a runtime dependency
uv add --dev pytest          # add to the dev group
uv lock                      # resolve and write uv.lock
uv build                     # build sdist and wheel
uv run pytest                # run inside the project environment
uv python list               # discover interpreters
```

- `uv.lock` is universal across platforms and Python versions.
- `uv sync --locked` is the CI default: it proves the lock matches `pyproject.toml`.
- `uv python install` manages interpreters; `uv python pin` writes `.python-version`.

## pip (26.3)

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e ".[test]"
python -m pip install --require-hashes -r requirements.txt
python -m pip freeze > requirements.txt
```

- pip does not lock by itself; use `pip-tools` or hashes for reproducibility.
- `--require-hashes` enforces exact artifacts for integrity.
- `-e` is an editable install; verify the wheel separately.

## Poetry (2.5.2, 2026-11-21)

```bash
poetry install --sync          # install exactly the lock
poetry add "httpx>=0.27,<1"
poetry add --group dev pytest
poetry lock
poetry build
poetry publish
```

- Poetry 2.5.x requires Python >=3.10,<4.0.
- `poetry.lock` records the resolved set with environment markers; `poetry export` produces `requirements.txt` when another tool needs it.
- `[tool.poetry]` and `[project]` can coexist; do not duplicate a field.

## Dependency groups (PEP 735)

```toml
[dependency-groups]
test = ["pytest", "pytest-asyncio"]
docs = ["sphinx"]
```

Groups are for development and are not part of the published metadata. Extras remain the way to ship optional runtime features.

## Reproducibility checklist

- Commit the lock for applications; test the resolved set for libraries.
- Pin `requires-python` and the interpreter in CI.
- Install with the locked mode (`--locked`, `--frozen`, `--sync`).
- Pin the build backend in `[build-system].requires`.
- Build in isolation, then install the wheel into a clean environment.
- Record the versions of the manager, backend and interpreter in the change description.
