# Build systems

Load this when creating, restructuring or debugging a C or C++ build.

## The common model

Every build system describes the same three things:

1. **Targets**: libraries, executables, tests, generated files.
2. **Sources and dependencies**: what each target is built from and depends on.
3. **Usage requirements**: include paths, definitions, compile features and link libraries that a target needs, split into what it needs privately and what it exposes to dependents.

The differences are syntax and defaults, not concepts.

## CMake

```cmake
cmake_minimum_required(VERSION 3.28)
project(example LANGUAGES CXX)

add_library(core src/core.cpp)
target_compile_features(core PUBLIC cxx_std_20)
target_include_directories(core PUBLIC include PRIVATE src)
target_link_libraries(core PRIVATE fmt::fmt)

add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE core)

include(CTest)
add_executable(core_test tests/core_test.cpp)
target_link_libraries(core_test PRIVATE core GTest::gtest_main)
add_test(NAME core_test COMMAND core_test)
```

Rules:

- `cmake_minimum_required` sets policy behaviour; a low version silently keeps old defaults.
- Use `target_*` commands. `include_directories`, `add_definitions` and `CMAKE_CXX_FLAGS` leak globally.
- `PUBLIC` propagates to consumers; `PRIVATE` does not; `INTERFACE` is for header-only targets.
- `target_link_libraries` with a namespaced imported target carries its own usage requirements.
- Prefer `find_package(... CONFIG)` and imported targets over `${VAR}` include/link flags.
- Use presets (`CMakePresets.json`) to record configurations instead of ad-hoc `-D`.
- `FetchContent` must pin a tag and hash; unpinned content is not reproducible.
- Install/export with `install(TARGETS ... EXPORT ...)` and `install(EXPORT ...)`.

## Bazel

```starlark
# BUILD
cc_library(
    name = "core",
    srcs = ["core.cpp"],
    hdrs = ["core.h"],
    copts = ["-Wall"],
    deps = ["//third_party/fmt"],
    visibility = ["//visibility:public"],
)

cc_test(
    name = "core_test",
    srcs = ["core_test.cpp"],
    deps = [":core", "@googletest//:gtest_main"],
)
```

Rules:

- Targets are hermetic and declared; undeclared headers fail.
- `MODULE.bazel` (bzlmod) is the modern dependency mechanism; legacy `WORKSPACE` still exists in older trees.
- `.bazelrc` holds configuration; per-platform configs hide differences between local and CI.
- Remote caching and execution amplify reproducibility; a non-deterministic action breaks the cache.
- Toolchains are registered explicitly for cross-compilation.
- `bazel aquery` shows the actual command line.

## Meson

```meson
project('example', 'cpp', default_options: ['cpp_std=c++20'])
core = library('core', 'src/core.cpp', include_directories: include_directories('include'))
executable('app', 'src/main.cpp', link_with: core)
test('core_test', executable('core_test', 'tests/core_test.cpp', link_with: core))
```

Rules:

- Declarative and fast; Ninja is the usual backend.
- `dependency()` with `fallback` for subprojects.
- Options in `meson_options.txt`/`meson.options`; check with `meson configure`.
- `cpp_std` sets the standard; feature checks via `cxx.get_supported_arguments`.

## Choosing a build system

| Situation | Reasonable choice |
|---|---|
| General C++ project, wide ecosystem | CMake |
| Large monorepo, hermetic, remote cache | Bazel |
| Fast, simple, Linux-focused | Meson |
| Embedded or vendor SDK | Whatever the SDK provides; wrap it |

Do not introduce a second build system into a project without a migration reason.

## Debugging a build

1. Clean configure, then build verbosely.
2. Read the first error, not the last.
3. Inspect `compile_commands.json` (CMake `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON`).
4. Check the target graph with `cmake --graphviz`, `bazel query`, or `meson introspect --targets`.
5. Verify the found package version and its imported target.
6. Reproduce in a second configuration (release) before declaring a fix.

## Anti-patterns

- Globs for sources in CMake (`file(GLOB ...)`) - new files are not picked up without reconfigure.
- `link_directories`/`include_directories` global calls.
- Installing into the build tree or committing build output.
- Implicit toolchain from `PATH` in CI.
- Disabling tests to make the build green.
