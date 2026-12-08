---
name: performance-profiling
description: "Find where CPU, memory, allocation or I/O time goes inside a process using sampling and instrumentation profiles, flame graphs, heap snapshots and traces, then interpret them without overclaiming. Use when a task asks what is hot, why memory grows, where a request blocks, or how to read a profile before optimizing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: performance
  category: testing-quality
  kind: capability
---

# Performance profiling

## Purpose and activation

Outcome: a defensible attribution of cost to code paths, resources or waits, with the profile type, workload, overhead and limits stated.

Activate for:

- "Here is a CPU profile. What is actually hot?"
- "Memory keeps growing in this worker; is it a leak or just a high-water mark?"
- "Requests block for seconds but CPU is idle. Where is the time going?"
- "Which allocations dominate this endpoint?"
- "How do I read this flame graph / pprof / async-profiler output?"
- "Set up profiling for this service before we optimize it."

Do not activate to implement the fix (`performance-optimization`), to decide capacity (`performance-capacity`), or to define a budget (`performance-budgets`). Profiling answers *where*; it does not by itself prove *why* or *that a change will help*.

## When not to use

- The cause is already known and the task is to change and benchmark it: use `performance-optimization`.
- The question is headroom, concurrency or saturation: use `performance-capacity`.
- The task is to set or gate a threshold: use `performance-budgets`.
- The bottleneck is a query plan, index or pool: use `database-performance`.
- The issue is browser rendering, bundles or hydration: use `frontend-performance`.
- The system is unhealthy right now: stabilise first (`reliability`), profile afterwards with approval.
- The request is a broad "make it faster" with no question: start with `performance`.

## Project discovery

Establish before capturing a profile:

1. **Question.** CPU, memory, allocation, I/O wait, lock contention or end-to-end latency? Each needs a different profile.
2. **Runtime and version.** Language, runtime, framework and profiler version. Read manifests and lockfiles; do not assume.
3. **Workload.** Representative input size, data distribution, concurrency, warmup and duration. A profile of the wrong workload is a precise answer to the wrong question.
4. **Build.** Production build with symbols where possible. Debug builds, sanitizers and unoptimised code change the picture.
5. **Environment.** Machine, CPU, memory, container limits, OS, kernel and whether the process is shared.
6. **Overhead tolerance.** Is this production, staging or a local reproduction? Sampling is usually low overhead but not zero; instrumentation can be expensive.
7. **Existing evidence:** traces, metrics, logs, prior profiles, known incidents.
8. **Acceptance.** What would count as a located cause: a function with a share, a growing retained set, a blocking syscall, a span gap.

Record the exact command, flags, duration and output artifact for reproducibility.

## Workflow

1. **State the question as a measurement.** "Which functions consume the most on-CPU time for this endpoint at 100 rps?" rather than "profile it".
2. **Reproduce first.** Confirm the symptom with a timing or resource measurement before profiling. A profile of a non-reproduced problem is anecdote.
3. **Choose the profile type.**
   - CPU time: sampling CPU profile (on-CPU).
   - Wall time / blocking: off-CPU or wall-clock profile, traces.
   - Memory growth: heap snapshots at intervals, allocation profile.
   - Allocation churn: allocation sampling.
   - I/O: syscall tracing, disk/network metrics, off-CPU.
   - Locks: contention profile / lock events.
4. **Capture a baseline with minimal observer effect.** Prefer sampling, a short window, a production build and an isolated machine. Note the profiler's overhead.
5. **Read the profile in two directions.**
   - Top-down: start at the widest leaf frames (self time) to find hot code.
   - Bottom-up: follow the widest ancestors to find the responsible call path.
   For flame graphs, width is sample count, not time on the x-axis, and the y-axis is stack depth.
6. **Quantify, do not just eyeball.** Record the share of samples for the top frames and the total sample count. A thin frame with a scary name is still thin.
7. **Form a hypothesis and validate it independently.** A profile suggests; a targeted experiment confirms. Add a counter, a microbenchmark or a controlled change and see if the predicted effect appears.
8. **Check the alternative explanations.** Missing symbols, inlined frames, sampling bias, idle threads, GC, kernel time, another process, the profiler itself.
9. **Re-profile after a change** using the same workload and method, and compare like with like.
10. **Report.** Profile type, tool and version, workload, duration, artifact, top costs with shares, confidence, and what the profile cannot show.

### Sampling versus instrumentation

| | Sampling | Instrumentation |
|---|---|---|
| Mechanism | Periodically captures stacks | Hooks every call/event |
| Accuracy | Statistical estimate | Exact counts for instrumented events |
| Overhead | Usually low, configurable | Can be high and can distort |
| Blind spots | Short functions, unwound stacks, inlined code | Only what was instrumented |
| Good for | Production and broad attribution | Exact call counts, targeted traces |

Neither is "correct". State which you used, the sampling rate or instrumentation scope, and how that limits the conclusion.

## Correctness, security and operations

**Correctness**

- A profile is a sample of one workload on one machine. Do not generalise to other inputs, tenants or hardware without evidence.
- Percentages are shares of captured samples, not shares of wall time, unless the profile is wall-clock based. Say which.
- Distinguish self time from total/inclusive time. A wide ancestor is not necessarily expensive itself.
- Missing frames are not absent cost: inlining, JIT, stripped binaries and unwinding failures hide code.
- GC, kernel time and I/O wait may appear outside the application frames. Check them explicitly.
- Profiler overhead perturbs the system. Keep the window short and compare against an unprofiled run.
- For memory, distinguish retained size from shallow size, and a leak from a legitimate high-water mark or cache.

