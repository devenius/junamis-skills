# YJIT, ZJIT and profiling

## When to load this reference

Load this when deciding whether to enable a JIT, measuring a performance change, or choosing a profiler for CPU, allocation, I/O or GC.

## JIT facts to establish

| Fact | How to check |
|---|---|
| YJIT compiled in | `defined?(RubyVM::YJIT)` |
| YJIT enabled | `RubyVM::YJIT.enabled?`; `--yjit`; `RUBY_YJIT_ENABLE=1` |
| YJIT stats available | `--yjit-stats` (some stats need `--enable-yjit=stats` at build time) |
| YJIT memory limit | `--yjit-mem-size` (Ruby 3.4+, default 128 MiB) |
| YJIT log | `--yjit-log`; `RubyVM::YJIT.log` (Ruby 3.4+) |
| ZJIT available | `--zjit`; built with Rust 1.85+; `RubyVM::ZJIT` |

- YJIT compiles Ruby bytecode to native code at run time. It rewards long-running, hot Ruby code; it cannot speed up time spent in a slow C extension or waiting on I/O.
- ZJIT is experimental in Ruby 4.0 and slower than YJIT. Do not recommend it for production without saying so.
- RJIT was removed in Ruby 4.0.
- Warm-up matters. Measure steady state and state the duration.
- Always benchmark with and without the JIT on the same workload and machine.

```bash
ruby --yjit -e 'p RubyVM::YJIT.enabled?'
ruby --yjit-stats benchmark.rb
```

## Profiling methods

| Question | Method | Tools |
|---|---|---|
| Where is CPU time spent? | Sampling profiler | `stackprof` (CPU/wall), `rbspy` (external, no code change), `perf` for native |
| What allocates? | Allocation profiler | `memory_profiler`, `ObjectSpace.trace_object_allocations` |
| What is retained? | Heap analysis | `ObjectSpace.dump_all`, `memory_profiler` retained mode |
| Which method is slow in a micro-benchmark? | Repeated benchmark | `benchmark`, `benchmark-ips` |
| How much time is GC? | GC stats | `GC.stat[:time]`, `GC::Profiler` |
| Is the JIT helping? | A/B run | `RubyVM::YJIT.runtime_stats` |

## Method

1. Define the metric and the workload (latency percentile, throughput, allocations per request).
2. Warm up; run the real workload, not a toy loop, when possible.
3. Measure the baseline; record machine, Ruby version, JIT and GC state.
4. Profile; form one hypothesis.
5. Change one thing; re-measure with the same method.
6. Report median and spread across repetitions; discard a difference smaller than the noise.
7. Keep the profile or benchmark command with the result.

## Reading profiles

- Self time is time in the method itself; total time includes callees.
- A wide frame with many children means the cost is downstream.
- Sampling profilers miss short bursts; run long enough.
- Allocation counts are more stable than wall time for memory work.
- Flame graphs show shape, not absolute cost; annotate with counts.

## C extensions in the profile

- Time inside a C function may appear as a single frame; symbols help only if the extension was built with debug information.
- If a native call holds the GVL, other threads cannot run; the profile will show a stall, not parallelism.
- A crash inside a `.so` is an ABI mismatch until proven otherwise: rebuild against the running Ruby.

## Verification checklist

- Was the workload identical between runs?
- Was YJIT on or off in each run, and stated?
- Was GC time separated from application time?
- Were outliers and repetitions reported?
- Is the claimed improvement larger than the variance?
- Is anything still `unmeasured`?
