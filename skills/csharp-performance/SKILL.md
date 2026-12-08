---
name: csharp-performance
description: "Use when a C# or .NET program must get faster, allocate less, pause less or scale further: allocation hot spots, garbage-collection modes and tuning, Span and Memory, ArrayPool and buffer reuse, StringBuilder and string handling, struct versus class layout, async state-machine and Task/ValueTask allocation, BenchmarkDotNet methodology, and profiling with counters, traces and dumps. Applies when the question is measured performance rather than build, hosting or language design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: csharp
  category: languages
  kind: capability
---

# C# performance

## Purpose and activation

Turn a vague performance complaint into a measured, reproducible improvement without trading away correctness. This skill owns the allocation and GC model, the span and pooling tools, the type-layout decision, async allocation costs, and the discipline of benchmarking and profiling.

The outcome is a baseline, a diagnosed cause, a minimal change, and a before/after comparison produced by a method another engineer can repeat. A number without a method is not evidence.

Activate for:

- high allocation rate, frequent Gen0 collections, large-object-heap growth or long GC pauses;
- latency or throughput work where the hot path is C# code;
- `Span<T>`, `Memory<T>`, `ArrayPool<T>`, `StringBuilder` or string-interning decisions;
- struct versus class, boxing, copying or layout questions;
- async-heavy code where task and state-machine allocations matter;
- writing or reviewing a BenchmarkDotNet benchmark;
- choosing between `dotnet-counters`, `dotnet-trace`, `dotnet-gcdump`, a dump or a profiler;
- GC mode or container memory configuration after a measurement showed it matters.

## When not to use

- **Language semantics without a measurement:** use `csharp-language`.
- **Build settings, publish mode, DI or configuration:** use `csharp-dotnet`; this skill consumes its runtime settings but does not own them.
- **ASP.NET Core request-pipeline performance:** start here for measurement, pair with `aspnet-core-operations` for framework behaviour.
- **Database query performance:** use `database-performance`; this skill covers the C# side.
- **Concurrency correctness, races or deadlocks:** use `software-engineering-concurrency`; this skill covers cost, not safety.
- **Load and capacity testing:** use `testing-load` for the test design.
- **A Kubernetes or node-level problem:** use `devops-*`; measure the process first to locate the boundary.
- **General code review:** use `software-engineering-code-review`.

## Project discovery

| Area | Evidence |
|---|---|
| Toolchain | `dotnet --info`; runtime version; Release configuration; RID and architecture |
| GC | Workstation or server, background or non-concurrent, DATAS on/off, heap limits, container memory limit |
| Workload | What is measured: endpoint, command, batch job; input size; concurrency; warm or cold |
| Baseline | Reproducible command, result and environment; existing benchmark project or counters |
| Goal | Metric and target: allocations per operation, p99 latency, throughput, startup time, working set |
| Constraints | Latency versus throughput, memory ceiling, AOT/trimming, supported TFM |
| Acceptance | A statistically credible improvement on the stated metric without a correctness regression |

At the 2026-12-08 check, .NET 11 (STS) and .NET 10 (LTS) are the supported releases. GC defaults are environment-dependent: workstation GC is the standalone default, server GC is often chosen by hosts, and DATAS is enabled by default from .NET 9. Read the configuration; do not assume.

## Workflow

1. **Define the metric and the scenario.** "Reduce allocations in the JSON parse path by 50% at 1 KB payloads" is measurable; "make it faster" is not.
2. **Measure the baseline.** Run the real workload in Release with the same inputs, or a benchmark that mirrors it. Record environment, command and result.
3. **Find the cause.** Prefer evidence in this order: a trace or counter showing where time or allocation goes, then a microbenchmark isolating one operation, then a code reading. Do not optimise by intuition alone.
4. **Classify.** Allocation/GC, CPU, lock contention, I/O wait, startup/JIT, or async overhead.
5. **Make one change.** Small, reversible, and justified by the diagnosis.
6. **Re-measure with the same method.** Compare distributions, not a single run. State noise and confidence.
7. **Check correctness and other metrics.** A throughput win that raises p99 latency or breaks a test is not a win.
8. **Report.** Baseline, change, after, method, environment, regressions and what remains unmeasured.

