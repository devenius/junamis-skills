# Version and typing posture

## Version discovery

`requires-python` in `pyproject.toml` is a constraint on the project, not proof of the running interpreter. Record all of:

- `sys.version_info` and `sys.implementation` from the actual interpreter;
- the interpreter named in CI, containers and developer machines separately;
- `.python-version` and any lockfile that pins the interpreter;
- the free-threaded build flag (see `environment-discovery.md`).

As of 2026-12-08 the supported branches are 3.15 and 3.14 (bugfix), plus 3.13, 3.12 and 3.11 (security-only). 3.10 is end-of-life. A project may legitimately support older interpreters than the developer runs; the lower bound in `requires-python` is what must stay true.

## Feature gates worth knowing

| Feature | Version |
|---|---|
| Builtin generics (`list[int]`) and `from __future__ import annotations` | 3.9 |
| Structural pattern matching (`match`), `X | Y` unions, `dataclass` `slots`/`kw_only`, `zip(strict=True)` | 3.10 |
| `ExceptionGroup`/`except*`, `asyncio.TaskGroup`, `asyncio.timeout`, `tomllib`, `typing.Self`, `asyncio.Runner` | 3.11 |
| PEP 695 type parameters, `type` statement, `typing.override`, `sys.monitoring` | 3.12 |
| Deferred annotations as the default (PEP 649/749), t-strings, `except` without brackets | 3.14 |
| `frozendict` and sentinel builtins, UTF-8 default encoding, lazy imports | 3.15 |

Do not assume the newest version is installed, and do not assume a feature from the newest release exists on the project's minimum version.

## Typing posture

Decide the posture from the project, not from preference:

- **Checker:** mypy, pyright or ty; record which and its configuration (`[tool.mypy]`, `pyrightconfig.json`, `[tool.ty]`).
- **Strictness:** strict mode is easiest at the start of a project. In an existing codebase, raise strictness per module rather than globally.
- **Boundary validation:** annotations are not enforced at run time. Validate untrusted input with explicit checks or a validation library before constructing typed objects.
- **`py.typed`:** a library that ships annotations must include the `py.typed` marker so consumers see them.
- **Forward references:** prefer PEP 695 syntax on 3.12+, and `from __future__ import annotations` only when the project's tooling and runtime support it. On 3.14+ deferred annotation evaluation changes when annotations are evaluated; check code that introspects `__annotations__`.

## Version-gated syntax in shared code

When a project supports a range, use the lowest supported feature set or guard imports with `sys.version_info`. A syntax error from a newer construct cannot be caught at run time, so the lower bound must be tested in CI.
