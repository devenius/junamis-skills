---
name: cpp
description: "Use for broad or mixed C and C++ work: choosing between memory and ownership, performance, and build or tooling concerns, or when a failure crosses translation-unit, ABI or sanitizer boundaries. Family entry point that discovers the standard, compiler, build system and target, applies cross-cutting rules, and routes to cpp-memory, cpp-performance or cpp-tooling without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cpp
  category: languages
  kind: language
---

# C and C++

## Purpose and activation

Build C and C++ programs whose behaviour can be reproduced from the source, the standard in force, the compiler and the build description. C++ has no single runtime and no single definition of "the compiler": a result is only meaningful with the language standard, compiler and version, standard library, target triple and build flags recorded.

This family connects concerns usually learned separately: the translation-unit and linkage model, ownership and object lifetime, measured performance, and the build/tooling path that produces the artifact. The outcome is a scoped decision or change that names those facts, selects the matching capability, and is verified with the project's own commands.

Activate when:

- the task names C or C++ but not a single concern ("review this library", "why does this crash in release only", "modernise this code");
- several concerns interact - a use-after-free that only appears under `-O2`, a link error caused by an ABI mismatch, a template instantiation that explodes compile time;
- a new target, library, module boundary or standard level must be chosen;
- the same symptom could be memory, performance or tooling, and the evidence does not yet separate them;
- a review must separate a language guarantee from a compiler, standard-library or build assumption.

Deactivate once the task resolves to one concern and load that capability directly.

## When not to use

- **Ownership, RAII, smart pointers, value/move semantics, lifetimes, allocators, undefined behaviour or sanitizer findings:** use `cpp-memory`.
- **Profiling, cache behaviour, data layout, algorithm choice, benchmarking or concurrency performance:** use `cpp-performance`.
- **CMake, Bazel or Meson, compiler flags, linking, packaging, formatting, static analysis or reproducible builds:** use `cpp-tooling`.
- **Test strategy, test pyramid or coverage policy:** use `testing` or `testing-unit`; this family only shapes C++-specific test harnesses.
- **CI pipelines, containers, deployment or release mechanics:** use `devops-*`.
- **A general refactor, review or delivery decision that is not C++-specific:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.
- **C-only work:** the same translation-unit and build rules apply, but skip the C++ template, move and ABI material.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Standard | `CMAKE_CXX_STANDARD` / `cxx_std_*`, `-std=`, `/std:`, `.bazelrc` or `compile_commands.json`. Distinguish the standard requested from the one the compiler actually implements. |
| Compiler | `g++ --version`, `clang++ --version`, `cl --version` / `_MSC_VER`, `gcc -dumpmachine`, the target triple, and any cross toolchain file. Record CI and container compilers separately. |
| Standard library | libstdc++, libc++ or MSVC STL and its version; whether `-stdlib=` selects a non-default library. |
| Build system | CMake (`CMakeLists.txt`, presets, `CMakeCache.txt`), Bazel (`MODULE.bazel`, `BUILD`, `.bazelrc`), Meson (`meson.build`, `meson_options.txt`), Make, or a vendored script. Record the generator and build type. |
| Targets and linkage | Executables, shared and static libraries, header-only targets, object libraries, exported symbols, `-fvisibility`, `dlopen`/plugin boundaries, static versus dynamic runtime. |
| Flags | Optimization level, `-g`, LTO, `-fno-exceptions`/`-fno-rtti`, warnings-as-errors, hardening (`-D_GLIBCXX_ASSERTIONS`, `-fstack-protector-strong`, `-D_FORTIFY_SOURCE`), sanitizer flags, `-march`. |
| Dependencies | Package manager (vcpkg, Conan, FetchContent, system), lock or pinned revisions, duplicated library versions, OpenMP or threading libraries. |
| ABI contract | Exposed C++ interfaces across library boundaries, `extern "C"` seams, libstdc++ versus libc++ at a boundary, `_GLIBCXX_USE_CXX11_ABI`, struct layout, exception/RTTI crossing. |
| Platforms | OS and architecture matrix, endianness, 32/64-bit, Windows DLL versus ELF/Mach-O visibility rules. |
| Commands | Exact configure, build, test and sanitizer invocations used in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test, a clean sanitizer run, a reproducible artifact, a stable ABI for a consumer. |

