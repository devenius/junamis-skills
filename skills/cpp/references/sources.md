# Sources

Opened 2026-12-08. Versions are what the sources showed on that date; they change. Re-check before relying on any number.

## Standard

| Source | What it establishes | URL |
|---|---|---|
| ISO/IEC 14882:2024 (C++23) | The latest published C++ International Standard | https://www.iso.org/standard/83626.html |
| ISO/IEC DIS 14882 (C++26, edition 8) | C++26 is still under development, not published | https://www.iso.org/standard/91179.html |
| Herb Sutter, Buzios trip report (2026-11-21) | First DIS ballot failed; revised C++26 draft re-shipped for a second ballot | https://herbsutter.com/2026/11/21/c26-is-done-again-trip-report-november-2026-iso-c-standards-meeting-buzios-brazil |

## Compilers and libraries

| Source | Version seen | URL |
|---|---|---|
| GCC releases | GCC 16.2 (2026-08-07), GCC 15.3 (2026-06-12) | https://www.gnu.org/software/gcc/releases.html |
| GCC C++ status | Per-feature C++23/C++26 support; C++26 from GCC 14, experimental | https://gcc.gnu.org/projects/cxx-status.html |
| Clang C++ status | Partial C++23 and C++26; `-std=c++26`/`-std=c++2c` | https://clang.llvm.org/cxx_status.html |
| LLVM releases | LLVM/Clang 23.1.7 (2026-12-01); 22.1.8 (2026-06-16) | https://www.llvm.org/ |
| MSVC conformance | VS 2026 / MSVC 14.52; `/std:c++23`, `/std:c++latest` for C++26 | https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance |
| cppreference | Language and library reference; compiler-support tables | https://en.cppreference.com/ |

## Build tools

| Source | Version seen | URL |
|---|---|---|
| CMake download | CMake 4.5.1 (released 2026-11-19) | https://cmake.org/download |
| Meson | Meson 1.12.1 (2026-09-22) | https://mesonbuild.com/ |
| Bazel release model | Bazel 9.3.3 (2026-11-19), active LTS | https://bazel.build/release |

## Caveats

- The standard a project *requests* (`-std=`) and the one its compiler *implements* differ. Record both.
- Compiler support tables are per feature; a compiler version alone does not prove a feature or its library exists.
- Distributions ship older compilers than the upstream releases listed here. Always inspect the installed toolchain.
- The C++26 draft is not a published standard; code using it is not portable and may change.
