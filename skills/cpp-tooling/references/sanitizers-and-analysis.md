# Sanitizers and static analysis

Load this when wiring dynamic checks or static analysis into a target or CI.

## Sanitizer matrix

| Sanitizer | Finds | Flag (GCC/Clang) | MSVC |
|---|---|---|---|
| AddressSanitizer (ASan) | Use-after-free, overflow, double free, leaks (with LSan) | `-fsanitize=address` | `/fsanitize=address` |
| UndefinedBehaviorSanitizer (UBSan) | Signed overflow, bad shift, misalignment, null, vptr, bounds (some) | `-fsanitize=undefined` | partial |
| MemorySanitizer (MSan) | Uninitialized reads | `-fsanitize=memory` (Clang) | - |
| ThreadSanitizer (TSan) | Data races, some deadlocks | `-fsanitize=thread` | - |
| LeakSanitizer (LSan) | Leaks | included in ASan on Linux; `-fsanitize=leak` | ASan |
| Hardware-assisted ASan | Faster address checks | `-fsanitize=hwaddress` | - |

Compatibility:

- ASan + UBSan: supported together.
- ASan + TSan: not supported; separate builds.
- MSan: requires every linked object, including the standard library, to be instrumented.
- Sanitizers need the compiler to drive the link so the runtime is included.

## Recommended flags

```bash
# Address + undefined
-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g
# Threads (separate build)
-fsanitize=thread -g
# Extra runtime options
ASAN_OPTIONS=detect_leaks=1:abort_on_error=1:strict_string_checks=1
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1
```

- Keep optimization at `-O1`/`-O2` with `-g`; `-O0` can hide optimizer-visible bugs.
- Add suppressions only with a linked issue and a comment, never to make CI green.
- Run the sanitizer build in CI on the tests and any fuzzing.

## CMake wiring

```cmake
option(ENABLE_SANITIZERS "Build with ASan+UBSan" OFF)
if(ENABLE_SANITIZERS)
  add_compile_options(-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g)
  add_link_options(-fsanitize=address,undefined)
endif()
```

A separate option for TSan is better than a mode switch hidden in one variable. Do not apply sanitizer flags to dependencies you did not build.

## Static analysis

| Tool | Strength | Typical use |
|---|---|---|
| clang-tidy | Semantic checks, modernize, bugprone, performance | Per-TU with `compile_commands.json` |
| Clang Static Analyzer (`scan-build`) | Path-sensitive interprocedural | Whole build, slower |
| cppcheck | Independent, low false positives | CI and legacy code |
| MSVC `/analyze` | Windows-specific | Windows CI |
| compiler warnings | Cheap, always on | Every build |
| include-what-you-use | Include hygiene | Periodic |
| PVS-Studio, Coverity | Commercial deep analysis | If available |

```bash
clang-tidy -p build src/core.cpp --checks='bugprone-*,performance-*,modernize-*,-modernize-use-trailing-return-type'
cppcheck --enable=warning,performance,portability --std=c++20 --inline-suppr src/
scan-build cmake --build build
```

Rules:

- Configure with `CMAKE_EXPORT_COMPILE_COMMANDS=ON`.
- Start with a small, high-value check set; expand as the baseline becomes clean.
- Suppress with a justification and a ticket, in code (`// NOLINT(reason)`) or a config file.
- Analysis is not a substitute for tests or sanitizers; each finds different classes.

## Fuzzing

- libFuzzer: `-fsanitize=fuzzer,address` with a harness that accepts bytes.
- AFL++ and honggfuzz are alternatives.
- Fuzz parsers and untrusted input; keep a corpus and reproduce crashes.
- Fuzzing finds inputs; it does not prove absence.

## Interpreting results

1. Reproduce with symbols and the full report.
2. Fix the cause, not the report.
3. Add a regression test.
4. Re-run the sanitizer and the analysis.
5. Record what was and was not covered.

## Pitfalls

- Sanitizer reports from uninstrumented dependencies are misleading.
- ASan slows execution and changes layout; races may disappear.
- `-fsanitize=undefined` does not catch every UB (e.g. some lifetime and aliasing cases).
- Static analysis false positives grow with aggressive check sets; triage, do not blanket-disable.
- A clean run on one platform says nothing about another.
