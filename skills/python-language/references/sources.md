# Sources

All pages were opened on **2026-12-08**. Re-check versions before quoting them.

| Source | URL | Version / note |
|---|---|---|
| Python language reference | https://docs.python.org/3/reference/ | 3.15.2 |
| Data model | https://docs.python.org/3/reference/datamodel.html | 3.15.2 |
| Compound statements (`match`, `with`, `except*`) | https://docs.python.org/3/reference/compound_stmts.html | 3.15.2 |
| Expressions (comprehensions, lambdas) | https://docs.python.org/3/reference/expressions.html | 3.15.2 |
| `dataclasses` | https://docs.python.org/3/library/dataclasses.html | 3.15.2 |
| `typing` | https://docs.python.org/3/library/typing.html | 3.15.2 |
| `contextlib` | https://docs.python.org/3/library/contextlib.html | 3.15.2 |
| `functools` | https://docs.python.org/3/library/functools.html | 3.15.2 |
| What's new in 3.15 | https://docs.python.org/3/whatsnew/3.15.html | 3.15.0, 2026-10-09 |
| What's new in 3.14 | https://docs.python.org/3/whatsnew/3.14.html | 3.14.0, 2025-10-07 |
| Status of Python versions | https://devguide.python.org/versions/ | support branches as of the check date |

## Caveats

- The documentation site always shows the latest 3.x; a project on an older minor may not have a feature. Confirm with `sys.version_info`.
- `match` requires 3.10+, `except*` 3.11+, PEP 695 type parameters 3.12+, t-strings 3.14+.
- Deferred annotations became the default in 3.14 (PEP 649); introspection code written for eager evaluation may need `typing.get_type_hints`.
