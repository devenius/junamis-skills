---
name: python-language
description: "Use when Python code behaves unexpectedly because of the language itself: protocol or dunder methods, comprehensions and generators, context managers and cleanup, decorators, exception chaining, pattern matching, dataclasses, descriptors, or syntax that depends on the interpreter version. Diagnoses the semantics in one thread and leaves asyncio, threads and packaging to their own skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: python
  category: languages
  kind: capability
---

# Python language

## Purpose and activation

Use this skill to explain, review or change the semantics of single-threaded Python: why an object behaves a certain way in `for`, `with`, `async with`, unpacking or attribute access; why a generator is exhausted; why an exception lost its cause; why a dataclass compares oddly; why a decorator changed a signature.

The outcome is a minimal, explainable change backed by a regression test, with version-gated syntax confirmed against the installed interpreter. Concurrency (`asyncio`, threads, processes) and packaging are out of scope here.

Activate when:

- a dunder method, protocol or operator behaves differently than the caller expects;
- a comprehension, generator or iterator is lazy in the wrong place or exhausted too early;
- a context manager does not clean up, or cleanup runs in the wrong order;
- a decorator drops metadata, changes the signature, or breaks typing;
- exception handling swallows, rewraps or loses context;
- `match` does not bind what was expected, or a dataclass has surprising equality, hashing or defaults;
- a descriptor, `__getattr__` or metaclass interferes with attribute access;
- code uses syntax whose availability depends on the Python version.

## When not to use

- **Event loop, tasks, cancellation, timeouts, threads, processes, GIL:** use `python-concurrency`.
- **`pyproject.toml`, environments, lockfiles, build backends, distribution:** use `python-packaging`.
- **Broad interpreter, environment or toolchain selection:** start with `python`.
- **Test strategy or fixture design beyond one regression test:** use `testing` or `testing-unit`.
- **Framework request handling, ORM sessions or templates:** use `django`, `fastapi` or `flask` (planned).
- **A general refactor or review process:** use `software-engineering` or `software-engineering-code-review`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `python -VV`, `sys.version_info`, `requires-python`, `.python-version`. Syntax gates depend on the exact minor version. |
| Typing | Checker and configuration, `from __future__ import annotations`, `py.typed`, strictness. |
| Style | Formatter and linter (ruff, black, flake8), existing idioms, test framework. |
| Runtime | Whether the code targets CPython only or also PyPy, and whether a free-threaded build is in scope. |
| Tests | The command that runs the suite and the smallest existing test that covers the area. |
| Acceptance | The observable language guarantee: a failing assertion, a preserved traceback, a cleanup that runs, a type error the checker should catch. |

Do not assume the newest interpreter is installed. `requires-python` declares a range; confirm the running version before recommending any syntax newer than the lower bound.

## Workflow

1. **Reproduce with the smallest example.** A few lines that show the surprising behaviour, run on the project's interpreter.
2. **Name the mechanism.** Which protocol, lookup rule, scope rule or lifecycle is responsible? "It's a bug in Python" is not a mechanism.
3. **Check the version gate.** Confirm the construct exists in the running version and in the project's lower bound.
4. **Fix the semantics, not the symptom.** Add the missing dunder, close the context manager, preserve the exception cause, or replace the descriptor with a plain property when that is clearer.
5. **Keep the change local.** Do not rename unrelated symbols or reformat the file.
6. **Add a regression test.** It must fail before the change and pass after.
7. **Report.** State the mechanism, the version facts, the change, the test evidence, and anything unverified.

### Mechanism selection

| Symptom | Mechanism to check | Typical fix |
|---|---|---|
| `for`/unpacking behaves oddly | `__iter__`, `__next__`, `__getitem__`, `__len__` | Implement or fix the protocol; return a fresh iterator |
| `with` does not clean up | `__enter__`/`__exit__`, `contextlib.contextmanager`, `ExitStack` | Correct the exit path; re-raise instead of returning `True` blindly |
| Decorator changes signature | `functools.wraps`, closures, descriptors | Preserve metadata; use `ParamSpec` for typing |
| Exception lost | `raise` vs `raise X`, `from`, `__context__` | Re-raise with `from`, catch narrowly |
| `match` does not bind | Capture patterns, guards, class patterns | Use a wildcard or class pattern deliberately |
| Dataclass behaves oddly | Field order, mutable defaults, `eq`/`frozen`/`slots` | Use `field(default_factory=...)`, choose `frozen`/`slots` deliberately |
| Attribute access surprising | `__getattr__` vs `__getattribute__`, descriptors, `__slots__` | Prefer `__getattr__`; order descriptor lookup |
| Generator exhausted | One-shot iterator, shared generator | Rebuild per use or return a list when reuse is required |

### Decision points

- **Fix the protocol or special-case the caller?** Fix the protocol when more than one caller would benefit; otherwise keep the special case local and documented.
- **`property` or descriptor?** Use `property` for one attribute; write a descriptor only when the same behaviour must be reused across several attributes or classes.
- **Dataclass or plain class?** Use a dataclass when the value is mostly data with generated equality/repr; use a plain class when invariants and behaviour dominate.
- **Generator or list?** Return a generator for streaming and large inputs; return a list when the caller may iterate more than once.
- **`except` or validation?** Catch an exception for genuinely exceptional conditions; validate at the boundary for expected bad input.