## Diagnosis order

Start with the cheapest evidence that can falsify a hypothesis.

| Observation | First instrument | Then |
|---|---|---|
| CPU saturated | `dotnet-counters` (CPU, thread pool) | `dotnet-trace` sampling, find hot methods |
| Allocation rate high | counters (allocation rate, Gen0) | trace with allocation events; top types |
| Long pauses | counters (GC pause, Gen2, LOH) | trace GC events; heap size and mode |
| Memory growing | counters (working set, heap size) | `dotnet-gcdump`; retained objects and roots |
| Requests waiting | counters (thread pool queue, lock contention) | trace; look for blocking or lock holds |
| Startup slow | trace (JIT, loader) | ReadyToRun or AOT evaluation in `csharp-dotnet` |
| Everything looks fine | The benchmark may not match production | Rebuild the workload around real inputs |

Only after the cause is located should you open the allocation, span or async references. A change made before the diagnosis is a guess with extra steps.

## Correctness, security and operations

- **Optimise the measured path.** A micro-optimisation outside the hot path does not move the metric and adds complexity.
- **Allocation is not automatically the enemy.** Short-lived Gen0 objects are cheap; large-object-heap objects, long-lived caches and excessive promotion are expensive. Measure which.
- **GC modes trade off differently.** Server GC favours throughput with per-core heaps; workstation GC favours a smaller footprint and is better for many small processes. Background GC reduces pauses at some cost. DATAS adapts to application size. Tune only after a measurement, and only the setting the evidence points at.
- **Pooled memory has an owner.** `ArrayPool<T>.Rent` must be returned exactly once in a `finally`; arrays can be larger than requested; clear sensitive data (`clearArray: true` or explicit wipe). Never return twice or use after return.
- **Spans do not own memory.** `Span<T>` is stack-only and cannot cross `await`; respect the buffer's lease. Use `Memory<T>` for async and for storage.
- **Structs are copied.** Large mutable structs, boxing, and defensive copies in `readonly` members can cost more than a class. `readonly struct` and `in` parameters are tools, not defaults.
- **StringBuilder is not always better.** For a few concatenations the compiler is fine; for many, pre-size the builder. For parsing, spans often beat both.
- **Async has a cost.** Async state machines, `Task` allocation, closures, `CancellationToken` registrations and continuations all allocate. `ValueTask` helps only when the operation often completes synchronously; it must be awaited once.
- **Benchmark honesty.** Use a Release build, a proper harness, warm-up, multiple iterations and a memory diagnoser. A Debug build, a single run or a benchmark that is optimised away produces fiction.
- **Production safety.** Profiling on production needs a plan: counters and sampling are low impact; a full dump or a stop-the-world tool can pause or leak memory. Confirm scope and data handling; a dump contains secrets.

Version-dependent notes: `Span<T>`/`Memory<T>` are .NET Core 2.1+; `ValueTask` is C# 7+ but its guidance changed with `IValueTaskSource`; `Lock` (C# 13) changes `lock` code generation; span implicit conversions are C# 14; DATAS default is .NET 9+. Confirm the runtime before relying on any of these.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Optimising without a baseline | No number or method | Measure first; report `unmeasured` rather than inventing one |
| Benchmark in Debug | BenchmarkDotNet warns; timings implausible | Run Release; never disable the check |
| Dead-code elimination | The measured method is never consumed | Consume the result or use the harness's prevention |
| Microbenchmark does not match production | Different input, concurrency or data | Rebuild the benchmark around the real workload |
| Allocation reduced, latency worse | Before/after on both metrics | Keep the change only if the goal metric wins without a regression |
| Pooled buffer leak | Memory grows or data corruption | `try/finally`, exactly one return, no use after return |
| GC tuned blindly | Setting changed without a trace | Revert; measure pause and allocation first |
| Server GC on many small processes | CPU contention | Compare workstation GC for that deployment |
| `ValueTask` misuse | Awaiting twice, `.Result` early | Convert with `AsTask()` or revert to `Task` |
| Struct made everything slower | Copy cost or boxing | Measure size and copies; prefer a class if it is large |
| Dump contains secrets | A full memory dump was shared | Treat dumps as sensitive; restrict access and delete after use |

