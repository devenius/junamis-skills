# Sources

All pages were opened on **2026-12-08**. Versions move; re-check before quoting them.

## Specifications and guides

| Source | URL | Note |
|---|---|---|
| Python Packaging User Guide | https://packaging.python.org/ | Living guide |
| Tool recommendations | https://packaging.python.org/guides/tool-recommendations/ | Updated 2026-11-29 |
| PyPA specifications | https://packaging.python.org/specifications/ | pyproject.toml, build-system, entry points, dependency groups |
| `pyproject.toml` specification | https://packaging.python.org/en/latest/specifications/pyproject-toml/ | PEP 518/621 |
| Entry points specification | https://packaging.python.org/en/latest/specifications/entry-points/ | Console scripts and plugins |
| Version specifiers (PEP 440) | https://packaging.python.org/en/latest/specifications/version-specifiers/ | Version scheme |
| Dependency groups (PEP 735) | https://peps.python.org/pep-0735/ | Dev groups vs extras |

## Tools

| Tool | URL | Version checked |
|---|---|---|
| uv | https://github.com/astral-sh/uv/releases | 0.13.13 (2026-12-04) |
| pip | https://pypi.org/project/pip/ | 26.3 |
| Poetry | https://pypi.org/project/poetry/ | 2.5.2 (2026-11-21) |
| setuptools | https://pypi.org/project/setuptools/ | 84.2.1 |
| hatchling | https://pypi.org/project/hatchling/ | 1.33.0 (2026-10-28) |
| build | https://pypi.org/project/build/ | 1.6.1 |
| twine | https://pypi.org/project/twine/ | Verify at use time |

## Interpreter

| Source | URL | Note |
|---|---|---|
| Status of Python versions | https://devguide.python.org/versions/ | 3.15/3.14 bugfix; 3.13/3.12/3.11 security; 3.10 EOL |
| Free-threading HOWTO | https://docs.python.org/3/howto/free-threading-python.html | `abi3t`, build identification |
| What's new in 3.15 | https://docs.python.org/3/whatsnew/3.15.html | `abi3t` stable ABI |

## Caveats

- Tool versions are independent of the interpreter and change frequently; always read the project's lockfile and the installed `--version`.
- pip, setuptools and hatchling are often bundled with an interpreter at a different version than the latest on PyPI.
- `[tool.poetry]` and `[project]` metadata can coexist; the exact precedence depends on the Poetry version, so do not mix a field between them.
- Free-threaded wheel support varies by project; verify before promising it.
