# Data model and protocols

## Special-method lookup

Dunder methods are looked up on the **type**, not the instance. `len(x)` calls `type(x).__len__(x)`, so assigning `x.__len__` does nothing. This is why protocols belong on classes, not instances.

## Common protocols

| Protocol | Methods | Notes |
|---|---|---|
| Iterable | `__iter__` | Return a fresh iterator each call |
| Iterator | `__next__`, `__iter__` returning `self` | Raise `StopIteration` when done |
| Sized / Container | `__len__`, `__contains__` | `__contains__` falls back to iteration |
| Context manager | `__enter__`, `__exit__` | `__exit__` receives the exception triple |
| Async context manager | `__aenter__`, `__aexit__` | Used with `async with` |
| Callable | `__call__` | Enables the instance to be called |
| Sequence | `__getitem__`, `__len__` | Slicing needs care with negative indices |

## Comparison and hashing

- Defining `__eq__` sets `__hash__` to `None` unless you define it. Only hash immutable state.
- `functools.total_ordering` completes `<`, `<=`, `>` from `__eq__` and `__lt__`.
- `NotImplemented` (not `NotImplementedError`) signals "try the reflected operation".

## Descriptors

A descriptor is an object with `__get__`, `__set__` or `__delete__` on the class. Lookup order for `obj.attr` is approximately: data descriptors on the type, the instance `__dict__`, non-data descriptors, then `__getattr__`.

```python
import functools, weakref

class Cached:
    def __init__(self, func):
        self.func = func
        functools.update_wrapper(self, func)
        self.cache = weakref.WeakKeyDictionary()  # per-instance; instances must be weak-referenceable

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        if obj not in self.cache:
            self.cache[obj] = self.func(obj)
        return self.cache[obj]
```

Prefer `property`, `classmethod`, `staticmethod` or `functools.cached_property`; write a descriptor only when the behaviour must be reusable across attributes.

## `__slots__`, `__getattr__` and `__getattribute__`

- `__slots__` removes the instance `__dict__`, reducing memory, but blocks arbitrary attributes and interacts with multiple inheritance.
- `__getattr__` runs only when normal lookup fails; `__getattribute__` runs for every access and is easy to break.

## Class creation

`__init_subclass__` and `__set_name__` handle most registration needs without a metaclass. Reach for a metaclass only when you must alter class creation itself.
