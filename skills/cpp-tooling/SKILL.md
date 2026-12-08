---
name: cpp-tooling
description: "Use when a C or C++ project's build or analysis path is the problem: CMake, Bazel or Meson structure, compiler and linker flags, missing symbols or ABI mismatches, sanitizer (ASan/UBSan/TSan) wiring, clang-tidy or static analysis, formatting, packaging, or reproducible builds. Discovers the toolchain and build description, then makes the smallest verifiable change."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cpp
  category: languages
  kind: capability
---

# C++ build and tooling

## Purpose and activation

Make the path from source to verified artifact explicit and reproducible: the right targets, the right flags per configuration, sanitizers and analyzers that actually run, and an artifact that can be rebuilt bit-for-bit where that matters. Build problems are usually configuration problems, so read the build description before editing code.

Activate when:

- CMake, Bazel or Meson must be created, restructured or debugged;
- a link fails (missing symbol, duplicate symbol, wrong library, ABI mismatch);
- compiler or linker flags need to be chosen, centralized or made portable;
- sanitizers or static analysis must be added to a target or CI;
- formatting or linting is inconsistent or blocking;
- a release artifact is not reproducible, or packaging/install rules are wrong;
- build time or memory is excessive because of target structure.

## When not to use

- **A runtime memory or UB bug:** use `cpp-memory`; this skill only wires the sanitizer that finds it.
- **Runtime optimization or profiling:** use `cpp-performance`.
- **A broad C++ routing or architecture decision:** use `cpp`.
- **CI/CD pipeline, containers or deployment:** use `devops-*`; this skill owns the build commands they call.
- **Test strategy or coverage policy:** use `testing` or `testing-unit`.
- **Dependency provenance and supply-chain policy:** use `security-supply-chain`; this skill records the pins.
- **A live build outage in production release:** stabilise with `reliability-*` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Build system | `CMakeLists.txt`, `CMakePresets.json`, `CMakeCache.txt`, `MODULE.bazel`, `BUILD`/`BUILD.bazel`, `.bazelrc`, `meson.build`, `meson_options.txt`, Makefiles. |
| Generator | Ninja, Make, MSBuild, Xcode; single- versus multi-config. |
| Toolchain | `cmake --version`, `bazel --version`, `meson --version`, compiler versions, target triple, sysroot, cross file. |
| Standard and flags | Per-target `cxx_std_*`, `-std=`, `/std:`, `CMAKE_CXX_FLAGS*`, `target_compile_options`, `copts`, `add_project_arguments`. |
| Build type | Debug/Release/RelWithDebInfo/MinSizeRel; `CMAKE_BUILD_TYPE`, `--config`, Bazel `-c`, Meson `--buildtype`. |
| Targets | Libraries (static/shared/interface), executables, object libraries, tests, install/export rules. |
| Dependencies | `find_package`, FetchContent, `deps`/`MODULE.bazel`, subprojects, vcpkg/Conan, pinned versions. |
| Analysis | Sanitizer flags, clang-tidy, cppcheck, MSVC `/analyze`, coverage, `clang-format`. |
| Packaging | CPack, install rules, RPATH, pkg-config files, SOVERSION, export sets. |
| Reproducibility | Source date epoch, `-ffile-prefix-map`, ar/deterministic archives, pinned compiler and dependencies. |
| Commands | Exact configure/build/test commands from CI; the current result on a clean tree. |
| Acceptance | The observable guarantee: clean configure, correct target, sanitizer target runs, two builds match. |

At authoring time (2026-12-08) the newest tools seen are CMake 4.5.1, Meson 1.12.1 and Bazel 9.3.3 (active LTS). Do not assume these are installed; record the project's own versions.

## Workflow

