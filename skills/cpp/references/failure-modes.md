# Failure modes

Load this when a C++ failure crosses concerns or resists a first fix.

## Diagnostic order

1. **Reproduce from clean.** Delete the build directory, reconfigure with the recorded toolchain, and rebuild. Stale objects and stale caches cause more "compiler bugs" than compilers do.
2. **Record the exact command and version.** A failure is not reproducible without the compiler, flags, standard and target.
3. **Reduce.** Use a small TU, a minimal test, or `-E`/`-fdump-*` output to isolate.
4. **Separate compile-time from link-time from run-time.** Each has different owners.
5. **Decide whether it is UB.** If debug and release differ, assume UB until a sanitizer or a proof says otherwise.

## Failure table

| Failure | Detection | Recovery |
|---|---|---|
| Standard mismatch | A feature-test macro or header is missing under the declared `-std` | Set the standard on the target, not one file; check compiler support; provide a fallback |
| Duplicate symbol | Linker reports multiple definition | Find the header-defined non-inline entity; make it `inline` or move it to one TU |
| ODR violation | No diagnostic; wrong behaviour, inconsistent `sizeof`, or two functions with one name | Compare definitions across TUs; prefer anonymous namespaces or `static` for TU-local helpers; check `nm -C` |
| ABI mismatch | Crash or garbage at a library boundary with no compile error | Keep C++ types behind `extern "C"`; align standard library, debug level and `_GLIBCXX_USE_CXX11_ABI`; version the interface |
| Release-only crash | Debug passes, `-O2`/`-O3` fails | Run ASan/UBSan on the failing test; inspect aliasing, lifetime, signed overflow, uninitialized reads |
| Exception across a C boundary | `terminate` or corrupted unwinding | Catch at the boundary; return an error code; never let an exception cross `extern "C"` |
| Mixed runtimes on Windows | Heap corruption, `std::string` mismatch | Use one `/MD` or `/MT` setting for the whole graph; do not pass CRT-owned objects across DLLs |
| Missing sanitizer coverage | Sanitizer passes but the bug remains | Check that the code is instrumented and that the sanitizer is compatible with the library; name the gap |
| Slow or memory-heavy compile | One TU dominates | Measure with `-ftime-report` or build timing; split templates, use explicit instantiation or modules |
| Non-reproducible artifact | Two clean builds differ | Compare hashes and file lists; remove timestamps, absolute paths and unordered inputs |
| Test passes for the wrong reason | Assertion never runs, or fixture hides the bug | Confirm the test fails on the old code, then passes on the new |

## Sanitizer compatibility

- **ASan** with **TSan** in one binary is not supported; run separate configurations.
- **ASan** and **UBSan** can be combined; **MSan** needs an instrumented standard library and all dependencies.
- Sanitizers change layout and timing; a race that disappears under ASan is still a race.
- LeakSanitizer is part of ASan on Linux by default; on other platforms check the flag.

## Reporting a blocker

State: what was attempted (exact command), what happened, what is missing (compiler, library, target, permission), what was verified, and what remains unverified. Never present an unrun build, test, sanitizer or benchmark as passed.