If the benchmark, profiler or target environment is unavailable, stop and report what could not be measured with the exact command. Never claim a speed-up that was not reproduced.

## Verification and completion criteria

```bash
dotnet run -c Release --project <benchmarks>
dotnet-counters monitor --process-id <pid> --counters System.Runtime
dotnet-trace collect --process-id <pid> --duration 00:00:30
dotnet-gcdump collect --process-id <pid>
```

Use the tools available in the environment; if a global tool is missing, say so rather than substituting a guess.

Complete when:

- the metric, scenario, environment and baseline are recorded;
- the diagnosis is supported by a trace, counter or isolating benchmark;
- the change is minimal and reversible;
- the after measurement uses the same method and shows the effect with its uncertainty;
- correctness tests still pass and no other stated metric regressed;
- remaining uncertainty and the next measurement are listed, and nothing unmeasured is reported as improved.

## Related first-party skills

- `csharp` — family entry for a mixed or not-yet-classified task.
- `csharp-language` — the semantics behind the code being optimised (LINQ, async, spans, records).
- `csharp-dotnet` — TFM, runtime settings, GC configuration and publish mode that the measurements depend on.
- `software-engineering-concurrency` (ready) — correctness of concurrent code before optimising it.
- `aspnet-core-operations` (ready) and `aspnet-core-*` (ready) — framework behaviour around request-path measurements.
- `database`, `database-performance` (ready) — query-side performance; keep the C# and data diagnoses separate.
- `testing-load`, `testing-integration` (ready) — load and integration evidence.
- `devops` and `devops-*` (ready) — deployment and container settings that change the runtime environment.
- `software-engineering-code-review` (ready) — reviewing a performance change for maintainability.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry for .NET performance at the check date. BenchmarkDotNet is a first-party .NET Foundation tool, not an external agent skill; no external skill is installed or copied.

## Sources

- GC configuration settings, including server/workstation, background GC, heap limits and DATAS (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector
- Workstation vs server garbage collection (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/workstation-server-gc
- `Memory<T>` and `Span<T>` usage guidelines (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/standard/memory-and-spans/memory-t-usage-guidelines
- `ArrayPool<T>` (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/api/system.buffers.arraypool-1
- `ValueTask<TResult>` (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.valuetask-1
- BenchmarkDotNet documentation and project site (checked 2026-12-08): https://benchmarkdotnet.org/
- Native AOT overview, for startup and size tradeoffs (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/
- .NET releases and support (checked 2026-12-08): https://learn.microsoft.com/en-us/dotnet/core/releases-and-support

## Reference map

| File | Load when |
|---|---|
| [Allocations and GC](references/allocations-and-gc.md) | Diagnosing allocation volume, GC modes, pauses, LOH growth or container memory limits |
| [Spans and pooling](references/spans-and-pooling.md) | Choosing Span/Memory, reusing buffers with ArrayPool, or handling strings |
| [Async allocation](references/async-allocation.md) | Reducing task, state-machine, closure or cancellation allocations |
| [Benchmarking and profiling](references/benchmarking-and-profiling.md) | Designing a benchmark or choosing a counter, trace, dump or profiler |
| [Sources](references/sources.md) | Checking which page and version supports a claim |
