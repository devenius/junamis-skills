# Sources

All pages were opened on **2026-12-08**. Versions move; re-check before quoting a number.

## Interpreter and language

| Source | URL | Version / date |
|---|---|---|
| Python documentation | https://docs.python.org/3/ | 3.15.3 |
| Status of Python versions | https://devguide.python.org/versions/ | 3.15/3.14 bugfix; 3.13/3.12/3.11 security; 3.10 EOL 2026-10-01; 3.16 in development |
| What's new in Python 3.15 | https://docs.python.org/3/whatsnew/3.15.html | 3.15.0 released 2026-10-09 |
| What's new in Python 3.14 | https://docs.python.org/3/whatsnew/3.14.html | 3.14.0 released 2025-10-07 |
| Free-threading HOWTO | https://docs.python.org/3/howto/free-threading-python.html | 3.15.3 |
| PEP 779 — supported status for free-threaded Python | https://peps.python.org/pep-0779/ | Final, phase II from 3.14 |
| PEP 703 — making the GIL optional | https://peps.python.org/pep-0703/ | Accepted |

## Tooling and packaging

| Tool | URL | Version checked |
|---|---|---|
| uv | https://github.com/astral-sh/uv/releases | 0.13.13 (2026-12-04) |
| pip | https://pypi.org/project/pip/ | 26.3 |
| Poetry | https://pypi.org/project/poetry/ | 2.5.2 (2026-11-21) |
| setuptools | https://pypi.org/project/setuptools/ | 84.2.1 |
| hatchling | https://pypi.org/project/hatchling/ | 1.33.0 (2026-10-28) |
| build | https://pypi.org/project/build/ | 1.6.1 |
| pytest | https://pypi.org/project/pytest/ | 9.2.0 (2026-10-27) |
| mypy | https://pypi.org/project/mypy/ | 2.4.1 (2026-10-28) |
| ruff | https://pypi.org/project/ruff/ | 0.17.6 (2026-11-19) |
| Packaging user guide | https://packaging.python.org/guides/tool-recommendations/ | updated 2026-11-29 |

## Caveats

- These are the latest published versions on the check date, not necessarily what a given project uses. Always read the project's own `pyproject.toml` and lockfile.
- The supported Python branches change every October. The 3.15 branch is current; 3.10 is end-of-life.
- Free-threaded builds are supported but optional; most projects still run the GIL-enabled build. Version-gated claims must name both the version and the build.
- pip, setuptools, hatchling, Poetry and uv ship independently of the interpreter, so the bundled versions in any environment may differ from the table.
