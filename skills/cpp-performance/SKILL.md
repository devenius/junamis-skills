---
name: cpp-performance
description: "Use when C or C++ code is correct but too slow, uses too much memory, or has a concurrency bottleneck: profiling a hot path, interpreting cache and branch behaviour, choosing algorithms or data layout, designing a trustworthy benchmark, or reasoning about atomics, contention and ABI costs. Establishes a measured baseline before changing anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cpp
  category: languages
  kind: capability
---

# C++ performance

## Purpose and activation

Turn "feels slow" into a measured, attributable problem, make the smallest change that addresses the dominant cost, and prove the effect with a benchmark that a reviewer can rerun. Performance work is an experiment: hypothesis, measurement, change, re-measurement, and an honest statement of noise and scope.

Activate when:

- a profile names a hot function, allocation site or lock;
- memory use, binary size or startup time is the problem;
- a data structure or layout choice is being considered (AoS versus SoA, hash map versus sorted vector, arena versus node allocation);
- a benchmark must be designed, reviewed or trusted;
- a multithreaded path has contention, false sharing or poor scaling;
- ABI, inlining, LTO or PGO choices affect runtime cost;
- a regression needs a before/after comparison.

## When not to use

- **A memory-safety or undefined-behaviour bug:** use `cpp-memory` first. Optimizing code with UB is meaningless.
- **Build time, flags, link structure or CMake/Bazel/Meson configuration:** use `cpp-tooling` (though compile-time and runtime trade-offs may need both).
- **General profiling method or capacity planning across languages:** use `performance-profiling`, `performance-optimization`, `performance-capacity`.
- **General concurrency design, lock ordering or deadlock reasoning:** use `software-engineering-concurrency`.
- **A broad C++ routing decision:** use `cpp`.
- **Load or stress test strategy:** use `testing-load`.
- **A live latency incident:** stabilise with `reliability-*` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Standard and compiler | `-std=`, compiler version, optimization level, target triple, ISA flags (`-march`, `-mtune`, `/arch`). |
| Build type | Debug versus `RelWithDebInfo` versus release; assertions, `-DNDEBUG`, LTO, PGO, sanitizers (which distort timing). |
| Baseline workload | The exact command, input data and environment that reproduce the problem; CPU model, core count, RAM. |
| Measurement tools | `perf`, VTune, Instruments, `gprof`, `valgrind --tool=callgrind`, heaptrack, `hyperfine`, Google Benchmark, `nanobench`, the project's own harness. |
| Existing numbers | Previous benchmarks, CI budgets, regression thresholds, and whether they are trustworthy. |
| Hot path | The profile with symbols, inclusive and exclusive time, call counts. |
| Memory behaviour | Allocation counts, peak RSS, cache-miss counters, TLB misses, page faults. |
| Concurrency | Thread count, synchronization primitives, atomic orderings, scaling curve. |
| Acceptance | The target: a latency percentile, throughput, memory ceiling or a statistically significant improvement. |

At authoring time (2026-12-08) C++23 (ISO/IEC 14882:2024) is the latest published standard; C++26 is not yet published. Tool availability and hardware counters depend on kernel, compiler and CPU, so record what is actually available.

## Workflow

1. **Define the metric and the workload.** Latency (median, p95, p99), throughput, memory, or energy. Use a representative input, not a microbenchmark of the wrong thing.
2. **Measure a baseline.** Repeat enough times to see the noise. Save the raw data and the exact command.
3. **Profile, do not guess.** Sampling profile for where time goes; callgrind or instrumentation for counts; heap profile for allocation; lock profile for contention.
4. **Find the dominant cost.** Amdahl's law: improving a 5% path by 50% yields 2.5%. Rank by attributable cost.
5. **Form a hypothesis and predict the effect.** "This vector reallocates per element; reserving should remove N allocations and cut the hot loop by X."
6. **Make one change.** Keep it small and reviewable.
7. **Re-measure with the same harness.** Compare distributions, not single runs. Report effect size and confidence.
8. **Keep or revert.** If the change is within noise, say so and revert.
9. **Guard against regression.** Add a benchmark or budget to CI where feasible, and document the environment.
10. **Report.** Baseline, method, change, result, noise, and what was not measured.

