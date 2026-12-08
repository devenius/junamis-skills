# Sources

Opened 2026-12-08. Tool and compiler versions change; re-check before relying on a number.

## Standard and language reference

| Source | What it establishes | URL |
|---|---|---|
| ISO/IEC 14882:2024 (C++23) | Latest published C++ standard | https://www.iso.org/standard/83626.html |
| ISO/IEC DIS 14882 (C++26) | C++26 still under development | https://www.iso.org/standard/91179.html |
| cppreference | Atomics, memory model, containers, optimization-related library facilities | https://en.cppreference.com/ |

## Compilers and optimization

| Source | Version seen | URL |
|---|---|---|
| GCC optimization options | `-O` levels, LTO, PGO, `-march`, `-mtune`, vectorization flags | https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html |
| GCC releases | GCC 16.2 (2026-08-07), GCC 15.3 (2026-06-12) | https://www.gnu.org/software/gcc/releases.html |
| Clang documentation | Optimization, PGO, sanitizers, `-Rpass` remarks | https://clang.llvm.org/docs/ |
| LLVM releases | LLVM/Clang 23.1.7 (2026-12-01) | https://www.llvm.org/ |
| MSVC conformance | VS 2026 / MSVC 14.52 | https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance |

## Profiling and benchmarking tools

| Source | Covers | URL |
|---|---|---|
| Linux perf | `perf record`, `perf stat`, counters, call graphs | https://perf.wiki.kernel.org/ |
| Google Benchmark | Microbenchmark harness and statistics | https://github.com/google/benchmark/blob/main/docs/user_guide.md |
| Valgrind | callgrind, massif, cachegrind | https://valgrind.org/docs/manual/manual.html |
| heaptrack | Heap profiling | https://github.com/KDE/heaptrack |
| Intel VTune | Sampling, counters, locks, memory | https://www.intel.com/content/www/us/en/developer/tools/oneapi/vtune-profiler.html |

## Caveats

- Hardware-counter names and availability are CPU- and kernel-specific. List them with `perf list`.
- Absolute timings in this skill are order-of-magnitude guidance, not measurements of your machine.
- Sanitizers and profilers change timing and layout; keep correctness and performance builds separate.
- The C++26 draft is not a published standard; features named as C++26 may change.
