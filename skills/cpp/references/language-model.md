# Language, translation units and build model

Load this when the standard level, compiler identity, linkage or ABI contract is not yet established.

## Standard in force (checked 2026-12-08)

C++ editions are revisions of one ISO document, ISO/IEC 14882, but each edition is a separate project.

| Edition | ISO name | State |
|---|---|---|
| C++20 | ISO/IEC 14882:2020 | Published |
| C++23 | ISO/IEC 14882:2024 | Published; the latest International Standard |
| C++26 | ISO/IEC DIS 14882 (edition 8) | Technical work completed March 2026; first DIS ballot failed October 2026; revised draft re-shipped November 2026 for a second ballot |

C++23 is the newest standard a project can rely on being published. `-std=c++26` (GCC), `-std=c++2c`/`-std=c++26` (Clang) and `/std:c++latest` (MSVC) select an in-progress feature set that differs by compiler and version. Never describe C++26 as complete or portable.

## Compiler families

| Compiler | Current release seen | Standard selection | Notes |
|---|---|---|---|
| GCC | 16.2 (2026-08-07) | `-std=c++17`, `-std=c++20`, `-std=c++23`, `-std=c++26` | C++26 support is experimental; features arrived from GCC 14. |
| Clang/LLVM | 23.1.7 (2026-12-01) | `-std=c++20`, `-std=c++23`, `-std=c++26` or `-std=c++2c` | C++23 and C++26 are partial; check the feature table. |
| MSVC | 14.52 (Visual Studio 2026 18.12) | `/std:c++20`, `/std:c++23`, `/std:c++latest` | `/std:c++23preview` is a deprecated alias for `/std:c++23` in 14.52. |

The standard library is a second implementation: libstdc++ (GCC), libc++ (Clang), MSVC STL. A language feature can exist while its library counterpart does not. Check both.

## Translation units

- A **translation unit (TU)** is one source file after preprocessing, including every header it textually includes.
- The compiler emits one object file per TU. The linker combines objects and libraries into a program or shared library.
- A **header** is not a TU; including it changes each TU that includes it. Include-what-you-use and forward declarations reduce coupling and rebuild cost.
- The **One Definition Rule (ODR)** allows many declarations but one definition of each entity across the program. Inline functions, templates and class definitions may appear in several TUs only if the tokens are identical.
- **Internal linkage** (`static`, anonymous namespace) limits a name to a TU. **External linkage** exposes it across TUs and to the linker.
- **Modules** (C++20) replace textual inclusion with imported interfaces. Support and build-system integration vary; do not assume they work because the standard lists them.

## Headers, modules and precompiled headers

- Prefer a header that is self-contained: it compiles alone and includes what it uses.
- Include guards or `#pragma once`; the standard guarantees the former, the latter is ubiquitous but not standard.
- Precompiled headers speed rebuilds but can hide a missing include. Test with a clean build.
- Modules require compiler and build support. Check the project rather than converting opportunistically.

## ABI and symbol visibility

The C++ ABI covers name mangling, calling conventions, object layout, vtable layout, exception propagation and standard-library representation.

- **Do not expose C++ types across a binary boundary you do not control.** Use an `extern "C"` seam with opaque handles and explicit error codes.
- `-fvisibility=hidden` plus explicit export macros reduces symbol leakage on ELF/Mach-O; MSVC uses `__declspec(dllexport/dllimport)`.
- Mixing standard libraries (libstdc++ and libc++) across a boundary, or mixing debug and release objects, is unsupported.
- On GNU systems, `_GLIBCXX_USE_CXX11_ABI` changes `std::string`/`std::list` layout. It must match across the boundary.
- Changing an inline function, a class field, a vtable, an enum value or a template instantiation is an ABI change even when the source compiles.

## Build model checklist

1. Identify the generator and build type: CMake with Ninja or Make, Bazel, Meson, or a custom script.
2. Read `compile_commands.json` when available; it is the ground truth for flags per TU.
3. Distinguish **public** (`PUBLIC`/`INTERFACE`) from private target usage requirements.
4. Record the target triple and whether the build is native or cross-compiled.
5. Record the runtime linkage: static or dynamic C++ runtime, and on Windows `/MD` versus `/MT`.
6. Reproduce from a clean build directory before drawing conclusions.
