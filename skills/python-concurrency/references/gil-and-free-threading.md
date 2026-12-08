# GIL and free-threading

## What the GIL does

The global interpreter lock ensures that only one thread executes Python bytecode in a CPython process at a time. Consequences:

- Threads help I/O-bound work because the GIL is released during blocking I/O.
- Threads do not give parallel CPU execution for pure-Python work.
- The GIL does not make compound operations atomic. `counter += 1` is read-modify-write and can interleave between bytecodes.
- C extensions may release the GIL around native work; that is why NumPy-style code can scale with threads.

## Free-threaded builds

- Introduced experimentally in 3.13 (PEP 703), officially supported from 3.14 (PEP 779), with the `abi3t` stable ABI in 3.15.
- Identify the build with `python -VV`, `sysconfig.get_config_var("Py_GIL_DISABLED")` and `sys._is_gil_enabled()`.
- The GIL can be re-enabled at run time with `PYTHON_GIL=1` or `-X gil`, and may be re-enabled automatically when importing an extension that is not free-threading-safe.
- Executables often carry a `t` suffix (`python3.14t`).

## Correctness rules

- Protect shared mutable state with `threading.Lock`, `Queue` or immutable data, regardless of build.
- Do not rely on the GIL for atomicity in code that may run on a free-threaded build.
- Built-in containers are internally locked for individual operations, but a sequence of operations is not atomic. Use your own lock for invariants spanning several operations.
- Third-party packages may not be ready. Check their free-threading support rather than assuming it.

## Performance expectations

- GIL build: CPU-bound threads do not scale; use processes.
- Free-threaded build: CPU-bound threads can scale, but there is a single-thread performance cost and contention overhead. Measure before claiming a speedup.
- I/O-bound work benefits from threads or asyncio on both builds.