If the evidence actually points to concurrency or packaging, hand off to that skill rather than forcing a language explanation.

## Correctness, security and operations

- **Protocols over inheritance.** Implement `__iter__`, `__len__`, `__contains__`, `__enter__`/`__exit__` and the comparison dunders explicitly. Prefer `collections.abc` registration or structural typing over deep class hierarchies.
- **Generators are one-shot.** Document reuse, or return an iterable container. Beware generators closed at garbage collection.
- **Context managers must not swallow exceptions.** `__exit__` returns `True` only when it truly handled the error; otherwise return `False`/`None` so the exception propagates.
- **Preserve exception context.** `raise NewError(...) from exc` sets `__cause__`. Inside an `except` block a bare `raise` re-raises; `raise Other` keeps `__context__` implicitly.
- **Avoid mutable default arguments.** Use `None` plus an internal default, or `dataclasses.field(default_factory=...)`.
- **`match` is structural, not a type check.** Class patterns call `__match_args__`; a bare name captures.
- **Descriptors are powerful and subtle.** Prefer `property`, `functools.cached_property` or `classmethod` before writing a descriptor.
- **Never `eval`/`exec` untrusted input.** Treat `pickle`, `yaml.load` without `SafeLoader`, and `marshal` as unsafe for untrusted data.
- **Version-gate syntax.** `match` (3.10), `except*` (3.11), PEP 695 type parameters and `type` (3.12), t-strings (3.14) cannot be imported on older interpreters; a syntax error happens at compile time.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Generator reused after exhaustion | Second loop yields nothing | Return a list or rebuild the generator |
| Exception cause lost | Traceback lacks "The above exception was the direct cause" | Add `from exc` |
| Mutable default shared | Two instances share state | Use `default_factory` or `None` sentinel |
| `__eq__` without `__hash__` | Object becomes unhashable | Set `__hash__` deliberately or make it `frozen` |
| Dataclass field order error | `TypeError` at class creation | Give defaults after non-defaults, or use `kw_only` |
| Descriptor recursion | `RecursionError` in `__get__` | Access the instance dict or use `object.__getattribute__` |
| `except Exception` hides `CancelledError` | Async task will not cancel | Do not catch `BaseException`; re-raise cancellation |
| Syntax error on older CI | Newer construct than the lower bound | Guard or use the older form; test the lower bound |
| Unverified claim | No test or traceback | Reproduce and report `unverified` |

When the interpreter or a dependency needed to reproduce the behaviour is unavailable, stop and report the blocker with the exact command attempted. Never claim a test or type check passed when it was not run.

## Verification and completion criteria

```bash
python -VV
python -c "import sys; print(sys.version_info)"
python -m pytest path/to/test_regression.py -q
python -m mypy path/to/module.py      # or pyright/ty
python -m ruff check path/to/module.py
```

Complete when:

- the mechanism is named and the version facts are recorded;
- the minimal reproduction is now a regression test that fails before and passes after;
- the change is local and does not alter unrelated behaviour;
- the type checker and linter pass on the touched files, or their failures are reported;
- syntax used is valid on the project's lower bound, or the bound is deliberately raised with review;
- remaining risk is listed and no unrun check is claimed as passed.

## Related first-party skills

- `python` — family entry for interpreter, environment and routing.
- `python-concurrency` — when the symptom involves tasks, threads or cancellation.
- `python-packaging` — when the symptom depends on what was installed.
- `testing`, `testing-unit` — broader test design once the regression is captured.
- `software-engineering`, `software-engineering-code-review` — review and refactoring discipline.

## External recommendations

None. The Python language reference and standard-library documentation are the authority. No external skill is required, bundled or silently applied.

## Sources

- Python language reference, version 3.15.2. Accessed 2026-12-08. https://docs.python.org/3/reference/
- Python data model. Accessed 2026-12-08. https://docs.python.org/3/reference/datamodel.html
- What's new in Python 3.15 and 3.14. Accessed 2026-12-08. https://docs.python.org/3/whatsnew/3.15.html and https://docs.python.org/3/whatsnew/3.14.html
- Status of Python versions. Accessed 2026-12-08. https://devguide.python.org/versions/
- `contextlib`, `dataclasses`, `typing` and `functools` module documentation. Accessed 2026-12-08. https://docs.python.org/3/library/

## Reference map

| File | Load when |
|---|---|
| [Data model and protocols](references/data-model.md) | Implementing dunders, descriptors, protocols or iteration |
| [Typing and dataclasses](references/typing-and-dataclasses.md) | Choosing annotations, generics, `Protocol`, `TypedDict` or dataclass options |
| [Control flow and resources](references/control-flow.md) | Comprehensions, generators, context managers, decorators and pattern matching |
| [Exceptions](references/exceptions.md) | Chaining, `ExceptionGroup`, retries and cleanup |
| [Sources](references/sources.md) | Checking which version or page supports a claim |
