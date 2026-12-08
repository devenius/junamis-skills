# Failure modes

Diagnose by evidence. Each entry names a symptom, the likely cause and the next check.

## Cross-cutting failures

| Symptom | Likely cause | Next check |
|---|---|---|
| Works in the checkout, fails after install | Editable install or missing package data | Build a wheel, install into a clean venv, import there |
| Different behaviour in CI | Different interpreter minor version or build | Compare `python -VV` and lockfiles |
| Race only on a free-threaded build | Code relied on the GIL for atomicity | Add a `threading.Lock`; run the test on both builds |
| Tests hang | Unfinished task, unclosed executor, blocking call on the loop | Use `asyncio` debug mode; inspect pending tasks |
| Memory growth | Unbounded cache, retained tasks, executor queue | Profile with `tracemalloc`; bound the structure |
| Exception lost in a wrapper | `except` without `raise ... from` | Inspect `__cause__` and `__context__` |
| Slow startup | Heavy imports or install-layout problem | Profile imports; check the environment |
| "Type error" at runtime | Annotations are not enforced | Add boundary validation |

## Reporting blocked work

When the interpreter, dependency, C compiler or platform needed to verify a claim is unavailable:

1. State the exact command attempted and its output.
2. State which part of the task is unverified as a result.
3. Offer the closest check that is possible.
4. Never describe the work as complete or the check as passed.

## Anti-patterns

- Downgrading the interpreter to make an error disappear without understanding the version gate.
- Disabling the type checker or a lint rule globally to hide one diagnostic.
- `pip install --break-system-packages` or `sudo pip` on a system interpreter.
- Catching `Exception` around a task and dropping `CancelledError` semantics.
- Re-locking dependencies while debugging an unrelated language bug.
