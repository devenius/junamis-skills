# CPU profiling

Load when you are capturing or reading a CPU profile, a flame graph, or an on-CPU versus off-CPU breakdown.

## 1. What a CPU profile measures

A sampling CPU profiler interrupts the process at a fixed rate and records the current stack. The output is a statistical estimate:

```
share(frame) ≈ samples containing frame / total samples
```

It measures **on-CPU** time. If a request spends most of its life waiting on a database, a lock or the network, a CPU profile will be nearly empty and is the wrong tool.

## 2. Capturing

- Use a production build with symbols and frame pointers where the runtime supports them.
- Warm up (JIT, caches, pools) and profile a steady-state window.
- Choose a duration long enough for a useful sample count, short enough to limit overhead and drift.
- Record the sampling rate or interval, the thread set, and whether idle threads are included.
- Save the raw profile, not only a screenshot.

Runtime examples (verify the installed version):

- Node.js: `node --cpu-prof --cpu-prof-dir <dir> app.js`, or `--prof` plus `--prof-process`; the inspector can also record a profile. `perf_hooks` supplies marks and measures for targeted timing.
- Python: `py-spy record -o profile.svg --pid <pid>` (sampling, outside the process; supports CPython 3.3–3.15 per its README).
- JVM: `asprof -d 30 -f flamegraph.html <pid>` with async-profiler (stable 4.6 per its README).
- Go: `go test -cpuprofile cpu.prof -bench .` then `go tool pprof cpu.prof`.
- Native Linux: `perf record -g -- <command>` then `perf report` or a flame-graph conversion.

Exact flags differ by version. Read `--help` rather than trusting memory.

## 3. Reading a flame graph

- **Width** is the number of samples in which the frame appeared, not elapsed time.
- **x-axis** is the stack population, sorted for merging; it is **not** chronological time.
- **y-axis** is stack depth, root at the bottom.
- The **top edge** shows what was on-CPU (leaf frames).
- A wide frame means many samples passed through it; it may be wide because of its children, not its own work.
- Click to zoom, search to highlight, and read the cumulative percentage for a search term.
- Compare two flame graphs (differential) to see what changed, rather than eyeballing two images.

Use the **left-heavy** view when many interleaved calls make the time-ordered view unreadable. Use a **flame chart** (time on the x-axis) when the question is temporal, such as a stall at a particular phase.

## 4. Self versus total time

```
total(frame) = self(frame) + total(children)
```

- Optimize wide **leaf** frames first: that is where samples actually ended.
- A wide ancestor with thin children means the cost is spread across many callees or is in the ancestor itself.
- Recursive frames need care; collapse recursion before ranking.

## 5. Common distortions

- **Inlining:** the compiler merges small functions into callers; the callee may never appear.
- **JIT / interpreted frames:** runtime-generated code needs a symbol map; otherwise frames show as addresses or `[unknown]`.
- **Missing frame pointers:** stack unwinding stops early; install the runtime's unwinding support or build with frame pointers.
- **Kernel time:** system calls may show as kernel frames or as raw addresses. Check `perf` permissions and symbols.
- **Sampling bias:** very short functions may be under-sampled; raise the rate cautiously or use instrumentation.
- **Idle threads:** including sleeping threads can make the profile look busier than the work is.
- **Overhead:** profiling costs CPU and can change scheduling; compare with an unprofiled run.

## 6. On-CPU versus off-CPU

| Symptom | Likely profile |
|---|---|
| CPU saturated, throughput limited | On-CPU |
| CPU idle, latency high | Off-CPU / wall-clock / traces |
| Lock contention | Off-CPU with lock stacks, or a lock profiler |
| I/O wait | Syscall tracing, off-CPU, disk/network metrics |

An off-CPU profile shows where threads were blocked, not what they were running. Combine it with a trace or a lock/IO metric to attribute the wait.

## 7. Checklist before calling a frame the bottleneck

- It has a meaningful share of samples.
- The sample count is large enough to trust the share.
- The workload matches the question.
- Symbols are resolved.
- The cost is self time or a validated child path.
- An independent experiment (counter, microbenchmark, controlled change) points the same way.
- The overhead and the profile's blind spots are stated.
