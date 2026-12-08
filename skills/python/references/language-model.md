# Language model and routing

The Python family has one entry point and three capabilities. This file explains what each owns and how to route a mixed request.

## The three concerns

- **Language (`python-language`)** owns the semantics of code that runs in one thread: the data model (`__dunder__` protocols), iteration and comprehensions, generators, context managers, decorators, exceptions and chaining, pattern matching, dataclasses, descriptors, and the syntax that depends on the language version.
- **Concurrency (`python-concurrency`)** owns code that runs in more than one logical thread of control: `threading`, `multiprocessing`, `concurrent.futures`, `asyncio`, task lifetime, cancellation, timeouts, backpressure, and the GIL or free-threaded implications.
- **Packaging (`python-packaging`)** owns everything outside the source file that determines what runs: `pyproject.toml`, the build backend, the virtual environment, lockfiles, dependency groups, entry points, wheels/sdists and publishing.

## Routing rules

1. Discover the interpreter, the environment and the project file first. A "language" bug is sometimes a stale editable install.
2. Name the failure class from evidence, not from the prompt's wording.
3. Load one capability unless the evidence spans two. A concurrency bug that only appears in the installed package needs both `python-concurrency` and `python-packaging`.
4. Hand off what a framework or data skill owns. Do not restate Django request handling inside the Python family.
5. Keep changes separable: a language fix should not also re-lock dependencies.

## Mixed-signal examples

| Signal | Likely owner | Why |
|---|---|---|
| `AttributeError` only after install | `python-packaging` | The wheel is missing a module or package data |
| Event loop stalls under load | `python-concurrency` | A blocking call runs on the loop thread |
| `asyncio.CancelledError` swallowed | Both concurrency and language | Task lifetime plus `except Exception`/`BaseException` semantics |
| Typed dict accepted at runtime but crashes | `python-language` | Annotations are not runtime validation |
| Tests pass, CI fails on another version | Family discovery | Version-gated syntax or behaviour |
| Slow imports on every command | `python-packaging` | Environment or install layout problem |

## Boundaries with cross-domain skills

Web frameworks (`django`, `fastapi`, `flask`), data access (`sqlalchemy`, `database-*`), testing strategy (`testing`, `testing-unit`) and general engineering (`software-engineering`) have their own homes. The Python family supplies the language, concurrency and packaging seam around them; it does not duplicate their guidance.
