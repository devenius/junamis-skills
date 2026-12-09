# Undefined behaviour

Load this when a sanitizer fired, or when debug and release builds disagree.

## Why UB matters

The optimizer is allowed to assume UB never happens. A program with UB has no required behaviour at all: it may crash, silently compute the wrong result, or appear to work until a compiler upgrade. "It works with GCC 12" is not evidence.

## Categories and tools

| Category | Canonical example | Detect with |
|---|---|---|
| Use-after-free | Dereferencing a pointer after `delete` | ASan, valgrind |
| Out-of-bounds | `a[n]` past the end, bad `memcpy` length | ASan, `_GLIBCXX_ASSERTIONS`, `_LIBCPP_HARDENING_MODE` |
| Use-after-scope / return | Returning a reference to a local | ASan (with scope checks), review |
| Double free | Two `delete`s of one pointer | ASan |
| Signed integer overflow | `INT_MAX + 1` | UBSan |
| Invalid shift | Shift by width or negative | UBSan |
| Division by zero | `x / 0` | UBSan |
| Null dereference | Dereferencing null | UBSan, ASan |
| Misaligned access | Reinterpreting a `char*` as `int*` | UBSan |
| Type confusion / aliasing | Reading a `float` through an `int*` | UBSan, `-fstrict-aliasing` review |
| Object lifetime | Using an object before construction or after destruction | ASan, review |
| Uninitialized read | Reading an uninitialized local | MSan, compiler warnings |
| Data race | Two threads, one writes, no synchronization | TSan |
| VLA/stack overflow | Huge stack allocation, deep recursion | ASan, ulimit |

## Reading a sanitizer report

An ASan report names:

1. the **error type** (`heap-use-after-free`, `heap-buffer-overflow`, `stack-buffer-overflow`, `double-free`, `leak`);
2. the **access** - the stack where the bad read/write happened;
3. the **allocation/free stacks** - where the object was created and released.

Compare the free stack with the access stack. The bug is the path that kept an observer alive after the owner released the object, not necessarily the line ASan points at.

UBSan reports the operation and source location, e.g. `runtime error: signed integer overflow`. It continues by default; use `-fno-sanitize-recover=all` to make it fatal in tests.

## Reproducing

```bash
# Address + UB
cmake -S . -B build-asan -DCMAKE_BUILD_TYPE=Debug \
  -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g"
cmake --build build-asan --parallel
ASAN_OPTIONS=detect_leaks=1:abort_on_error=1 ctest --test-dir build-asan --output-on-failure
```

- Keep `-O1`/`-O2` with `-g` to catch optimizer-visible UB; pure `-O0` can hide it.
- `ASAN_SYMBOLIZER_PATH` or `llvm-symbolizer` improves stacks.
- TSan must be a separate build; it cannot run with ASan.

## Common false leads

- **ASan points at a read, but the bug is a write elsewhere** that corrupted metadata. Use the allocation stack.
- **The crash disappears under the sanitizer.** Timing or layout changed; the race or lifetime bug is still real. Use TSan or a stress loop.
- **A "compiler bug" at `-O2`.** Reduce with `creduce`/`cvise`, check for UB, try another compiler. Real compiler bugs exist but are rarer than UB.
- **MSan noise from uninstrumented libraries.** Everything linked must be instrumented, including the standard library, or MSan reports false positives.

## Preventing UB

- Prefer value types, containers and `std::span` over pointer arithmetic.
- Use `std::bit_cast` (C++20) or `memcpy` for type punning.
- Use unsigned arithmetic when wrapping is intended, and checked arithmetic when not (`std::ckd_add` in C++26, `__builtin_add_overflow`, or a library).
- Enable `-Wall -Wextra` and targeted warnings (`-Wconversion`, `-Wshadow`, `-Wnull-dereference`).
- Enable library hardening in CI, not only locally.
- Run sanitizers on tests, fuzzing and a release-like build.

## What sanitizers cannot prove

A clean ASan/UBSan/TSan run is evidence, not a proof. Data races without a conflicting schedule, uninitialized reads in uninstrumented code, and logical lifetime errors that happen not to touch poisoned memory can all escape. Record which sanitizer ran, on which target, with which dependencies instrumented.