1. **Restate the build outcome.** "The test target links and runs under ASan on Linux" or "two clean release builds produce identical binaries".
2. **Read the build description.** Identify the target graph, flags per configuration, and where the failure occurs (configure, compile, link, test, install).
3. **Reproduce from clean.** Remove the build directory or `bazel clean` equivalent, then reconfigure. Stale caches hide causes.
4. **Capture the exact failing command.** Use `--verbose`/`-v`, `compile_commands.json`, `bazel aquery`, or `meson compile --verbose`.
5. **Classify:** configure error, compile error, link error, runtime/test failure, packaging error, or reproducibility failure. Use the table below.
6. **Make the smallest structural change.** Prefer target-level usage requirements (`target_compile_features`, `target_include_directories(... PRIVATE/PUBLIC)`) over global flags.
7. **Verify in every configuration that matters.** Debug and release, all targets, sanitizer builds, install tree.
8. **Record versions and commands.** A build fix that depends on an unrecorded toolchain is not reproducible.
9. **Report.** State the target, the before/after command, the evidence, and what was not built.

### Failure classification

| Symptom | Likely owner | First check |
|---|---|---|
| `undefined reference` / unresolved external | Link dependency or ABI | Is the library linked to the right target? Is the symbol exported? Mangled name matches? |
| Duplicate symbol | ODR or a header-defined entity | `nm -C` on objects; move definitions |
| Header not found | Include path or target usage requirement | `target_include_directories`, exported targets, install tree |
| Wrong standard or flag | Per-file override or global flag | `compile_commands.json`, generator expressions |
| Sanitizer link error | Runtime library missing or incompatible | Compiler drives the link; same flags for all TUs |
| ABI mismatch | Different standard library, debug level or `_GLIBCXX_USE_CXX11_ABI` | Consistent toolchain for the whole graph |
| Test not found | Registration or working directory | `ctest -N`, `add_test`, `WORKING_DIRECTORY` |
| Non-reproducible artifact | Timestamps, paths, unordered inputs | Compare two clean builds; `--verbose` archive |
| Slow build | Over-wide dependencies, templates | Target graph, `-ftime-report`, parallelism |

## Correctness, security and operations

- **Targets, not globals.** Use target-scoped usage requirements. Global `CMAKE_CXX_FLAGS` leaks to every dependency and hides intent.
- **PUBLIC versus PRIVATE matters.** PUBLIC propagates to consumers; PRIVATE does not. Leaking an include path or definition through PUBLIC is an accidental API change.
- **Pin the toolchain.** Compiler version, standard library and dependencies must be reproducible; record them.
- **Warnings by target.** Enable a strong warning set for first-party targets; do not force `-Werror` on third-party code.
- **Sanitizer builds are separate.** Keep ASan/UBSan/TSan in dedicated configurations, not mixed into release.
- **Treat dependencies as supply chain.** Pin versions and hashes, keep the lock or module diff visible, and review additions.
- **Install/export rules are API.** Wrong RPATH, missing headers or a wrong SOVERSION break downstream users.
- **Reproducibility is a feature.** Set `SOURCE_DATE_EPOCH`, use `-ffile-prefix-map`, deterministic archives, and avoid timestamps in generated code.
- **Do not commit generated build directories**, caches or toolchain binaries.

Version-dependent advice: CMake minimum-version policies and NEW behaviours, `cmake-presets` schema, `target_compile_features` available per standard, Bazel `MODULE.bazel` versus legacy `WORKSPACE`, Meson feature options, and sanitizer support across compiler versions all depend on the installed tool. Confirm the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Global flags leak | A dependency builds with `-Werror` or a wrong standard | Move to target-scoped options; inspect `compile_commands.json` |
| Stale CMake cache | Flags change does not take effect | Delete the build directory or reconfigure from scratch |
| Wrong generator or config | Build type ignored (multi-config) | Pass `--config`; check the preset |
| Sanitizer partially linked | Some TUs instrumented, the runtime not | Apply flags to all targets and let the compiler link |
| ASan and TSan mixed | Configure or runtime error | Separate build directories |
| ABI mismatch between packages | Link succeeds, runtime corrupts | Same compiler/STL/ABI for every dependency; prefer building dependencies with the same toolchain |
| FetchContent re-downloads | Non-deterministic and slow | Pin `GIT_TAG`/URL hash; use a local cache or registry |
| `find_package` picks the wrong library | Unexpected version or ABI | Set `CMAKE_PREFIX_PATH`, use config-mode packages, inspect the found target |
| RPATH wrong after install | Installed binary cannot find its libraries | Set `INSTALL_RPATH`/`BUILD_RPATH` deliberately or use `$ORIGIN` |
| Non-reproducible archive | `ar` timestamps/uids | Use a deterministic archiver or `ar --format=...`, set `SOURCE_DATE_EPOCH` |
| Over-broad rebuilds | Header dependency pulls in everything | Interface libraries, forward declarations, PCH where measured |
| Bazel divergence | Works locally, fails in CI | Check `.bazelrc`, platform constraints, and toolchain registration |

