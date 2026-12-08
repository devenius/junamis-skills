# Compiler and linker flags

Load this when choosing, centralizing or debugging flags.

## Standards

| Flag | Meaning |
|---|---|
| `-std=c++17` / `-std=c++20` / `-std=c++23` | GCC/Clang language level |
| `-std=c++26` (GCC), `-std=c++2c` or `-std=c++26` (Clang) | In-progress C++26 |
| `-std=gnu++XX` | Adds GNU extensions |
| `/std:c++20`, `/std:c++23`, `/std:c++latest` | MSVC |
| `-m32`/`-m64`, `--target=...`, sysroot | Target |

Set the standard per target (CMake `target_compile_features(... cxx_std_20)`), not per file. Prefer the minimum standard the project supports.

## Warnings

```bash
-Wall -Wextra -Wpedantic -Wconversion -Wshadow -Wnon-virtual-dtor -Wold-style-cast
-Wcast-align -Wunused -Woverloaded-virtual -Wdouble-promotion -Wformat=2
# Clang: prefer a curated set over -Weverything
# MSVC
/W4 /permissive- /w14640
```

- `-Wall` is a small subset; enable `-Wextra`.
- `-Werror` for first-party targets only; third-party warnings are not yours.
- Fix or triage new warnings; do not mass-suppress.
- `-Wconversion` is noisy on legacy code; adopt per target.

## Optimization

| Flag | Use |
|---|---|
| `-O0` | Debug, fastest compile, worst runtime |
| `-O1` | Balanced debug |
| `-O2` | Normal release |
| `-O3` | Aggressive inlining/vectorization; measure |
| `-Os` / `-Oz` | Size |
| `-g` | Debug info (combine with `-O2` for profiles) |
| `-g3` | Macros in debug info |
| `-DNDEBUG` | Removes `assert`; know what you disable |
| `-fno-omit-frame-pointer` | Accurate stacks for profilers |
| `-flto` / `/GL` | Link-time optimization |
| `-fprofile-use` / `/USEPROFILE` (PGO) | Profile-guided optimization |

Never compare performance across different optimization levels.

## Hardening and security

| Flag | Effect |
|---|---|
| `-fstack-protector-strong` / `/GS` | Stack canaries |
| `-D_FORTIFY_SOURCE=3` | Checked libc wrappers (needs optimization) |
| `-fstack-clash-protection` | Stack clash guard |
| `-fcf-protection` | Control-flow (CET) on supported hardware |
| `-Wl,-z,relro,-z,now` | Full RELRO in ELF |
| `-Wl,-z,noexecstack` | Non-executable stack |
| `-fPIE -pie` / `/DYNAMICBASE` | Position-independent executable |
| `-D_GLIBCXX_ASSERTIONS` | libstdc++ bounds checks |
| `-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_EXTENSIVE` | libc++ hardening |
| `-D_ITERATOR_DEBUG_LEVEL=2` (MSVC debug) | Iterator checks |

Hardening costs vary; measure if it matters. Do not disable it for a modest gain without a security review.

## Linking

- Order matters on GNU ld: libraries after the objects that use them. CMake handles this via targets.
- `--as-needed` reduces dependencies.
- `-Wl,--no-undefined` catches missing symbols in shared libraries.
- `-Wl,-rpath,'$ORIGIN'` for relocatable installs.
- `-static`/`-static-libstdc++` changes licence and runtime behaviour; know the trade-off.
- `-shared` versus `-fPIC` (required for shared libraries on most platforms).
- Windows: `/MD` (dynamic CRT) versus `/MT` (static) must be consistent across the whole graph.

## ABI-affecting flags

- Standard library choice (`-stdlib=libc++`).
- `_GLIBCXX_USE_CXX11_ABI`.
- Debug iterator level.
- `-fno-exceptions`, `-fno-rtti`.
- `-D_GLIBCXX_DEBUG` (changes container layout).
- Struct packing and visibility.

Any of these must match across a binary boundary or the program is unsupported.

## Sanitizer flags

See `sanitizers-and-analysis.md`.

## Diagnosing flags

```bash
g++ -std=c++20 -E -dM - < /dev/null | sort      # preprocessor macros
g++ -Q --help=optimizers                        # enabled optimizations
clang++ -### -c file.cpp                        # exact cc1 command
cmake --build build --verbose
bazel aquery //:target
```

## Anti-patterns

- `-march=native` in a distributed binary.
- Mixing `-O0` and `-O2` objects across a boundary.
- `-Werror` applied to dependencies.
- Disabling warnings instead of fixing or documenting them.
- Flags passed only to the compiler but not the linker (sanitizers need both).
