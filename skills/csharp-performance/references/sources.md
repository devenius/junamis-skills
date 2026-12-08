# Sources

All pages were opened on **2026-12-08**. Versions and defaults are as stated by the page at that date.

| Topic | Source | Version / fact at check date | Caveat |
|---|---|---|---|
| GC configuration | https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector | Workstation is the standalone default; server GC opt-in; background GC default; DATAS default from .NET 9; LOH threshold 85,000 bytes | Hosted apps may set a different default |
| Workstation vs server GC | https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/workstation-server-gc | Server GC: one heap and thread per core, high throughput; workstation: user thread | Guidance predates some runtime changes |
| Span/Memory guidelines | https://learn.microsoft.com/en-us/dotnet/standard/memory-and-spans/memory-t-usage-guidelines | `Span<T>` stack-only; `Memory<T>` heap-storable; owner/consumer/lease rules | Rule numbers are the page's own |
| `ArrayPool<T>` | https://learn.microsoft.com/en-us/dotnet/api/system.buffers.arraypool-1 | Rent/Return reuse arrays to reduce GC pressure; thread-safe | Returning twice or using after return is undefined |
| `ValueTask<TResult>` | https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.valuetask-1 | Await once; no double `AsTask`; `Task` is the default choice | Larger than a `Task` reference |
| BenchmarkDotNet | https://benchmarkdotnet.org/ | Harness for .NET benchmarks; supports `[MemoryDiagnoser]`, jobs, baselines | Supported runtimes are listed by the project |
| Native AOT | https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ | Faster startup, smaller memory; trimming implied | Not every library is AOT-compatible |
| .NET releases | https://learn.microsoft.com/en-us/dotnet/core/releases-and-support | .NET 11 (STS) and .NET 10 (LTS) supported to November 2028 | Runtime installed may differ |

## Version anchors

- .NET 11 (STS) and .NET 10 (LTS) are the supported releases at the check date.
- GC defaults depend on the host and deployment (standalone, ASP.NET Core, container), so the effective mode must be read from configuration or a trace.
- BenchmarkDotNet has its own release cadence; record the package version with any result.

## Not verified

- Any performance number for a specific workload: only a run in the target environment can produce it.
- The GC mode of any specific deployment: read the runtime configuration.
