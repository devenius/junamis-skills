# Control flow and resources

## Comprehensions and generators

- A comprehension builds its result eagerly; a generator expression is lazy.
- The loop variable is scoped to the comprehension in Python 3; it does not leak.
- Nested comprehensions are readable up to two levels; beyond that use a named function.
- A generator is one-shot. If a caller may iterate twice, return a list or a fresh iterator.
- `yield from` delegates to a sub-iterator and propagates `send`/`throw`.
- 3.15 allows unpacking inside comprehensions; older versions do not.

```python
squares = (n * n for n in range(10))   # lazy
total = sum(squares)                  # consumed once
```

## Context managers

```python
from contextlib import contextmanager

@contextmanager
def transaction(conn):
    try:
        yield conn
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
```

Rules:

- `__exit__` returning a truthy value suppresses the exception. Return `False`/`None` unless suppression is the contract.
- Use `contextlib.ExitStack` for a dynamic number of resources.
- Use `contextlib.suppress(SpecificError)` rather than a bare `try/except/pass`.
- Async resources need `__aenter__`/`__aexit__` and `async with`; do not call blocking cleanup on the event loop.

## Decorators

```python
import functools
from collections.abc import Callable
from typing import ParamSpec, TypeVar

P = ParamSpec("P")
R = TypeVar("R")

def logged(func: Callable[P, R]) -> Callable[P, R]:
    @functools.wraps(func)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        print(f"calling {func.__name__}")
        return func(*args, **kwargs)
    return wrapper
```

- `functools.wraps` preserves `__name__`, `__doc__` and `__wrapped__`.
- `ParamSpec` keeps the signature visible to type checkers.
- A class-based decorator works when state must live across calls.
- `functools.lru_cache`/`cache` is a decorator with closure state; do not cache unhashable arguments.

## Pattern matching (3.10+)

```python
match event:
    case {"type": "click", "position": (x, y)}:
        handle_click(x, y)
    case Point(x=0, y=0):
        handle_origin()
    case [first, *rest]:
        handle_sequence(first, rest)
    case _:
        handle_unknown(event)
```

- A bare name is a capture pattern, not a comparison; use dotted names or constants to compare.
- Guards (`case x if x > 0:`) add conditions.
- Class patterns use `__match_args__` for positional fields.
- Matching is structural; it does not replace `isinstance` validation of untrusted data.

## Loops and iterators

- `enumerate`, `zip(..., strict=True)` (3.10+) and `itertools` replace manual index bookkeeping.
- Prefer `any`/`all` with a generator for early exit.
- `for ... else` runs the `else` only when no `break` occurred; comment it because it is easy to misread.