### Where time usually goes

| Layer | Typical cause | First check |
|---|---|---|
| Algorithm | Wrong complexity for the input size | Operation counts, scaling with N |
| Data layout | Cache misses, pointer chasing | perf cache-misses, SoA experiment |
| Allocation | Per-element `new`, copies | Allocation profile, `reserve`, arena |
| Copies | Pass-by-value, missing move/elision | Copy counts, `-Wpessimizing-move` |
| Virtual/dispatch | Megamorphic call sites | Inlining reports, devirtualization |
| Synchronization | Lock contention, false sharing | Lock profile, TSan, padding |
| I/O | Syscalls, buffering | `strace -c`, buffered I/O |
| Branching | Unpredictable branches | perf branch-misses, branchless rewrite |
| Compiler | Missing inlining, poor codegen | Assembly, `-Rpass`, LTO/PGO |

### Benchmarking discipline

- **Warm up** and measure steady state, or deliberately measure cold start.
- **Repeat** and report median and spread, not the best run.
- **Control the environment:** CPU governor, frequency scaling, other load, NUMA, ASLR effects on layout.
- **Use volatile/clobber barriers** to stop the optimizer deleting the work; Google Benchmark and `nanobench` do this.
- **Measure the real workload** where possible; microbenchmarks can invert the result because of cache and branch prediction.
- **Beware dead-code elimination, constant folding and over-specialization.**
- **Beware aligned allocators and warm caches** that flatter microbenchmarks.
- **Use statistical judgment:** overlapping confidence intervals mean "no demonstrated difference", not "faster".
- **Report the machine and flags.** A number without a context is not reproducible.

## Correctness, security and operations

- **Correctness first.** A faster wrong answer is a regression. Keep the test suite green during optimization.
- **Do not introduce UB to win speed.** Faster code that relies on signed overflow or strict-aliasing violations will break under a new compiler.
- **Preserve semantics at the edges.** Empty input, one element, huge input, overflow, and exceptions.
- **Watch the library boundaries.** A change that speeds a microbenchmark but breaks ABI or inlines into a shared library boundary may not help real consumers.
- **Memory is a performance resource.** Peak RSS and fragmentation matter for containers and servers; measure them.
- **Concurrency changes need a correctness argument.** Use TSan and stress tests; a faster lock-free path with a subtle race is not an improvement.
- **Keep optimization flags consistent.** Comparing `-O0` against `-O2` measures the flag, not the code.
- **Sanitizers distort timing.** Do not benchmark under ASan/TSan; use them for correctness in separate builds.
- **PGO and LTO need representative training data.** A profile trained on the wrong workload can pessimize the real one.

Version-dependent advice: `std::hardware_destructive_interference_size` and `hardware_constructive_interference_size` (C++17), `std::atomic_ref` (C++20), `std::execution` (C++26, in progress), `std::mdspan` (C++23), and `[[likely]]`/`[[unlikely]]` (C++20) depend on the compiler and library. Check support before using them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Optimizing the wrong thing | Profile disagrees with the change's effect | Re-profile; rank by attributable cost |
| Benchmark optimizes away | Near-zero timing | Add a sink/barrier; inspect assembly |
| Noise mistaken for gain | Overlapping distributions | More repetitions, pin CPU, report statistics |
| Microbenchmark not representative | Big speedup that does not appear in the app | Measure the real workload |
| Cache-flattered microbenchmark | Small working set fits L1 | Use realistic data sizes |
| Measurement under sanitizer | Distorted absolute numbers | Benchmark a release-like build separately |
| False sharing | Scaling gets worse with threads | Pad hot fields, align, verify with perf |
| Contention hidden by low thread count | Poor scaling at production load | Profile at realistic concurrency |
| Over-vectorization or ISA-specific code | Works on one CPU, illegal instruction on another | Runtime dispatch or a portable baseline |
| LTO/PGO regressions | Slower or larger after enabling | Retrain on representative data; compare |
| `-march=native` in a distributed binary | Illegal instructions on older CPUs | Use a portable baseline plus dispatch |
| Premature abstraction | Template/lambda layers with no measured benefit | Simplify and measure |