When a toolchain, generator or dependency is unavailable, stop and report the blocker with the exact command attempted.

## Verification and completion criteria

```bash
cmake --version
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel
ctest --test-dir build --output-on-failure
cmake --build build --target install -- DESTDIR=/tmp/stage
# bazel projects
bazel version
bazel build //...
bazel test //...
# meson projects
meson setup builddir && meson compile -C builddir && meson test -C builddir
```

Complete when:

- the build system, generator, toolchain, standard and configurations are recorded;
- a clean configure, build and test succeeds (or the failure is reported with the exact command);
- flags are target-scoped and do not leak to dependencies;
- the sanitizer or analysis target runs and its result is recorded;
- install/export rules produce a usable tree when packaging is in scope;
- two clean builds match when reproducibility is claimed, or the difference is explained;
- the dependency pins are visible;
- no unrun build or test is reported as passed.

## Related first-party skills

- `cpp` - family entry when the problem is not yet isolated to the build.
- `cpp-memory` - the defect a sanitizer finds; this skill wires the sanitizer.
- `cpp-performance` - runtime cost of flags, LTO/PGO and ABI choices.
- `testing`, `testing-unit`, `testing-integration` - test harness and coverage decisions.
- `devops-ci-cd`, `devops-deployment`, `docker` - the pipeline and environment that run these commands.
- `security-supply-chain` - dependency provenance, pinning and audit policy.
- `software-engineering-dependency-management` - upgrade and lockfile policy.
- `reliability-rollback` - when a build failure is blocking a release.

## External recommendations

None. `catalog/external-skills.yaml` has no verified C or C++ entry as of 2026-12-08. CMake, Bazel, Meson, the compiler manuals and sanitizer documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- CMake documentation and download: CMake 4.5.1 (2026-11-19). Accessed 2026-12-08. https://cmake.org/documentation/ and https://cmake.org/download
- Bazel release model and documentation: Bazel 9.3.3 (2026-11-19), active LTS. Accessed 2026-12-08. https://bazel.build/release
- Meson documentation: Meson 1.12.1 (2026-09-22). Accessed 2026-12-08. https://mesonbuild.com/
- GCC releases: 16.2 (2026-08-07), 15.3 (2026-06-12). Accessed 2026-12-08. https://www.gnu.org/software/gcc/releases.html
- Clang documentation: sanitizers, clang-tidy, static analyzer. Accessed 2026-12-08. https://clang.llvm.org/docs/
- LLVM releases: 23.1.7 (2026-12-01). Accessed 2026-12-08. https://www.llvm.org/
- MSVC conformance: VS 2026 / MSVC 14.52. Accessed 2026-12-08. https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance

## Reference map

| File | Load when |
|---|---|
| [Build systems](references/build-systems.md) | Structuring or debugging CMake, Bazel or Meson targets, dependencies and install rules |
| [Compiler and linker flags](references/compiler-flags.md) | Choosing standards, warnings, optimization, hardening, linking or ABI flags |
| [Sanitizers and static analysis](references/sanitizers-and-analysis.md) | Wiring ASan/UBSan/TSan, clang-tidy, cppcheck or MSVC analysis into targets and CI |
| [Formatting and reproducibility](references/formatting-and-reproducibility.md) | Enforcing format/lint, packaging, or making builds bit-for-bit reproducible |
| [Sources](references/sources.md) | Checking which page or version supports a claim, or recording discovery evidence |
