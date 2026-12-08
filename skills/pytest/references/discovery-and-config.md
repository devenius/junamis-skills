# Discovery and configuration

Load this when collection or configuration is unclear: a test is missing, the
wrong `conftest.py` is loaded, imports resolve unexpectedly, or two environments
disagree.

## Interpreter first

The `pytest` console script and `python -m pytest` can be different
interpreters or environments. Always establish both:

```bash
python --version
python -m pytest --version    # prints pytest version and loaded plugins
which pytest                 # compare with: python -c "import sys; print(sys.executable)"
```

pytest 9.2.0 requires Python 3.10 or newer. A `ModuleNotFoundError` often means
the test dependencies were installed into a different environment than the one
running the tests.

## rootdir and configfile

The first lines of any run report `rootdir` and `configfile`. The algorithm, as
documented for pytest 9:

1. If `-c <file>` is given, that file is the config and its directory is rootdir.
   In pytest 9 a `-c` path that does not exist, is a directory, or is in an
   unsupported format is a usage error.
2. Determine the common ancestor of the path arguments.
3. Walk up looking for, in order: `pytest.toml`, `.pytest.toml`, `pytest.ini`,
   `.pytest.ini`, `pyproject.toml`, `tox.ini`, `setup.cfg`.
4. If none is found, look for `setup.py`; otherwise keep the common ancestor.

`pyproject.toml` only matches when it contains a `[tool.pytest]` table (pytest
9+), a `[tool.pytest.ini_options]` table, or when nothing else matched.
`options from multiple candidate files are never merged`: the first match wins,
even when it is empty. This is the usual cause of "my `addopts` are ignored".

`rootdir` is used for node IDs and the cache directory. It does not modify
`sys.path` or decide how modules are imported.

## Configuration formats

| File | Section | Notes |
|---|---|---|
| `pytest.toml` / `.pytest.toml` | `[pytest]` | Native TOML types, added in pytest 9.0; highest precedence |
| `pytest.ini` / `.pytest.ini` | `[pytest]` | Classic INI; wins over `pyproject.toml` |
| `pyproject.toml` | `[tool.pytest]` or `[tool.pytest.ini_options]` | Native TOML since 9.0; INI-style since 6.0 |
| `tox.ini` | `[pytest]` | Also used by tox |
| `setup.cfg` | `[tool:pytest]` | Different parser; discouraged by pytest |

Keep exactly one source of truth. If a legacy `pytest.ini` remains beside a new
`pyproject.toml` table, the `pytest.ini` silently wins.

Common keys to inspect:

```toml
[tool.pytest.ini_options]
minversion = "8.0"
addopts = "-ra -q --strict-markers"
testpaths = ["tests"]
pythonpath = ["src"]
markers = ["slow: long-running", "integration: needs services"]
filterwarnings = ["error"]
```

`pythonpath` inserts directories into `sys.path` and is a pytest option, not a
`PYTHONPATH` replacement. Prefer installing the package when possible.

## Discovery defaults

With no overrides pytest collects:

- files named `test_*.py` or `*_test.py`;
- classes prefixed `Test` that do not define `__init__`;
- functions and methods prefixed `test`.

Override with `python_files`, `python_classes`, `python_functions`. Use
`--collect-only -q` to see the resulting node IDs. `norecursedirs` and
`--ignore` remove subtrees; `testpaths` limits the default search when no paths
are given on the command line.

## Import modes

- `prepend` (default): the test file's rootdir-relative first directory without
  `__init__.py` is inserted at the front of `sys.path`. Fast, but two test
  modules with the same basename collide (`import file mismatch`).
- `append`: the rootdir is appended to `sys.path`.
- `importlib`: imports test modules by their dotted path without inserting
  directories into `sys.path`; avoids basename collisions.

Choose `importlib` for large suites or when the application package is
installed. Keep `prepend` for small projects where the working directory is the
intended import root. Mixing editable installs with `prepend` can shadow the
installed package with a local copy.

## Diagnostic sequence

1. `python -m pytest --version` - interpreter and plugins.
2. `python -m pytest --collect-only -q` - rootdir, configfile, collected IDs.
3. `python -m pytest -c <expected-file> --collect-only -q` - force a file and
   see whether behaviour changes.
4. `python -m pytest --trace-config` - list conftest files and plugins loaded.
5. `python -c "import mypkg; print(mypkg.__file__)"` - check what the package
   import actually resolves to.
6. Compare CI and local output for the same three commands before changing code.