When a profiler, hardware counter or representative workload is unavailable, say so and report the limitation instead of extrapolating.

## Verification and completion criteria

```bash
# record the environment
g++ --version
lscpu
# profile a release build with symbols
cmake -S . -B build-rel -DCMAKE_BUILD_TYPE=RelWithDebInfo
cmake --build build-rel --parallel
perf record -g ./build-rel/app --workload
perf report
# compare two variants with a real benchmark harness
./build-rel/bench --benchmark_repetitions=10 --benchmark_report_aggregates_only=true
```

Complete when:

- the metric, workload, machine and flags are recorded;
- a baseline exists with raw data and a stated noise level;
- the profile attributes the cost to a named path, not a guess;
- the change is minimal, and the re-measured result is reported with its uncertainty;
- correctness tests still pass and no UB was introduced (sanitizer build separate from timing);
- memory, scaling and ABI effects are considered when relevant;
- a regression guard or a documented reason for its absence exists;
- what was not measured is stated, and no unrun benchmark is reported as passed.

## Related first-party skills

- `cpp` - family entry for a broad request that is not yet isolated to performance.
- `cpp-memory` - fix lifetime and UB defects before optimizing; allocator choice crosses both.
- `cpp-tooling` - compiler flags, LTO/PGO, build types, and benchmark targets.
- `performance-profiling`, `performance-optimization`, `performance-budgets` - tool-agnostic method and budget policy.
- `software-engineering-concurrency` - lock ordering, shared-state design and deadlock reasoning.
- `testing-load`, `testing-regression` - load scenarios and performance regression tests.
- `observability-metrics` - production latency and saturation signals.

## External recommendations

None. `catalog/external-skills.yaml` has no verified C or C++ entry as of 2026-12-08. The C++ standard, cppreference, compiler optimization manuals and profiler documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- ISO/IEC 14882:2024 (C++23), latest published standard. Accessed 2026-12-08. https://www.iso.org/standard/83626.html
- cppreference: optimization, atomics, memory model, containers. Accessed 2026-12-08. https://en.cppreference.com/
- GCC optimization options. Accessed 2026-12-08. https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html
- Clang optimization and profile-guided optimization documentation. Accessed 2026-12-08. https://clang.llvm.org/docs/
- `perf` manual pages (Linux perf_events). Accessed 2026-12-08. https://perf.wiki.kernel.org/
- Google Benchmark user guide. Accessed 2026-12-08. https://github.com/google/benchmark/blob/main/docs/user_guide.md
- GCC releases: 16.2 (2026-08-07); LLVM 23.1.7 (2026-12-01). Accessed 2026-12-08. https://www.gnu.org/software/gcc/releases.html and https://www.llvm.org/

## Reference map

| File | Load when |
|---|---|
| [Profiling](references/profiling.md) | Choosing a profiler, interpreting a profile, or separating sampling from instrumentation evidence |
| [Cache and data layout](references/cache-and-data-layout.md) | A hot loop is memory-bound, or AoS/SoA, false sharing or alignment is under consideration |
| [Algorithms and benchmarking](references/algorithms-and-benchmarking.md) | Choosing an algorithm or container, or designing and judging a benchmark |
| [Concurrency and ABI](references/concurrency-and-abi.md) | Contention, scaling, atomics, inlining, LTO/PGO or ABI costs are involved |
| [Sources](references/sources.md) | Checking which page or version supports a claim, or recording discovery evidence |
