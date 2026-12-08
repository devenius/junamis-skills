# Sources

Opened 2026-12-08. Versions change; re-check before relying on a number or a default.

## Standard and language reference

| Source | What it establishes | URL |
|---|---|---|
| ISO/IEC 14882:2024 (C++23) | Latest published C++ standard | https://www.iso.org/standard/83626.html |
| ISO/IEC DIS 14882 (C++26) | C++26 still under development | https://www.iso.org/standard/91179.html |
| cppreference | RAII, smart pointers, object lifetime, value categories, undefined behaviour | https://en.cppreference.com/ |

## Sanitizers

| Source | Covers | URL |
|---|---|---|
| Clang documentation | ASan, UBSan, MSan, TSan, LeakSanitizer, flags and options | https://clang.llvm.org/docs/ |
| GCC instrumentation options | `-fsanitize=address`, `undefined`, `thread`, `leak` and their limits | https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html |
| AddressSanitizer wiki | Runtime checks and known limitations | https://github.com/google/sanitizers/wiki/AddressSanitizer |
| ThreadSanitizer | Data-race detection and memory-ordering limits | https://github.com/google/sanitizers/wiki/ThreadSanitizerCppManual |

## Compilers and toolchain

| Source | Version seen | URL |
|---|---|---|
| GCC releases | GCC 16.2 (2026-08-07), GCC 15.3 (2026-06-12) | https://www.gnu.org/software/gcc/releases.html |
| GCC C++ status | Per-feature C++23/C++26 support | https://gcc.gnu.org/projects/cxx-status.html |
| Clang C++ status | Partial C++23/C++26 support | https://clang.llvm.org/cxx_status.html |
| LLVM releases | LLVM/Clang 23.1.7 (2026-12-01) | https://www.llvm.org/ |
| MSVC conformance | VS 2026 / MSVC 14.52 | https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance |

## Caveats

- Sanitizer coverage depends on compiler, version, target and whether dependencies are instrumented. Record all four.
- MSan requires an instrumented standard library and every linked dependency; otherwise reports are unreliable.
- TSan and ASan cannot run in the same binary.
- A clean sanitizer run is evidence, not proof; see `undefined-behavior.md`.
- Library hardening macros differ by standard library (`_GLIBCXX_ASSERTIONS`, `_LIBCPP_HARDENING_MODE`, MSVC `_ITERATOR_DEBUG_LEVEL`) and version.
