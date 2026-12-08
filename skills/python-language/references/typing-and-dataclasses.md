# Typing and dataclasses

## Annotation basics

- Annotations are evaluated according to the interpreter version. Since 3.14, PEP 649 defers evaluation by default; earlier versions evaluate eagerly unless `from __future__ import annotations` is used.
- Annotations are **not** runtime enforcement. Validate at boundaries.
- Builtin generics (`list[int]`, `dict[str, int]`) need 3.9+; `X | Y` unions need 3.10+.
- `typing.get_type_hints` resolves forward references; use it when introspecting.

## Choosing a type construct

| Need | Use |
|---|---|
| A value of one of several shapes | `Union` / `X | Y` (3.10+) |
| A value that supports some operations | `Protocol` (structural typing) |
| A dict with fixed keys | `TypedDict` |
| A fixed-length heterogeneous tuple | `tuple[int, str]` |
| A named variant | `Literal["a", "b"]` |
| A subclass relationship | A generic `TypeVar` with a bound |
| Decorator-preserved signature | `ParamSpec` |
| Return the enclosing type | `Self` (3.11+) |

## PEP 695 syntax (3.12+)

```python
type Vector = list[float]

def first[T](items: list[T]) -> T:
    return items[0]

class Box[T]:
    def __init__(self, value: T) -> None:
        self.value = value
```

On older versions use explicit `TypeVar` and `Generic`.

## Dataclasses

```python
from dataclasses import dataclass, field

@dataclass(frozen=True, slots=True, kw_only=True)
class Point:
    x: float
    y: float
    tags: list[str] = field(default_factory=list)
```

Choices that matter:

- `frozen=True` gives immutability and a generated `__hash__`; it changes mutation semantics.
- `slots=True` (3.10+) saves memory but breaks multiple inheritance patterns and dynamic attributes.
- `kw_only=True` (3.10+) removes field-order constraints.
- Defaults must be immutable or produced by `default_factory`.
- `field(compare=False)` and `field(repr=False)` control generated methods.
- `__post_init__` runs after the generated `__init__`; with `frozen=True` use `object.__setattr__`.

`dataclasses.asdict` recurses into nested dataclasses and containers; `dataclasses.replace` returns a new instance.

## Checker discipline

Run the configured checker on touched files. Prefer fixing the type or narrowing with `isinstance` over `# type: ignore`, and if a suppression is necessary, use a specific error code with a reason.
