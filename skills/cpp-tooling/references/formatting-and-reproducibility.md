# Formatting, packaging and reproducibility

Load this when enforcing style, producing installable artifacts, or claiming a build is reproducible.

## Formatting

- `clang-format` with a committed `.clang-format`. Pin the version in CI; formatting changes between versions.
- `clang-format --dry-run --Werror` in CI, or a `git clang-format` pre-commit hook.
- Keep generated code out of formatting.
- `.editorconfig` for whitespace and line endings.

```bash
clang-format --dry-run --Werror $(git ls-files '*.cpp' '*.hpp')
clang-format -i src/core.cpp
```

## Linting

- `clang-tidy` for semantic checks (see `sanitizers-and-analysis.md`).
- `cmake-lint`/`cmake-format` for CMake, `buildifier` for Bazel, `muon`/`meson format` for Meson if the project uses them.
- Markdown and YAML linters only if the repository already has them.

## Packaging in CMake

```cmake
install(TARGETS core
        EXPORT coreTargets
        RUNTIME DESTINATION bin
        LIBRARY DESTINATION lib
        ARCHIVE DESTINATION lib
        INCLUDES DESTINATION include)
install(DIRECTORY include/ DESTINATION include)
install(EXPORT coreTargets NAMESPACE example:: DESTINATION lib/cmake/core)
configure_package_config_file(...)
write_basic_package_version_file(...)
```

- Export targets so downstream `find_package` gets usage requirements, not raw paths.
- Set `SOVERSION`/`VERSION` for shared libraries; an ABI break needs a new SOVERSION.
- Set RPATH deliberately (`$ORIGIN/../lib` for relocatable installs) or rely on the system loader.
- CPack can produce tarballs/packages, but test the installed tree, not only the build tree.

## Reproducibility

Goal: two clean builds from the same source, toolchain and inputs produce identical artifacts.

Common sources of non-determinism:

| Source | Fix |
|---|---|
| `__DATE__`, `__TIME__`, `__TIMESTAMP__` | Remove, or set `SOURCE_DATE_EPOCH` and derive from it |
| Absolute build paths in debug info and `assert` | `-ffile-prefix-map=$PWD=.` (GCC/Clang), `/pathmap` (MSVC) |
| Archive timestamps, uid/gid | Deterministic archiver, `ar --deterministic` or `D` flag |
| Parallel build order affecting output | Sort inputs; avoid writing shared files from multiple jobs |
| Unordered containers iterated at codegen time | Sort before generating |
| Non-pinned dependencies or downloads | Pin versions and hashes; use a local mirror |
| Random seeds, ASLR-derived values | Make seeds explicit |
| File system ordering | Sort directory reads |

```bash
export SOURCE_DATE_EPOCH=$(git log -1 --format=%ct)
cmake -S . -B b1 -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_FLAGS="-ffile-prefix-map=$PWD=."
cmake --build b1
# rebuild in b2 and compare
diffoscope b1/artifact b2/artifact
sha256sum b1/artifact b2/artifact
```

- `diffoscope` explains binary differences.
- Distribution packages set `SOURCE_DATE_EPOCH`; a project should honour it.
- Reproducibility is per artifact and per toolchain; state exactly what was compared.

## Continuous integration

- Pin the image and toolchain.
- Cache dependencies by hash, not by time.
- Run configure, build, test, sanitizer and analysis as separate, named steps.
- Upload the artifact and its hash.
- Fail on a broken build, not on a flaky test retried silently.

## Review checklist

- `.clang-format` committed and version-pinned.
- Install rules tested with `DESTDIR` or a package.
- Exported CMake config works in a consumer project.
- `SOURCE_DATE_EPOCH` honoured.
- Two-build comparison documented when reproducibility is claimed.
- No generated artifacts committed.
