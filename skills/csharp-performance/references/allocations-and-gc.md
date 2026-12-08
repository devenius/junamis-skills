# Allocations and GC

## The managed heap in practice

The GC is generational: Gen0 for short-lived objects, Gen1 for survivors, Gen2 for long-lived ones. Large objects (85,000 bytes by default) go to the Large Object Heap (LOH); pinned objects go to the Pinned Object Heap (POH). Gen0 collections are cheap and frequent; Gen2 and LOH collections are expensive and can compact.

An allocation is cheap only if it dies young. The expensive objects are the ones that survive, get promoted, fragment the LOH, or are pinned.

## What allocates in C#

- boxing a value type (interface dispatch, `object`, `string.Format` with structs);
- closures capturing locals in lambdas;
- `params` arrays at call sites;
- string concatenation and substring;
- LINQ operators allocating iterators and delegates;
- iterators (`yield return`) and async state machines;
- `Task` per async operation that completes asynchronously;
- exceptions (rare in normal flow, expensive when thrown);
- arrays and buffers;
- `CancellationToken.Register` closures.

## GC modes

| Setting | Effect | When it helps |
|---|---|---|
| Workstation (default standalone) | Collection on the user thread, one heap | Client apps, many small processes, low memory |
| Server (`ServerGarbageCollection=true`) | One heap and thread per core, high throughput | Large single-purpose servers |
| Background/concurrent (default) | Full collections run concurrently | Latency-sensitive apps |
| Non-concurrent | Shorter total time, longer pauses | Throughput with tolerated pauses |
| DATAS (default from .NET 9) | Adapts heap count to application size | Many containers on a big machine |
| Heap hard limit / percent | Caps commit size | Containers with memory limits |

Configure with MSBuild properties (`ServerGarbageCollection`, `ConcurrentGarbageCollection`), `runtimeconfig.json` (`System.GC.Server`, `System.GC.Concurrent`, `System.GC.HeapHardLimit`), or `DOTNET_*` environment variables. GC is per process; machine-wide settings are rarely sensible. Settings are read at GC initialisation, so a running process does not pick up changes.

Do not tune GC before a trace shows it is the bottleneck. Compare pause time, CPU in GC and working set, not only total time.

## Symptoms and evidence

| Symptom | Evidence | Next step |
|---|---|---|
| High allocation rate | `dotnet-counters` (allocation rate, Gen0 count) | Trace and find the top allocating types |
| Frequent Gen2 | counters and GC events | Look for long-lived caches or LOH |
| Long pauses | trace with GC events, server GC threads | Check LOH, pinning, heap size, GC mode |
| Growing working set | gcdump or dump | Find retained objects and roots |
| OOM in a container | heap hard limit vs live data | Reduce live set or raise the limit deliberately |
| Startup slow | trace with JIT and loader events | Consider ReadyToRun or Native AOT |

## Reducing allocation

1. Find the highest-volume allocation with a trace, not a guess.
2. Prefer not allocating: reuse a buffer, avoid capturing closures (`static` lambdas), return a value struct instead of boxed.
3. Pool only when the object is large or frequent and its lifetime is clear.
4. Re-measure; a change that reduces bytes but raises pause time is not automatically better.

## Pinning and LOH

Pinned buffers fragment the heap; `fixed` over long operations or a pinned `byte[]` held for a request can hurt. LOH allocations are worth batching or pooling. Both are visible in a trace; both are easier to avoid than to tune.
