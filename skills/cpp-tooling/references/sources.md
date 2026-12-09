# Sources

Opened 2026-12-08. Tool versions change frequently; re-check before relying on a number or a default.

## Build systems

| Source | Version seen | URL |
|---|---|---|
| CMake documentation | CMake 4.5.1 (2026-11-19) | https://cmake.org/documentation/ |
| CMake download page | 4.5.1 is the latest release on the check date | https://cmake.org/download |
| Bazel release model | Bazel 9.3.3 (2026-11-19), active LTS; Bazel 10 rolling | https://bazel.build/release |
| Bazel documentation | `cc_library`, `cc_test`, bzlmod | https://bazel.build/docs |
| Meson documentation | Meson 1.12.1 (2026-09-22) | https://mesonbuild.com/ |

## Compilers and analysis

| Source | Version seen | URL |
|---|---|---|
| GCC releases | GCC 16.2 (2026-08-07), GCC 15.3 (2026-06-12) | https://www.gnu.org/software/gcc/releases.html |
| GCC instrumentation options | Sanitizer flags | https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html |
| GCC warning options | `-Wall`, `-Wextra`, `-Wconversion` | https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html |
| Clang documentation | Sanitizers, clang-tidy, static analyzer | https://clang.llvm.org/docs/ |
| LLVM releases | LLVM/Clang 23.1.7 (2026-12-01) | https://www.llvm.org/ |
| MSVC conformance | VS 2026 / MSVC 14.52 | https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance |

## Formatting and packaging

| Source | Covers | URL |
|---|---|---|
| clang-format | Style options and version differences | https://clang.llvm.org/docs/ClangFormat.html |
| clang-tidy | Checks and configuration | https://clang.llvm.org/extra/clang-tidy/ |
| CPack | Packaging generators | https://cmake.org/cmake/help/latest/module/CPack.html |
| reproducible-builds.org | Sources of non-determinism and practices | https://reproducible-builds.org/docs/ |
| diffoscope | Explaining artifact differences | https://diffoscope.org/ |

## Caveats

- Distribution packages lag upstream; always check the installed `cmake --version`, `bazel --version` and `meson --version`.
- Compiler flag spellings and availability differ between GCC, Clang and MSVC; verify with the installed compiler.
- Sanitizer support varies by compiler, version and target; MSan in particular needs an instrumented standard library.
- CMake policy behaviour depends on `cmake_minimum_required`; read the policy for the installed version.
- Bazel 9 versus 10, bzlmod versus `WORKSPACE`, and CMake presets schemas differ across versions.
