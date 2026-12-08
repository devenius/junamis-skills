# Exceptions

## Chaining

```python
try:
    config = load(path)
except OSError as exc:
    raise ConfigError(f"cannot read {path}") from exc
```

- `raise X from exc` sets `__cause__` and prints "The above exception was the direct cause of the following exception".
- `raise X` inside an `except` block sets `__context__` implicitly and prints "During handling of the above exception...".
- `raise X from None` suppresses the context deliberately.
- A bare `raise` re-raises the current exception preserving the traceback.

## Catching

- Catch the narrowest exception that you can handle.
- Do not catch `Exception` around code that may raise `asyncio.CancelledError` (a `BaseException` on 3.8+) without re-raising it.
- `except (A, B) as exc:` groups unrelated errors; make sure the handling makes sense for both.
- Avoid `except: pass`. If suppression is intended, use `contextlib.suppress`.

## Exception groups (3.11+)

```python
try:
    async with asyncio.TaskGroup() as tg:
        tg.create_task(work_a())
        tg.create_task(work_b())
except* ValueError as group:
    for exc in group.exceptions:
        report(exc)
```

- `ExceptionGroup` carries several exceptions; `except*` handles each subgroup.
- `TaskGroup` raises an `ExceptionGroup` when a child fails, and cancels its siblings.
- `BaseExceptionGroup` can include `CancelledError`.

## Custom exceptions

```python
class AppError(Exception):
    """Base for this application."""

class NotFound(AppError):
    def __init__(self, resource: str) -> None:
        super().__init__(resource)
        self.resource = resource
```

- Give the base class a docstring and derive specific errors from it.
- Do not subclass built-in exceptions for unrelated meanings (`KeyError` for an HTTP 400).
- Keep messages free of secrets and personal data.

## Cleanup

- `finally` runs on normal exit and on exception, but not reliably after `os._exit` or a hard kill.
- `with`/`async with` is the preferred cleanup mechanism.
- `sys.excepthook` and `threading.excepthook` handle uncaught errors; do not depend on them for resource cleanup.

## Retries

Retry only on transient errors, with a bound and backoff. A blanket retry around a non-idempotent operation can duplicate side effects. Log the attempt and the final cause.
