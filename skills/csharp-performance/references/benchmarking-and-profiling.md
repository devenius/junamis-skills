# Benchmarking and profiling

## Benchmark discipline

A benchmark is an experiment. State the question, the variable and the metric.

Checklist:

- **Release build.** BenchmarkDotNet refuses or warns on Debug builds; do not disable the check.
- **Warm-up.** JIT, tiered compilation and caches make the first iteration unrepresentative. The harness handles it; a hand-rolled stopwatch does not.
- **Multiple iterations and statistics.** Report mean with error, or median when the distribution is skewed. One run is an anecdote.
- **Prevent dead-code elimination.** Consume the result; use the harness's facilities.
- **Isolate one variable.** Same machine, same runtime, same inputs, one code difference.
- **Realistic data.** Input size and shape change the result (small payloads, large payloads, cache-friendly or not).
- **No debugger attached**, no other load, stable power and CPU frequency.
- **`[MemoryDiagnoser]`** for allocation and GC counts, not only time.
- **`[Params]`** for the dimensions that matter.
- **Baseline** (`[Benchmark(Baseline = true)]`) so the ratio is explicit.
- **Runtime jobs** when comparing runtimes or AOT.

```csharp
[MemoryDiagnoser]
public class ParseBenchmarks
{
    private string _payload = "";

    [GlobalSetup]
    public void Setup() => _payload = BuildPayload(1024);

    [Benchmark(Baseline = true)]
    public int Split() => SplitByString(_payload);

    [Benchmark]
    public int Span() => SplitBySpan(_payload);
}
```

Report: harness version, runtime, OS, CPU, configuration, input dimensions, mean and allocation per operation. Do not copy a number from another machine.

## Profiling tools

| Tool | Use | Impact |
|---|---|---|
| `dotnet-counters` | Live metrics: CPU, GC, allocation rate, working set, thread pool, exceptions | Low |
| `dotnet-trace` | Sampling trace for CPU, GC, JIT, exceptions | Low to moderate |
| `dotnet-gcdump` | Heap snapshot of live objects without a full dump | Moderate; briefly pauses |
| `dotnet-dump` | Full memory dump and SOS analysis | High; file is large and sensitive |
| `dotnet-stack` | Managed stack inspection for all threads | Low |
| PerfView / speedscope / IDE profiler | Deep analysis of traces | Offline analysis |

Always collect in the environment that shows the problem, Release build, with the same configuration. A trace from a laptop rarely explains a container.

## Method

1. Reproduce with a defined workload.
2. Collect a counter sample to see which resource is saturated (CPU, GC, allocation, thread pool, I/O).
3. Collect a trace for that resource and find the top consumers.
4. Form one hypothesis.
5. Change one thing and re-measure with the same method.
6. Keep or revert based on the distribution, not the best run.
7. Record the result and the environment in the pull request or report.

## Common traps

- Comparing a microbenchmark with a production endpoint.
- Ignoring GC and measuring only wall time.
- Optimising a path that is not hot.
- Changing inputs between runs.
- Trusting a single outlier or the best of N.
- Measuring in a container with a different CPU quota than production.
- Sharing a dump that contains secrets.

## Honesty

If you could not run the benchmark or profiler, say so and name the missing tool. Never present an estimate as a measurement.
