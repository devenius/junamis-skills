# Interpreter and environment discovery

Record facts before advising. This file is the checklist behind the discovery table in `SKILL.md`.

## Interpreter

```bash
python -VV
python3 -VV
which -a python python3      # Windows: py --list
python -c "import sys; print(sys.executable); print(sys.version_info); print(sys.implementation)"
```

- `python` and `python3` may be different installs.
- The interpreter that runs tests may differ from the one that runs the application.
- `sys.executable` is the authoritative path for the running process.

## Free-threaded builds

```bash
python -VV    # prints "free-threading build" when it is one
python -c "import sys, sysconfig; print(sysconfig.get_config_var('Py_GIL_DISABLED')); print(sys._is_gil_enabled())"
```

- `sysconfig.get_config_var("Py_GIL_DISABLED") == 1` means the build supports free threading; it is the recommended build-level check.
- `sys._is_gil_enabled()` reports whether the GIL is active in this process.
- `PYTHON_GIL=1` or `-X gil` re-enables the GIL at run time.
- Importing a C extension that is not marked free-threading-safe can re-enable the GIL with a warning.
- Free-threaded interpreters often use a `t` suffix (`python3.14t`).

## Virtual environment

```bash
python -c "import sys; print(sys.prefix); print(sys.base_prefix)"
echo "$VIRTUAL_ENV"
ls -la .venv
```

- `sys.prefix != sys.base_prefix` means a virtual environment is active.
- Never install into the system interpreter to "make it work".

## Project configuration

| File | What it tells you |
|---|---|
| `pyproject.toml` | `requires-python`, dependencies, build backend, tool configuration |
| `uv.lock`, `poetry.lock`, `pylock.toml` | Exact resolved versions |
| `requirements*.txt` | Legacy or layered constraints |
| `setup.cfg`, `setup.py` | Legacy metadata and dynamic configuration |
| `.python-version` | Interpreter selected by version managers |
| `tox.ini`, `noxfile.py` | The version matrix the project actually tests |
| `.github/workflows/*` | What CI really runs |

## Commands

Record the exact commands for tests, lint, type check, build and run, and whether they pass on an unmodified tree. A baseline is what makes a later claim of "fixed" meaningful.