At authoring time (2026-12-08) the latest published C++ standard is C++23, published as ISO/IEC 14882:2024. C++26 completed technical work in March 2026, its first DIS ballot failed in October 2026, and WG21 re-shipped a revised draft in November 2026 for a second ballot; it is not yet an International Standard. The newest compilers seen in the sources are GCC 16.2, Clang/LLVM 23.1.7 and MSVC 14.52. Do not assume any of these is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for a user or operator, and how it will be observed. "The parser must reject a 10 MB input without allocating more than 50 MB or crashing" is an outcome.
2. **Discover the toolchain and build.** Complete the table. Capture a baseline configure, build and test with the project's own commands before editing.
3. **Classify the failure.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load every child because the repository is written in C++.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, memory, performance and build changes separable so each can be verified.
6. **Verify at the real edge.** Build the real target with the real flags in debug and release, run the project's tests, and add a sanitizer only for the code it can actually cover; name what it did not cover.
7. **Report.** State the standard, compiler, standard library and build facts, the failure class, the selected child or fallback, the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Memory/ownership | Leak, double free, dangling reference, `unique_ptr` misuse, UB report from ASan/UBSan, allocator pressure | `cpp-memory` | Correct owner, RAII wrapper, lifetime fix, sanitizer-backed regression test |
| Performance | Hot profile entry, cache misses, poor data layout, algorithmic blow-up, contention, false sharing | `cpp-performance` | Measured baseline, bounded change, benchmark showing the effect or its absence |
| Build/tooling | Missing symbol, ODR violation across targets, ABI mismatch, flag drift, non-reproducible artifact, slow or broken CMake/Bazel/Meson | `cpp-tooling` | Correct target and flags, ABI check, reproducible build evidence |
| Concurrency correctness | Data race, deadlock, missed wakeup, broken memory ordering | `cpp-performance` for tuning; `software-engineering-concurrency` for the general discipline | TSan evidence, synchronisation fix, stress test |
| Test strategy | Coverage shape, fixture design, flaky integration topology | `testing` / `testing-unit` | Delegate; keep the C++ harness thin |
| General engineering | The defect is process, review or refactoring discipline, not C++ | `software-engineering` | Hand off; do not invent a C++-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **The standard is a contract, not a default.** Compilers implement different subsets. Check the feature-test macro (`__cpp_*`) or the compiler's support table before using a library or language feature, and gate it in the build.
- **One definition per entity.** Header-defined non-`inline` functions, globals in headers, and mismatched struct definitions across targets produce ODR violations that link cleanly and misbehave later.
- **Every allocation has one owner.** Prefer RAII and value types at the boundary; raw owning pointers and manual `new`/`delete` are a review flag. See `cpp-memory`.
- **Undefined behaviour is not "works on my machine".** Optimizers exploit UB. A release-only failure is often UB, not a compiler bug; reproduce with sanitizers before blaming the toolchain.
- **The ABI is part of the public interface.** Changing a field order, vtable, inline function, standard library type or `_GLIBCXX_USE_CXX11_ABI` can break consumers without a compile error. Version and document any ABI break.
- **Exceptions, RTTI and threads cross boundaries deliberately.** Mixing `-fno-exceptions` objects with exception-throwing ones, or C and C++ code across an exception boundary, is undefined. Use `extern "C"` seams with explicit error codes.
- **Warnings are cheap tests.** Enable a strong warning set locally; do not turn on `-Werror` for a legacy tree without fixing or triaging the backlog.
- **Sanitizers find classes, not proofs.** ASan/UBSan/TSan each cover different bugs and cannot prove absence. Record what ran and what did not.
- **Reproducible by construction.** Pin compiler and dependencies, avoid `__DATE__`/`__TIME__` and build-path leakage, and compare two clean builds where releases matter.
- **Measure before optimising.** See `cpp-performance`; never report a speed-up that was not measured.

Version-dependent advice: modules, ranges, `consteval`, `std::expected`, `std::print`-family facilities, `std::mdspan`, `std::generator`, contracts, reflection and library hardening all depend on the standard, the compiler and the standard library version. Confirm all three.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Standard not actually enabled | Feature-test macro absent, or a header missing despite `-std=c++23` | Set the standard at the target level, not per file; check the compiler's support table; provide a fallback |
| Header and library disagree | Link error or crash only in a consumer target | Align include directories and target interfaces; rebuild clean; check for duplicate installs |
| ODR violation | Two targets define the same symbol differently; weird runtime behaviour | Move definitions out of headers or make them `inline`; check `nm` for duplicate strong symbols |
| ABI mismatch at a library boundary | Consumer crashes or misbehaves without a compile error | Keep C++ types private behind `extern "C"`; pin the same standard library and ABI flags; version the interface |
| Release-only failure | Debug passes, `-O2` fails | Treat as UB until ruled out; run UBSan/ASan on the test; inspect aliasing and lifetime |
| Mixed debug/release objects | Subtle crashes when linking a debug library into a release binary | Use one configuration for the whole graph, or a documented interface; check `_ITERATOR_DEBUG_LEVEL` on MSVC |
| ICU/thread/locale mismatch | Static and dynamic runtime mixed | Use a consistent runtime setting per binary on Windows; document it |
| Templates explode compile time | Slow build, high memory on one TU | Reduce instantiation, use explicit instantiation or type erasure; measure compile time |
| Non-reproducible artifact | Two clean builds differ | Compare file lists and hashes; remove timestamps, paths and unordered inputs |
| Broad refactor for a narrow defect | Diff touches unrelated modules and cannot be verified | Bound the change; keep behaviour with a characterization test |