**Security and operations**

- Profiles, heap dumps and traces can contain secrets, tokens and personal data. Collect the minimum, restrict access and delete artifacts on a stated schedule.
- Never expose a profiling or debug endpoint publicly. On Node.js, binding the inspector to a public interface is explicitly insecure.
- Profiling production needs authorization, a bounded duration and an abort plan. Do not attach a debugger that pauses the process without the owner's consent.
- Do not use production data or credentials in a local reproduction.
- Record and restore any runtime setting you change to enable profiling.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong workload | Beautiful profile, no product impact | Reproduce the real path and input size; re-capture |
| Debug build | Everything is slow in unoptimised frames | Build with the production configuration and symbols |
| Missing symbols | Large `[unknown]` or address-only frames | Install symbols, enable frame pointers, use the runtime's symbol mapping |
| Sampling blind spot | A known-expensive short function is absent | Raise the sample rate cautiously or use instrumentation |
| Idle threads counted | Profile looks busy but throughput is fine | Profile only active threads or use wall-clock with state labels |
| On-CPU only | CPU is idle while latency is high | Switch to off-CPU / wall-clock / traces to find blocking |
| Heap snapshot confusion | "Leak" is actually cache or high-water | Compare snapshots over time, use retained size, check GC |
| Observer effect | Profiled run is much slower or different | Reduce overhead, shorten window, compare with unprofiled run |
| One sample as truth | Percentage quoted without sample count | Report sample count and confidence; repeat |
| Causality from presence | Frame is wide, so it is blamed | Validate with a targeted experiment before optimizing |

Report `inconclusive` when the profile cannot separate the candidates. Do not invent a cause to satisfy the request.

## Verification and completion criteria

- The question, workload, profile type, tool version and duration are recorded.
- The raw profile artifact is kept and linked from the report.
- Top costs are given with shares and sample counts, not only names.
- The profile's blind spots and overhead are stated.
- A hypothesis is validated independently before it is called a cause.
- Memory claims distinguish retained versus allocated, leak versus high-water.
- Any secrets or personal data in artifacts are handled under an agreed policy.
- What the profile does not show is listed explicitly.

Complete when another engineer can reproduce the capture from the record and either confirm the attribution or see exactly which alternative remains open.

## Related first-party skills

- `performance` — family entry for framing a broad performance question.
- `performance-optimization` — change and benchmark once a cause is located.
- `performance-capacity` — saturation, queueing and headroom once the limiting resource is known.
- `performance-budgets` — turn a finding into a threshold or regression gate.
- `testing-load` — reproduce concurrency and arrival patterns for a profile.
- `observability` / `observability-tracing` — traces and metrics that complement in-process profiles.
- `database-performance` / `frontend-performance` — when the profile points at queries, indexes, rendering or bundles.
- `reliability` — safe production access, incident constraints and rollback.
- `security` — artifact handling and authorization for production profiling.

Load only what the task needs; relationships are advisory, not transitive.

## External recommendations

None. Use the profiler shipped with the runtime or the project's existing tooling. No profiler is assumed, and a tool's default sampling rate is not a measurement plan.

## Sources

- Node.js, *Performance measurement APIs* (`node:perf_hooks`; v26.14.0 docs; checked 2026-12-08): https://nodejs.org/api/perf_hooks.html
- Node.js, *Command-line API* (`--cpu-prof`, `--heap-prof`, `--prof`; v26.14.0 docs; checked 2026-12-08): https://nodejs.org/api/cli.html
- Chrome DevTools, *Performance panel* (tutorial based on Chrome 129; checked 2026-12-08): https://developer.chrome.com/docs/devtools/performance
- Chrome DevTools, *Memory panel* (checked 2026-12-08; heap snapshot, allocation instrumentation, sampling and detached elements): https://developer.chrome.com/docs/devtools/memory
- Brendan Gregg, *Flame Graphs* (checked 2026-12-08; x-axis is stack population, not time): https://www.brendangregg.com/flamegraphs.html
- Brendan Gregg, *The USE Method* (last updated 2017-08-24; checked 2026-12-08): https://www.brendangregg.com/usemethod.html
- py-spy (README supports CPython 3.3–3.15; checked 2026-12-08): https://github.com/benfred/py-spy
- async-profiler (stable release 4.6; README checked 2026-12-08): https://github.com/async-profiler/async-profiler
- Go, `runtime/pprof` (go1.27.5; checked 2026-12-08): https://pkg.go.dev/runtime/pprof
- Linux `perf(1)` manual page (perf manual dated 2024-06-20; checked 2026-12-08): https://man7.org/linux/man-pages/man1/perf.1.html
- speedscope (checked 2026-12-08; viewer for many profile formats): https://github.com/jlfwong/speedscope

Version-dependent note: profiler flags, output formats and supported runtime versions change. The versions above were observed on 2026-12-08; verify the installed tool. No profile was captured for this skill.

## Reference map

| File | Load when |
|---|---|
| [CPU profiling](references/cpu-profiling.md) | You are capturing or reading a CPU profile, flame graph or on/off-CPU breakdown. |
| [Memory and allocation](references/memory-and-allocation.md) | You are investigating heap growth, leaks, GC pressure or allocation churn. |
| [I/O and traces](references/io-and-traces.md) | CPU is idle but latency is high; you need blocking, syscall, event-loop or span evidence. |
| [Interpreting profiles](references/interpreting-profiles.md) | You have profile output and must avoid overclaiming, separate candidates or validate a cause. |
| [Sources](references/sources.md) | You need the full source table, versions and verification dates. |
