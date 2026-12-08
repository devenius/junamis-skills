# Profiling

Load this when you need evidence about where time, memory or contention goes.

## Choose the method

| Question | Method | Tools |
|---|---|---|
| Where is CPU time spent? | Sampling profile | `perf record`, VTune, Instruments, `gprof` |
| How many times is each function called? | Instrumentation | callgrind, `-finstrument-functions`, Tracy |
| Which functions are inclusive? | Call graph | `perf report --call-graph`, VTune |
| Where do allocations come from? | Heap profile | heaptrack, massif, `perf` with tracepoints, sanitizer stats |
| Why is it stalling? | Hardware counters | `perf stat`, VTune |
| Which lock is contended? | Lock profile | `perf lock`, VTune, TSan |
| Is it I/O or compute? | Off-CPU / syscall time | `strace -c`, off-CPU flame graphs, `perf sched` |
| Kernel vs user? | Split profile | `perf` with kernel symbols |

## Sampling with perf

```bash
perf stat -e cycles,instructions,cache-misses,branch-misses ./app --workload
perf record -F 999 -g -- ./app --workload
perf report --stdio --sort=dso,symbol
# flame graph
perf script | stackcollapse-perf.pl | flamegraph.pl > out.svg
```

- Use a release build with frame pointers or DWARF (`-g`, `-fno-omit-frame-pointer`).
- `-F 999` avoids lockstep with timers.
- Record the kernel, CPU and workload; counters need `perf_event_paranoid` permission.
- Skid: the sampled instruction may be attributed to the next one; use `--call-graph dwarf` or LBR where available.

## Interpreting a profile

1. **Inclusive versus exclusive.** Inclusive time includes children; exclusive is the function's own work. Optimize the leaf with high exclusive time, or a child whose inclusive share dominates.
2. **Flat profile first, then call graph.** A long list of small functions can be a single hot loop inlined into many.
3. **Look at counts, not only percentages.** A function at 30% with one call is different from one at 30% with a million calls.
4. **Separate CPU time from wall time.** Waiting on a lock or I/O does not appear in a CPU profile; use off-CPU analysis.
5. **Confirm with a targeted measurement** before rewriting.

## Hardware counters

- `cache-misses`, `cache-references`: memory behaviour.
- `branch-misses`: unpredictable control flow.
- `instructions`, `cycles`: IPC; low IPC with high cache misses suggests memory-bound code.
- `stalled-cycles-frontend`/`backend`: pipeline stalls.
- Counters are model-specific; list events with `perf list`.

## Microbenchmarks versus profilers

- Profilers show the real distribution but may not resolve tiny functions.
- Microbenchmarks isolate a hypothesis but can mislead (see `algorithms-and-benchmarking.md`).
- Use the profiler to find candidates and the benchmark to validate the change.

## Memory profiling

- **heaptrack**: allocation count, peak, and retained stacks.
- **massif** (valgrind): heap over time, slower but precise.
- **ASan/LSan**: leaks and corruption, not timing.
- **`/usr/bin/time -v`**: peak RSS and page faults for a quick check.

## Reporting

State the tool and version, the command, the workload, the build flags, the machine, and what the profile did and did not capture. Never turn a profile into a benchmark claim without a re-measurement.