When a compiler, standard library, target or dependency is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, sanitizer run or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
g++ --version
clang++ --version
cmake --version
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel
ctest --test-dir build --output-on-failure
# when the project uses Bazel
bazel build //...
bazel test //...
# sanitizer evidence, when in scope
cmake -S . -B build-asan -DCMAKE_BUILD_TYPE=Debug -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -fno-omit-frame-pointer"
```

Complete when:

- the standard, compiler, standard library, build system, target triple and key flags are recorded;
- the failure class is named and the selected child or fallback is justified;
- the project configures, builds and tests with the recorded toolchain, or the failures are reported;
- a memory or UB change has sanitizer evidence, or the gap and its reason are named;
- an ABI-affecting change has a consumer test or an explicit version decision;
- release and debug behaviour are both checked when the change is optimization-sensitive;
- version-gated advice cites the standard and compiler that support it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them. The family entry is advisory, not a transitive dependency.

- `cpp-memory` - RAII, smart pointers, value and move semantics, lifetimes and dangling, allocators, undefined behaviour and sanitizer triage.
- `cpp-performance` - profiling, cache and data layout, algorithm choice, benchmarking discipline, concurrency and ABI effects on performance.
- `cpp-tooling` - CMake/Bazel/Meson, compiler flags, linking, sanitizer and static-analysis setup, formatting, packaging and reproducible builds.
- `testing`, `testing-unit`, `testing-integration` - test strategy, harness design and coverage policy.
- `software-engineering`, `software-engineering-code-review`, `software-engineering-concurrency` - general change, review and shared-state discipline.
- `performance`, `performance-profiling` - tool-agnostic measurement and profiling method.
- `security`, `security-secrets`, `security-supply-chain` - threat modelling, secret handling and dependency policy.
- `devops-*`, `docker`, `kubernetes` - pipeline, image and rollout mechanics.
- `observability-*`, `reliability-*` - production diagnostics and incident response.

Children and adjacent skills are advisory, not transitive dependencies; load only what the task needs.

## External recommendations

None. `catalog/external-skills.yaml` has no verified C or C++ entry as of 2026-12-08. The ISO C++ standard, cppreference, the compiler manuals and the build-system documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- ISO/IEC 14882:2024, C++23, the latest published standard; ISO/IEC DIS 14882 (C++26) under development. Accessed 2026-12-08. https://www.iso.org/standard/83626.html and https://www.iso.org/standard/91179.html
- Herb Sutter, C++26 DIS ballot and November 2026 Buzios trip report. Accessed 2026-12-08. https://herbsutter.com/2026/11/21/c26-is-done-again-trip-report-november-2026-iso-c-standards-meeting-buzios-brazil
- GCC releases: 16.2 (2026-08-07), 15.3 (2026-06-12). Accessed 2026-12-08. https://www.gnu.org/software/gcc/releases.html
- GCC C++ standards support. Accessed 2026-12-08. https://gcc.gnu.org/projects/cxx-status.html
- Clang C++ language status. Accessed 2026-12-08. https://clang.llvm.org/cxx_status.html
- LLVM releases: 23.1.7 (2026-12-01), 22.1.8 (2026-06-16). Accessed 2026-12-08. https://www.llvm.org/
- Microsoft C++ language conformance and MSVC 14.52. Accessed 2026-12-08. https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance

## Reference map

| File | Load when |
|---|---|
| [Language and build model](references/language-model.md) | Establishing the standard, compiler, translation-unit model, linkage or ABI contract before acting |
| [Ownership overview](references/ownership.md) | Triaging a lifetime or ownership symptom, or deciding whether it belongs to `cpp-memory` |
| [Family selection](references/family-selection.md) | Routing a mixed request across `cpp-memory`, `cpp-performance`, `cpp-tooling` and adjacent testing or tooling skills |
| [Failure modes](references/failure-modes.md) | Diagnosing a cross-cutting build, ODR, ABI or release-only failure and deciding how to recover or report a blocker |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
