# pyproject and metadata

## Minimal PEP 621 project

```toml
[build-system]
requires = ["hatchling>=1.33"]
build-backend = "hatchling.build"

[project]
name = "example"
version = "1.0.0"
description = "One sentence about the package."
readme = "README.md"
requires-python = ">=3.11"
license = "MIT"
license-files = ["LICENSE"]
authors = [{ name = "Example Author", email = "author@example.com" }]
dependencies = [
  "httpx>=0.27,<1",
  "pydantic>=2.7,<3",
]

[project.optional-dependencies]
test = ["pytest>=9", "pytest-asyncio"]

[project.scripts]
example = "example.cli:main"

[project.entry-points."example.plugins"]
json = "example.plugins.json:Plugin"
```

## Field notes

- `name` is the distribution name; the import package may differ (hyphens become underscores in the wheel).
- `version` may be `dynamic = ["version"]` when the backend computes it (VCS or file).
- `requires-python` is a PEP 440 specifier and bounds the resolver.
- `dependencies` are PEP 508 requirement strings with optional markers: `"tomli>=2; python_version < '3.11'"`.
- `optional-dependencies` become extras: `pip install 'example[test]'`.
- `[project.scripts]` creates console scripts; `[project.gui-scripts]` creates windowed scripts on Windows.
- `[project.entry-points]` supports plugin discovery.
- `license` uses an SPDX expression in current metadata; `license-files` lists the files to ship.
- `classifiers` are legacy but still used by indexes.

## Build-system table

- `requires` lists build-time dependencies, not runtime ones.
- `build-backend` is the dotted module path of the backend object.
- Pin a range you test (`hatchling>=1.33,<2`) to avoid a surprise backend change.

## Backend-specific configuration

```toml
# hatchling
[tool.hatch.build.targets.wheel]
packages = ["src/example"]

# setuptools
[tool.setuptools.packages.find]
where = ["src"]
[tool.setuptools.package-data]
example = ["py.typed", "data/*.json"]

# poetry-core (Poetry 2.x can also read [project])
[tool.poetry]
packages = [{ include = "example", from = "src" }]
```

## Dependency groups

- Extras (`[project.optional-dependencies]`) are part of the public metadata and installable by users.
- Dependency groups (PEP 735 `[dependency-groups]`, supported by uv and Poetry 2.x) are for development only and are not published as extras.
- Keep runtime dependencies minimal and put test, lint, docs and type-checking tools in a group.

## Dynamic metadata

Use `dynamic` only for fields the backend computes. Mixing a static field with a backend that also sets it is an error or silently ignored depending on the backend.
