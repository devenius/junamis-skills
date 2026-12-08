# Building and distributing

## Wheel and sdist

- **sdist** (`.tar.gz`): source archive; the backend builds a wheel from it.
- **wheel** (`.whl`): a zip with the package, metadata and `.dist-info/RECORD`; installs without running arbitrary build code.
- The wheel tag encodes Python implementation/version (`cp313`, `cp314t` for free-threaded), ABI (`abi3`, `abi3t` from 3.15) and platform (`manylinux`, `macosx`, `win_amd64`).

```bash
python -m build            # sdist + wheel (build 1.6.1)
uv build                   # same, via uv 0.13.13
python -m build --sdist
python -m build --wheel
```

Build in isolation (the default) so `[build-system].requires` is honoured.

## Inspecting the artifact

```bash
unzip -l dist/example-1.0.0-py3-none-any.whl
tar -tzf dist/example-1.0.0.tar.gz | head
python -m zipfile -l dist/example-1.0.0-py3-none-any.whl
```

Check that modules, `py.typed`, data files, entry-point metadata and the licence are present, and that no tests, secrets or local paths are shipped.

## Editable installs

```bash
python -m pip install -e ".[test]"
```

- Editable installs point at the source tree; a missing package-data file or an unpublished module still works locally.
- Always follow with a wheel install into a clean venv.
- Modern editable installs use PEP 660 hooks; older `setup.py develop` is deprecated.

## Entry points

- `[project.scripts]` creates a console executable that calls the named function.
- `[project.entry-points."<group>"]` lets other packages discover plugins via `importlib.metadata`.
- Entry point names are public API; renaming breaks downstream users and scripts.

## Package data

```toml
# hatchling
[tool.hatch.build.targets.wheel]
packages = ["src/example"]
force-include = { "src/example/data" = "example/data" }

# setuptools
[tool.setuptools.package-data]
example = ["py.typed", "data/*.json"]
```

- `importlib.resources` is the modern way to read packaged data, not `__file__` arithmetic.
- Data outside the package (docs, examples) belongs in the sdist, not the wheel.

## Versioning

- Use PEP 440 versions (`1.2.3`, `1.2.3rc1`, `1.2.3.post1`).
- A published version is immutable on PyPI; publish a new patch instead of re-uploading.
- `dynamic = ["version"]` with a VCS tag keeps one source of truth but requires the tag at build time.

## Publishing

```bash
python -m twine check dist/*
python -m twine upload --repository testpypi dist/*
python -m twine upload dist/*
```

- Prefer trusted publishing (OIDC) over long-lived API tokens.
- Never commit tokens or `.pypirc` with credentials.
- Upload the artifacts you tested, and only after the clean-install check.

## Free-threaded wheels

From 3.15 the `abi3t` stable ABI allows one extension wheel to cover free-threaded builds. Until a project supports it, it must publish `cp3XXt` wheels or state that free-threaded installs build from source. Do not claim free-threaded support without a wheel or a tested source build.
